import request from "./request";

export const pageQueryPartCategory = async (params) => {
    return await request({
        url: "/part/pageQueryPartCategory",
        method: "get",
        params,
    })
}
export const updatePartCategory = async (data) => {
    return await request({
        url: "/part/updatePartCategory",
        method: "post",
        data,
    })
}

export const pageQueryPart = async (params) => {
    return await request({
        url: "/part/pageQueryPart",
        method: "get",
        params,
    })
}
export const updatePart = async (data) => {
    return await request({
        url: "/part/updatePart",
        method: "post",
        data,
    })
}
export const pageQueryPartDtos = async (params) => {
    return await request({
        url: "/part/pageQueryPartDtos",
        method: "get",
        params,
    })
}