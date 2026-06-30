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
export const importPartDaultTemplate = async () => {
    return await request({
        url: "/part-dault/importPartDaultTemplate",
        method: "get",
        responseType: 'blob',
    })
}
export const importPartDault = async (data) => {
    return await request({
        url: "/part-dault/importPartDault",
        method: "post",
        headers: {
            "Content-Type": "multipart/form-data",
        },
        data,
    })
}
