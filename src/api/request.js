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
// R-1226-13：计数按“可归因的请求身份”结算，不做全局盲减。
// - 每个计入的请求以其 config 对象为身份占一个槽位（是否计入整页锁屏随槽位记录），结算一次即清除并记入 settledConfigs；
//   同一请求重复报错/重复结算一律忽略；同一 config 被重新发出（重试）时按新请求计数。
// - 拿不到 config 的异常无法归因：不扣减任何计数（避免提前关闭别的请求的锁屏或进度线）。
// - 防永久锁死：每个槽位带看门狗，超过该请求的 timeout 再加 10s 仍未结算则自动释放（正常情况下 axios 会先以超时错误结算）。
// loadingCount / shieldCount 始终由在途槽位重新计算，只有数值变化时才写 store。
const WATCHDOG_EXTRA_MS = 10000
const DEFAULT_TIMEOUT_MS = 1000 * 60 * 10
const inflightLoads = new Map() // config -> {shield: boolean, timer}
const settledConfigs = new WeakSet()
let loadingCount = 0
let shieldCount = 0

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
const recount = () => {
    let shields = 0
    for (const slot of inflightLoads.values()) if (slot.shield) shields += 1
    const nextLoading = inflightLoads.size
    if (nextLoading !== loadingCount) {
        loadingCount = nextLoading
        syncPending()
    }
    if (shields !== shieldCount) {
        shieldCount = shields
        syncShield()
    }
}

const stopLoading = (config) => {
    if (!config || typeof config !== 'object') return
    const slot = inflightLoads.get(config)
    if (!slot) return
    if (slot.timer) clearTimeout(slot.timer)
    inflightLoads.delete(config)
    settledConfigs.add(config)
    recount()
}

const startLoading = (config) => {
    if (!config || typeof config !== 'object') return
    if (config.silentLoading === true) return
    if (inflightLoads.has(config)) return // 同一请求在途时重复进入拦截器不重复计数
    settledConfigs.delete(config) // 已结算的 config 被重新发出（重试）时按新请求计数
    const ms = (Number(config.timeout) > 0 ? Number(config.timeout) : DEFAULT_TIMEOUT_MS) + WATCHDOG_EXTRA_MS
    const timer = setTimeout(() => stopLoading(config), ms)
    if (timer && typeof timer.unref === 'function') timer.unref()
    inflightLoads.set(config, {shield: config.apsNoShield !== true, timer})
    recount()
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
    service.defaults.adapter = createDedupeAdapter(axios.getAdapter(service.defaults.adapter || axios.defaults.adapter), undefined, {optIn: true})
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
