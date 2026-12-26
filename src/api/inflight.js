/**
 * 事项168 C0：取消全屏锁屏遮罩后，旧页面不再被遮罩挡住“连点提交”。
 * 这里在 axios 适配器层合并“完全相同且仍在途”的写请求（非 GET/HEAD/OPTIONS，method+url+params+data 一致）：
 * 第二次及以后的调用不再发出网络请求，而是共享第一次的结果（各自拿到独立的 response / error 副本）。
 * - 只合并同时在途的请求；前一个结束后再发相同请求会正常发送。
 * - FormData / Blob 等无法序列化比较的请求体不合并（如文件上传），保持原样。
 * - config.allowDuplicate === true 时不合并。
 * 不改变任何接口、参数或业务规则；只防止同一请求因连点被重复提交。
 */

const SAFE_METHODS = ['get', 'head', 'options']

const serialize = (v) => {
    if (v === undefined || v === null) return ''
    if (typeof v === 'string') return v
    if (typeof FormData !== 'undefined' && v instanceof FormData) return null
    if (typeof Blob !== 'undefined' && v instanceof Blob) return null
    if (typeof ArrayBuffer !== 'undefined' && (v instanceof ArrayBuffer || ArrayBuffer.isView(v))) return null
    try {
        return JSON.stringify(v)
    } catch (e) {
        return null
    }
}

export const requestKey = (config) => {
    if (!config || config.allowDuplicate === true) return null
    const method = String(config.method || 'get').toLowerCase()
    if (SAFE_METHODS.includes(method)) return null
    const data = serialize(config.data)
    const params = serialize(config.params)
    if (data === null || params === null) return null
    return method + ' ' + (config.baseURL || '') + '|' + (config.url || '') + '|' + params + '|' + data
}

const cloneResponse = (res, config) => (res && typeof res === 'object' ? {...res, config} : res)

const cloneError = (err, config) => {
    if (!err || typeof err !== 'object') return err
    const copy = Object.create(Object.getPrototypeOf(err))
    Object.assign(copy, err)
    if ('message' in err) copy.message = err.message
    if ('stack' in err) copy.stack = err.stack
    copy.config = config
    if (err.response) copy.response = {...err.response, config}
    return copy
}

/**
 * @param {(config: object) => Promise<object>} baseAdapter 原始适配器
 * @param {Map} [inflight] 可注入，便于测试
 */
export function createDedupeAdapter(baseAdapter, inflight = new Map()) {
    const adapter = (config) => {
        const key = requestKey(config)
        if (key === null) return baseAdapter(config)
        const hit = inflight.get(key)
        if (hit) {
            hit.joined += 1
            return hit.promise.then((res) => cloneResponse(res, config), (err) => Promise.reject(cloneError(err, config)))
        }
        const entry = {joined: 0, promise: null}
        entry.promise = Promise.resolve()
            .then(() => baseAdapter(config))
            .finally(() => {
                if (inflight.get(key) === entry) inflight.delete(key)
            })
        inflight.set(key, entry)
        // 第一次调用方拿到的是独立副本，避免后续调用方的 transformResponse 改到同一个对象
        return entry.promise.then((res) => cloneResponse(res, config), (err) => Promise.reject(cloneError(err, config)))
    }
    adapter.inflight = inflight
    return adapter
}
