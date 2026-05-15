import request from "./request";

export function querySql(asql) {
    return request({
        url: `/sql`,
        method: 'post',
        data: asql
    })
}