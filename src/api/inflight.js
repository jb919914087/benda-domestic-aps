/**
 * 在途写请求合并（事项168）。
 * QA0930 P0-1 后：request.js 以 optIn 模式安装，只有调用方显式传 config.dedupe === true 才合并，默认一律不合并。
 * 合并条件（全部满足才合并）：非 GET/HEAD/OPTIONS；method、baseURL、url、params、data 相同；
 * 身份相同（headers.token / Authorization / DebugId）；responseType 相同；双方都没有 signal / cancelToken。
 * FormData / Blob 等无法比较的请求体、allowDuplicate === true 一律不合并。
 * 注意：被合并的调用方仍会各自收到结果并执行自己的回调；只能用于按调用上下文证实幂等、且重复回调无副作用的接口。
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

const headerOf = (headers, name) => {
    if (!headers) return ''
    if (typeof headers.get === 'function') {
        const v = headers.get(name)
        return v === undefined || v === null ? '' : String(v)
    }
    const hit = Object.keys(headers).find(k => k.toLowerCase() === name.toLowerCase())
    return hit ? String(headers[hit]) : ''
}

export const requestKey = (config, opts = {}) => {
    if (!config || config.allowDuplicate === true) return null
    if (opts.optIn && config.dedupe !== true) return null
    if (config.signal || config.cancelToken) return null
    const method = String(config.method || 'get').toLowerCase()
    if (SAFE_METHODS.includes(method)) return null
    const data = serialize(config.data)
    const params = serialize(config.params)
    if (data === null || params === null) return null
    const identity = [headerOf(config.headers, 'token'), headerOf(config.headers, 'Authorization'), headerOf(config.headers, 'DebugId')].join('/')
    return method + ' ' + (config.baseURL || '') + '|' + (config.url || '') + '|' + params + '|' + data + '|' + (config.responseType || '') + '|' + identity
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
 * @param {{optIn?: boolean}} [opts] optIn=true 时只合并 config.dedupe === true 的请求
 */
export function createDedupeAdapter(baseAdapter, inflight = new Map(), opts = {}) {
    const adapter = (config) => {
        const key = requestKey(config, opts)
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
