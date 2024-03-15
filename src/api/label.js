import request from "./request";

export const queryPartLabel = async (data) => {
    return await request({
        url: "/partLabel/query",
        method: "post",
        data,
    })
}

export const printPartLabel = async (data) => {
    return await request({
        url: "/partLabel/print",
        method: "post",
        data,
    })
}
