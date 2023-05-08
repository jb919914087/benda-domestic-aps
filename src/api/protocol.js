import request from "./request";

/**
 * 协议列表
 *
 * @returns
 */
export const list = async (params) => {
	return await request({
		url: "/protocol/all",
		method: "get",
		params,
	})
}

/**
 * 新增或编辑
 *
 * @returns
 */
export const addOrUpdate = async (data) => {
	return await request({
		url: `/protocol/addOrUpdate`,
		method: "post",
        data
	})
}