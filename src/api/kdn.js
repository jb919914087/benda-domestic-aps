import request from "./request";

export const getPrintParam = async (data) => {
    return await request({
        url: "/kdn/getPrintParam",
        method: "post",
        data
    })
}
