import request from "./request";

export const pageQueryPo = async (params) => {
    return await request({
        url: "/sa/pageQueryPo",
        method: "get",
        params,
    })
}
export const pageQueryPartDtos = async (params) => {
    return await request({
        url: "/sa/pageQueryPartDtos",
        method: "get",
        params,
    })
}
export const pageQueryLabourDetailDtos = async (params) => {
    return await request({
        url: "/sa/pageQueryLabourDetailDtos",
        method: "get",
        params,
    })
}
export const updatePo = async (data) => {
    return await request({
        url: "/sa/updatePo",
        method: "post",
        data,
    })
}
export const getPoDto = async (params) => {
    return await request({
        url: "/sa/getPoDto",
        method: "get",
        params,
    })
}