import request from "./request";
export const pageQueryMrConfig = async (params) => {
    return await request({
        url: "/mr/pageQueryMrConfig",
        method: "get",
        params,
    })
}

export const updateMrConfig = async (data) => {
    return await request({
        url: "/mr/updateMrConfig",
        method: "post",
        data:data,
    })
}

export const pageQueryMrNotify = async (params) => {
    return await request({
        url: "/mr/pageQueryMrNotify",
        method: "get",
        params,
    })
}