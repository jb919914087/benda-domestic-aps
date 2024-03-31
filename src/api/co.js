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
        responseType: 'blob'
    })
}

export const exportCoDetails = async (params) => {
    return await request({
        url: "/co/exportCoDetails",
        method: "get",
        params,
        responseType: 'blob'
    })
}

export const exportCoDetailByCoId = async (params) => {
    return await request({
        url: "/co/exportCoDetailByCoId",
        method: "get",
        params,
        responseType: 'blob'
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
        url: "/co/coAudit",
        method: "get",
        params,
    })
}
export const cancel = async (params) => {
    return await request({
        url: "/co/coCancel",
        method: "get",
        params,
    })
}
export const sign = async (params) => {
    return await request({
        url: "/co/coSign",
        method: "get",
        params,
    })
}
export const updateWarrantyDate = async (params) => {
    return await request({
        url: "/co/updateWarrantyDate",
        method: "get",
        params,
    })
}
export const updateCoRepaymentPlan = async (params) => {
    return await request({
        url: "/co/updateCoRepaymentPlan",
        method: "get",
        params,
    })
}
export const updateCo = async (data) => {
    return await request({
        url: "/co/updateCo",
        method: "post",
        data,
    })
}
