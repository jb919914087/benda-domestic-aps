import axios from "axios";
// prettier-ignore
import { getToken } from "@/utils/auth";
import {getDebugId, getTokenFromUrl, getUrlParam} from "@/utils";
import {useAppStore} from "@/Stores/App";
import {createDedupeAdapter} from "./inflight.js";

// 事项168 QA0930/R-1226-01：第一批以外的页面保留旧语义——请求在途时整页不可点击（等价于原 ElLoading 锁屏遮罩），
// 由 ApsRequestShield 订阅 shieldPending 呈现。只有第一批配件三页的调用点显式传 apsNoShield: true 才不锁屏，
// 它们自己用按钮禁用与操作锁（useOpLock）防连点。
//
// R-1226-13 / R-1226-14 / R-1226-19：计数按“每次 attempt 的独立身份”真实结算，不做全局盲减、不做强制结算。
// R-1226-25（R3-P1-1）：入槽只发生在真实派发边界——axios dispatchRequest 调用适配器的那一刻。
// - 拦截器不参与计数。getToken / getTokenFromUrl / getDebugId、预取消（CancelToken / AbortSignal）、transformRequest
//   （BigInt、toJSON、自定义转换）、非法 adapter 名都在调用适配器之前失败：请求没有发出，也就不入槽、不会遗留槽位。
// - 适配器（apsAdapter）每次被调用都新建一个 attempt（同一个 config 被复用或重试，每次都是新身份），
//   并在真实的 resolve / reject（含 abort、axios timeout、网络错误、HTTP 非 2xx）或同步抛错之后结算这一个 attempt。
// - 拿不到 config 的异常无法归属：不扣减任何计数（拦截器本就不计数）。
// - 看门狗只做诊断：超过该请求 timeout + 10s（timeout 为 0 时按 10 分钟 + 10s）仍未结算，标记为“长时间未返回”并通知界面，
//   不结算、不清除在途请求、不重试；真实结算后清除标记。只统计参与整页锁屏的 attempt（R3-P2-3）。
// - 请求拦截器必须保持同步（不得改成 async 或在里面 await），否则入槽之前会插入异步等待，锁屏会晚于用户的下一次操作。
// loadingCount / shieldCount 始终由在途 attempt 重新计算，只有数值变化时才写 store。
const STUCK_EXTRA_MS = 10000
const DEFAULT_TIMEOUT_MS = 1000 * 60 * 10
const inflightAttempts = new Set()
// 已包装的适配器（apsAdapter 与延迟解析包装），模块私有，不在函数上挂公开属性（S1）
const wrappedAdapters = new WeakSet()
let loadingCount = 0
let shieldCount = 0
let stuckCount = 0

// 全局请求计数写入 Pinia（pending），由 ApsTopProgress 显示顶部进度线。silentLoading 不计数的语义保持不变。
const syncPending = () => {
    try {
        useAppStore().setPending(loadingCount)
    } catch (e) {
        // Pinia 未就绪（极早期请求）时忽略，计数仍在本模块维护
    }
}
const syncShield = () => {
    try {
        useAppStore().setShieldPending(shieldCount)
    } catch (e) {
        // 同上
    }
}
const syncStuck = () => {
    try {
        useAppStore().setShieldStuck(stuckCount)
    } catch (e) {
        // 同上（诊断信息，失败不影响请求）
    }
}
const recount = () => {
    let shields = 0
    let stuck = 0
    for (const at of inflightAttempts) {
        if (at.shield) shields += 1
        if (at.shield && at.stuck) stuck += 1
    }
    const nextLoading = inflightAttempts.size
    if (nextLoading !== loadingCount) {
        loadingCount = nextLoading
        syncPending()
    }
    if (shields !== shieldCount) {
        shieldCount = shields
        syncShield()
    }
    if (stuck !== stuckCount) {
        stuckCount = stuck
        syncStuck()
    }
}

const settleAttempt = (at) => {
    if (!at || at.settled) return
    at.settled = true
    if (at.timer) clearTimeout(at.timer)
    inflightAttempts.delete(at)
    recount()
}

// 只由适配器调用：每次派发新建一个 attempt 并入槽
const enterAttempt = (config) => {
    const at = {shield: config.apsNoShield !== true, settled: false, stuck: false, timer: null}
    const timeout = Number(config.timeout)
    const ms = (timeout > 0 ? timeout : DEFAULT_TIMEOUT_MS) + STUCK_EXTRA_MS
    at.timer = setTimeout(() => {
        // 只诊断：标记长时间未返回，不结算
        if (at.settled) return
        at.stuck = true
        recount()
        if (!at.shield) return // 不锁屏的请求没有“page lock”可言，也不触发提示（R3-P2-3）
        try {
            console.warn('[aps] request has not settled after ' + ms + 'ms; page lock kept', config.url)
        } catch (e) {
            // ignore
        }
    }, ms)
    if (at.timer && typeof at.timer.unref === 'function') at.timer.unref()
    inflightAttempts.add(at)
    recount()
    return at
}

