import request from "./request";

export const pageQueryPartDault = async (params) => {
    return await request({
        url: "/part-dault/pageQueryPartDault",
        method: "get",
        params,
    })
}
export const updatePartDault = async (data) => {
    return await request({
        url: "/part-dault/updatePartDault",
        method: "post",
        data,
    })
}
