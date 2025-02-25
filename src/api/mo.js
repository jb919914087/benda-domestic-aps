import request from "./request";

export const pageQueryMo = async (params) => {
    return await request({
        url: "/mo/pageQueryMo",
        method: "get",
        params,
    })
}
export const pageSumMo = async (params) => {
    return await request({
        url: "/mo/pageSumMo",
        method: "get",
        params,
    })
}

export const exportMoDetails = async (params) => {
    return await request({
        url: "/mo/exportMoDetails",
        method: "get",
        params,
        responseType: 'blob'
    })
}

export const getMoById = async (params) => {
    return await request({
        url: "/mo/getMoById",
        method: "get",
        params,
    })
}