// 适配器边界：派发时入槽，在真实结果（含同步抛错）之后结算这一次 attempt
const wrapAdapter = (base) => {
    const apsAdapter = (config) => {
        if (config && config.silentLoading === true) return base(config) // silentLoading 不计数（原语义）
        const at = enterAttempt(config && typeof config === 'object' ? config : {})
        let p
        try {
            p = base(config)
        } catch (e) {
            settleAttempt(at)
            throw e
        }
        return Promise.resolve(p).then((res) => {
            settleAttempt(at)
            return res
        }, (err) => {
            settleAttempt(at)
            throw err
        })
    }
    if (base && base.inflight) apsAdapter.inflight = base.inflight
    wrappedAdapters.add(apsAdapter)
    return apsAdapter
}

// 调用方自带 config.adapter（函数 / 名称 / 名称数组）：换成延迟解析的包装（M1）。
// 解析放在 dispatchRequest 真正调用适配器的那一刻，与 axios dispatchRequest 的 getAdapter 一致，
// 所以 axios 的报错先后不变：预取消、transformRequest 先报，非法名称随后在这里报出，且此时尚未入槽。
// 自带 adapter 只经过 wrapAdapter 计数，不经过 createDedupeAdapter（与原来一致；目前全仓没有自带 adapter）。
const lazyWrap = (orig) => {
    const lazy = (cfg) => {
        const base = typeof orig === 'function' ? orig : axios.getAdapter(orig)
        // 数组里含已包装的适配器（如 [service.defaults.adapter]）时不重复包装、不重复入槽
        return (wrappedAdapters.has(base) ? base : wrapAdapter(base))(cfg)
    }
    wrappedAdapters.add(lazy)
    return lazy
}

// prettier-ignore
axios.defaults.headers["Content-Type"] = "application/json;charset=utf-8";

// 创建axios实例
export const service = axios.create({
    baseURL: import.meta.env.VITE_APP_BASE_API,
    // 超时 10分钟
    timeout: 1000 * 60 * 10,
});

// 在途写请求合并只对显式 config.dedupe === true 的调用生效（默认不合并任何请求，见 api/inflight.js）。
// 目前没有调用点启用；启用前须按调用上下文证实接口幂等。
if (typeof axios.getAdapter === 'function' && service.defaults) {
    service.defaults.adapter = wrapAdapter(createDedupeAdapter(axios.getAdapter(service.defaults.adapter || axios.defaults.adapter), undefined, {optIn: true}))
}

// request拦截器
service.interceptors.request.use(
    (config) => {
        //是否需要起用 debugId
        const debugId = getDebugId(config);
        if(debugId && debugId > 0) config.headers['DebugId'] = debugId

        // R-1226-25：拦截器不计数，入槽只在适配器调用时发生。本拦截器必须保持同步（见文件头）。
        // M1：调用方自带 config.adapter 时显式分流，保证任何形态都在派发边界计数，且不改变 axios 的报错先后。
        if (config && 'adapter' in config) {
            const orig = config.adapter
            if (orig === undefined) {
                // 不处理：真实链路上 mergeConfig 已填为 service.defaults.adapter
            } else if (!orig) {
                // null / false / ''：改走 service 默认适配器链（计数 + dedupe optIn），不回退到 axios 全局默认适配器形成计数旁路
                if (service.defaults && service.defaults.adapter) config.adapter = service.defaults.adapter
            } else if (!wrappedAdapters.has(orig)) {
                // 函数、名称字符串、名称数组：延迟到派发时解析与入槽
                config.adapter = lazyWrap(orig)
            }
        }
        if (getToken()) config.headers["token"] = getToken(); // 让每个请求携带自定义token
        if (getTokenFromUrl()) config.headers["token"] = getTokenFromUrl(); // 让每个请求携带自定义token

        return config;
    },
    (error) => {
        console.log(error);
        return Promise.reject(error);
    }
);

// 响应拦截器
// prettier-ignore
service.interceptors.response.use((res) => {
        // 未设置状态码则默认成功状态
        const code = res.data.code || 200;
        const msg = res.data.message
        // 获取错误信息
        // prettier-ignore
        if (res.request.responseType === "blob" || res.request.responseType === "arraybuffer") {
            return res.data;
        }
        if (code === '401') {
            // ...注销登录并跳转到登录页
            ElMessage.error(msg)
            if (!getUrlParam("token") && !useAppStore().indms) {
                location.href = location.origin + location.pathname + '#/login'
            }
            // prettier-ignore
            return Promise.reject("权限不足，或者会话已过期，请重新登录。");
        } else if (code !== '1') {
            // silentErrorToast：调用方自己就地展示失败（行内/抽屉内），避免同一错误弹两次 toast
            if (res.config?.silentErrorToast !== true) {
                ElMessage({
                    message: msg,
                    type: "error"
                });
            }
            return Promise.reject(new Error(msg));
        } else {
            return res.data;
        }
    },
    error => {
        console.log("err", error);
        let { message } = error;
        if (message == "Network Error") {
            message = "后端接口连接异常";
        } else if (message.includes("timeout")) {
            message = "系统接口请求超时";
        } else if (message.includes("Request failed with status code")) {
            message = "系统接口" + message.substr(message.length - 3) + "异常";
        }
        if (error?.config?.silentErrorToast !== true) {
            ElMessage({
                message: message,
                type: "error",
                duration: 5 * 1000
            });
        }
        if (error && typeof error === 'object') error.apsMessage = message
        return Promise.reject(error);
    }
)

export default service
