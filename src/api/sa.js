import request from "./request";

export const pageQuerySa = async (params) => {
    return await request({
        url: "/sa/pageQuerySa",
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
export const updateSa = async (data) => {
    return await request({
        url: "/sa/updateSa",
        method: "post",
        data,
    })
}
export const getSaDto = async (params) => {
    return await request({
        url: "/sa/getSaDto",
        method: "get",
        params,
    })
}