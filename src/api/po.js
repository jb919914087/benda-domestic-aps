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

export const updatePo = async (data) => {
    return await request({
        url: "/po/updatePo",
        method: "post",
        data,
    })
}
export const getPoDto = async (params) => {
    return await request({
        url: "/po/getPoDto",
        method: "get",
        params,
    })
}