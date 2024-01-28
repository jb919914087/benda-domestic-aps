import request from "./request";

export const queryAccount = async (params) => {
    return await request({
        url: "/acc/queryAccount",
        method: "get",
        params,
    })
}
export const listAccType = async (params) => {
    return await request({
        url: "/acc/listAccType",
        method: "get",
        params,
    })
}
