import request from "./request";

export const pageQueryPo = async (params) => {
    return await request({
        url: "/po/pageQueryPo",
        method: "get",
        params,
    })
}

export const pageSumPo = async (params) => {
    return await request({
        url: "/po/pageSumPo",
        method: "get",
        params,
    })
}

export const exportPo = async (params) => {
    return await request({
        url: "/po/exportPo",
        method: "get",
        params,
        responseType: 'blob'
    })
}
export const exportPoDetails = async (params) => {
    return await request({
        url: "/po/exportPoDetails",
        method: "get",
        params,
        responseType: 'blob'
    })
}

export const getPoDto = async (params) => {
    return await request({
        url: "/po/getPoDto",
        method: "get",
        params,
    })
}
export const getPoShipmentDetails = async (params) => {
    return await request({
        url: "/po/getPoShipmentDetails",
        method: "get",
        params,
    })
}
export const exportPoShipmentDetails = async (params) => {
    return await request({
        url: "/po/exportPoShipmentDetails",
        method: "get",
        params,
        responseType: 'blob'
    })
}
export const audit = async (params) => {
    return await request({
        url: "/po/poAudit",
        method: "get",
        params,
    })
}
export const poPrintFaceOrder = async (params) => {
    return await request({
        url: "/po/poPrintFaceOrder",
        method: "get",
        params,
    })
}
export const cancel = async (params) => {
    return await request({
        url: "/po/poCancel",
        method: "get",
        params,
    })
}
export const delivery = async (data) => {
    return await request({
        url: "/po/poDelivery",
        method: "post",
        data,
    })
}

export const updatePoShipment = async (data) => {
    return await request({
        url: "/po/updatePoShipment",
        method: "post",
        data,
    })
}

export const updatePoPart = async (data) => {
    return await request({
        url: "/po/updatePoPart",
        method: "post",
        data,
    })
}

export const getLogisticsAmount = async (data) => {
    return await request({
        url: "/po/getLogisticsAmount",
        method: "post",
        data,
    })
}
export const poCreate = async (data) => {
    return await request({
        url: "/po/poCreate",
        method: "post",
        data,
    })
}
export const submitErpOrder = async (data) => {
    return await request({
        url: "/po/submitErpOrder",
        method: "post",
        data,
    })
}
