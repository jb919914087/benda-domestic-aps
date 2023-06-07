import request from "./request";

/**
 * 列表
 *
 * @returns
 */
export const queryVin = async (params) => {
    return await request({
        url: "/vin/query",
        method: "get",
        params,
    })
}