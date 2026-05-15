import request from "./request";

export function setLogLevel(level, data) {
    return request({
        url: `/log/setLogLevel/${level}`,
        method: 'post',
        data
    })
}

export function clearLogLevel() {
    return request({
        url: '/log/clearLogLevel/',
        method: 'get'
    })
}

export function getLogCount() {
    return request({
        url: '/log/getLogCount/',
        method: 'get'
    })
}
export function clearLog(did) {
    return request({
        url: `/log/clear/${did}`,
        method: 'get'
    })
}
export function listClassNames(searchKey) {
    return request({
        url: '/listClassNames/'+searchKey,
        method: 'get'
    })
}