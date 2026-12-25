import axios from "axios";
// prettier-ignore
import { getToken } from "@/utils/auth";
import {getDebugId, getTokenFromUrl, getUrlParam} from "@/utils";
import {useAppStore} from "@/Stores/App";

let loading = null
let loadingCount = 0
const loadingConfigs = new WeakSet()

const startLoading = (config) => {
    if (config?.silentLoading === true) return
    if (config && loadingConfigs.has(config)) return
    if (!loading) {
        loading = ElLoading.service({
            lock: true,
            text: 'Loading',
            background: 'rgba(0, 0, 0, 0.05)',
        })
    }
    if (config) loadingConfigs.add(config)
    loadingCount += 1
}

const stopLoading = (config) => {
    if (config) {
        if (!loadingConfigs.has(config)) return
        loadingConfigs.delete(config)
    } else if (loadingCount === 0) {
        return
    }
    loadingCount = Math.max(0, loadingCount - 1)
    if (loadingCount === 0 && loading) {
        loading.close()
        loading = null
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
            ElMessage({
                message: msg,
                type: "error"
            });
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
        ElMessage({
            message: message,
            type: "error",
            duration: 5 * 1000
        });
        return Promise.reject(error);
    }
)

export default service
