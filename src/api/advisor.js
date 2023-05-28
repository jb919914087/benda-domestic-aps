import request from "./request";

/**
 * 列表
 *
 * @returns
 */
export const list = async (params) => {
	return await request({
		url: "/advisor/list",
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
		url: `/advisor/addOrUpdate`,
		method: "post",
        data
	})
}
/**
 * 删除
 *
 * @returns
 */
export const del = async (params) => {
		return await request({
			url: "/advisor/delete",
			method: "get",
			params,
		})
	}
