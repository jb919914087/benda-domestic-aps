import request from "./request";

/**
 * 新增
 *
 * @returns
 */
export const add = async (data) => {
	return await request({
		url: "/preSaleConfig/add",
		method: "post",
		data,
	})
}

/**
 * 删除
 *
 * @returns
 */
export const del = async (id) => {
	return await request({
		url: `/preSaleConfig/delete/${id}`,
		method: "post"
	})
}

/**
 * 删除
 *
 * @returns
 */
export const del = async (id) => {
	return await request({
		url: `/preSaleConfig/delete/${id}`,
		method: "post"
	})
}

/**
 * 编辑
 *
 * @returns
 */
export const edit = async (id, data) => {
	return await request({
		url: `/preSaleConfig/edit/${id}`,
		method: "post",
        data
	})
}

/**
 * 分页列表
 *
 * @returns
 */
export const list = async (params) => {
	return await request({
		url: `/preSaleConfig/pageList`,
		method: "get",
        params
	})
}

/**
 * 详情
 *
 * @returns
 */
export const detail = async (id) => {
	return await request({
		url: `/preSaleConfig/detail/${id}`,
		method: "get"
	})
}


/**
 * 待锁单
 *
 * @returns
 */
export const waitDelivery = async (params) => {
	return await request({
		url: `/preSaleOrder/waitDelivery`,
		method: "get",
		params
	})
}


/**
 * 待锁单
 *
 * @returns
 */
export const doDelivery = async (params) => {
	return await request({
		url: `/preSaleOrder/doDelivery`,
		method: "get",
		params
	})
}
