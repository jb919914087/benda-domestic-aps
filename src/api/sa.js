import request from "./request";

export const pageQuerySa = async (params) => {
    return await request({
        url: "/sa/pageQuerySa",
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