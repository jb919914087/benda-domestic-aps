import request from "./request";

export const pageQueryVin = async (params) => {
    return await request({
        url: "/vin/pageQueryVin",
        method: "get",
        params,
    })
}