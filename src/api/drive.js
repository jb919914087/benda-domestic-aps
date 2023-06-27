import request from "./request";

/**
 * 取消
 *
 * @returns
 */
export const cancel = async (id) => {
	return await request({
		url: `/drive/cancel/${id}`,
		method: "get"
	})
}
/**
 * 试驾
 *
 * @returns
 */
export const drive = async (id) => {
	return await request({
		url: `/drive/drive/${id}`,
		method: "get"
	})
}
/**
 * 查看
 *
 * @returns
 */
export const view = async (id) => {
	return await request({
		url: `/drive/view/${id}`,
		method: "get"
	})
}

/**
 * 分页列表
 *
 * @returns
 */
export const list = async (params) => {
	return await request({
		url: `/drive/pageList`,
		method: "get",
        params
	})
}
