import request from "./request";

export const pageQueryCo = async (params) => {
    return await request({
        url: "/sa/pageQueryCo",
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
export const updateCo = async (data) => {
    return await request({
        url: "/sa/updateCo",
        method: "post",
        data,
    })
}
export const getCoDto = async (params) => {
    return await request({
        url: "/sa/getCoDto",
        method: "get",
        params,
    })
}