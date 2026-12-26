import axios from "axios";
// prettier-ignore
import { getToken } from "@/utils/auth";
import {getDebugId, getTokenFromUrl, getUrlParam} from "@/utils";
import {useAppStore} from "@/Stores/App";
import {createDedupeAdapter} from "./inflight.js";

let loadingCount = 0
const loadingConfigs = new WeakSet()
// 事项168 QA0930/R-1226-01：第一批以外的页面保留旧语义——请求在途时整页不可点击（等价于原 ElLoading 锁屏遮罩），
// 由 ApsRequestShield 订阅 shieldPending 呈现。只有第一批配件三页的调用点显式传 apsNoShield: true 才不锁屏，
// 它们自己用按钮禁用与操作锁（useOpLock）防连点。
let shieldCount = 0
const shieldConfigs = new WeakSet()

// 全局请求计数写入 Pinia（pending），由 ApsTopProgress 显示顶部进度线。silentLoading 与按 config 去重的语义保持不变。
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

const startLoading = (config) => {
    if (config?.silentLoading === true) return
    if (config && loadingConfigs.has(config)) return
    if (config) loadingConfigs.add(config)
    loadingCount += 1
    syncPending()
    if (config?.apsNoShield !== true) {
        if (config) shieldConfigs.add(config)
        shieldCount += 1
        syncShield()
    }
}

const stopLoading = (config) => {
    let wasShielded = false
    if (config) {
        if (!loadingConfigs.has(config)) return
        loadingConfigs.delete(config)
        wasShielded = shieldConfigs.delete(config)
    } else if (loadingCount === 0) {
        return
    }
    loadingCount = Math.max(0, loadingCount - 1)
    syncPending()
    // 审核 a3d656a P1-1：只有确认计入锁屏的请求结算时才扣减锁屏数。
    // 无 config 的异常（超时/取消/拦截器错误）不知道属于哪个请求，只做上界收紧（锁屏数不超过在途数）：
    // 绝不提前解除仍在途的普通请求的整页锁定；全部请求结束时（在途数为 0）锁屏必然归零，不会死锁。
    const next = Math.max(0, Math.min(wasShielded ? shieldCount - 1 : shieldCount, loadingCount))
    if (next !== shieldCount) {
        shieldCount = next
        syncShield()
    }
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
        stopLoading(error?.config)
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
        stopLoading(error?.config)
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
