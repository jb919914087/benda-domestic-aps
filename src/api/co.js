import request from "./request";

export const pageQueryCo = async (params) => {
    return await request({
        url: "/co/pageQueryCo",
        method: "get",
        params,
    })
}
export const pageSumCo = async (params) => {
    return await request({
        url: "/co/pageSumCo",
        method: "get",
        params,
    })
}
export const exportCo = async (params) => {
    return await request({
        url: "/co/exportCo",
        method: "get",
        params,
    })
}
export const getCoDto = async (params) => {
    return await request({
        url: "/co/getCoDto",
        method: "get",
        params,
    })
}
export const audit = async (params) => {
    return await request({
        url: "/co/audit",
        method: "get",
        params,
    })
}
export const cancel = async (params) => {
    return await request({
        url: "/co/cancel",
        method: "get",
        params,
    })
}
export const sign = async (params) => {
    return await request({
        url: "/co/sign",
        method: "get",
        params,
    })
}
