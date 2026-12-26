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
// - 请求拦截器为每次发出（attempt）创建一个独立身份对象，以不可枚举属性挂在 config 上（不参与 mergeConfig / 序列化）；
//   同一个 config 被复用或重试时，每次进入拦截器都是新的 attempt。
// - 适配器边界（apsAdapter）在派发时捕获当次 attempt，并在真实的 resolve / reject（含 abort、axios timeout）之后结算这一个 attempt；
//   旧 attempt 晚到的响应只会结算它自己，不会结算新 attempt。
// - 没有到达适配器的 attempt（请求在派发前就失败，例如被拦截器或取消信号提前中止）由响应错误拦截器按 config 上当前 attempt 兜底结算；
//   已派发的 attempt 只认适配器的结算，拦截器的重复/错位调用一律忽略。
// - 拿不到 config 的异常无法归属：不扣减任何计数。
// - 看门狗只做诊断：超过该请求 timeout + 10s（timeout 为 0 时按 10 分钟 + 10s）仍未结算，标记为“长时间未返回”并通知界面，
//   不结算、不清除在途请求、不重试；真实结算后清除标记。
// loadingCount / shieldCount 始终由在途 attempt 重新计算，只有数值变化时才写 store。
const STUCK_EXTRA_MS = 10000
const DEFAULT_TIMEOUT_MS = 1000 * 60 * 10
const ATTEMPT = '__apsAttempt'
const inflightAttempts = new Set()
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
        if (at.stuck) stuck += 1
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

// 拦截器路径的兜底结算：只处理尚未派发到适配器的 attempt
const stopLoading = (config) => {
    if (!config || typeof config !== 'object') return
    const at = config[ATTEMPT]
    if (!at || at.dispatched) return
    settleAttempt(at)
}

const startLoading = (config) => {
    if (!config || typeof config !== 'object') return
    if (config.silentLoading === true) return
    const cur = config[ATTEMPT]
    if (cur && !cur.settled && !cur.dispatched) return // 同一次 attempt 重复进入拦截器不重复计数
    const at = {shield: config.apsNoShield !== true, dispatched: false, settled: false, stuck: false, timer: null}
    const timeout = Number(config.timeout)
    const ms = (timeout > 0 ? timeout : DEFAULT_TIMEOUT_MS) + STUCK_EXTRA_MS
    at.timer = setTimeout(() => {
        // 只诊断：标记长时间未返回，不结算
        if (at.settled) return
        at.stuck = true
        recount()
        try {
            console.warn('[aps] request has not settled after ' + ms + 'ms; page lock kept', config.url)
        } catch (e) {
            // ignore
        }
    }, ms)
    if (at.timer && typeof at.timer.unref === 'function') at.timer.unref()
    Object.defineProperty(config, ATTEMPT, {value: at, enumerable: false, configurable: true, writable: true})
    inflightAttempts.add(at)
    recount()
}

// 适配器边界：按派发当次的 attempt 在真实结果之后结算
const wrapAdapter = (base) => {
    const apsAdapter = (config) => {
        const at = config && typeof config === 'object' ? config[ATTEMPT] : null
        if (at && !at.settled) at.dispatched = true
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
    return apsAdapter
}
// 从错误对象里找出它所属的请求（AxiosError 带 config；部分错误只在 response 上带）
const configOf = (error) => (error && typeof error === 'object' ? (error.config || (error.response && error.response.config) || null) : null)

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

        startLoading(config)
        if (getToken()) config.headers["token"] = getToken(); // 让每个请求携带自定义token
        if (getTokenFromUrl()) config.headers["token"] = getTokenFromUrl(); // 让每个请求携带自定义token

        return config;
    },
    (error) => {
        stopLoading(configOf(error))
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
        stopLoading(res.config)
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
        stopLoading(configOf(error))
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
