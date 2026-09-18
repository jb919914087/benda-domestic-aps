import request from "./request";


export const getBrands = async (params) => {
    return await request({
        url: "/brand/list",
        method: "get",
        params,
    })
}
