import request from "./request";

export const queryCoShipment = async (params) => {
    return await request({
        url: "/kd100/queryCoShipment",
        method: "get",
        params,
    })
}
export const queryPoShipment = async (params) => {
    return await request({
        url: "/kd100/queryPoShipment",
        method: "get",
        params,
    })
}