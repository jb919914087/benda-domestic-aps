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
export const getLastMileage = async (params) => {
    return await request({
        url: "/mo/getLastMileage",
        method: "get",
        params,
    })
}
export const cancel = async (data) => {
    return await request({
        url: "/mo/cancelMos",
        method: "post",
        data
    })
}
export const updateMo = async (data) => {
    return await request({
        url: "/mo/updateMo",
        method: "post",
        data
    })
}
export const finishMos = async (data) => {
    return await request({
        url: "/mo/finishMos",
        method: "post",
        data
    })
}