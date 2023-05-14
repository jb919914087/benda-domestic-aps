import request from "./request";

/**
 * 取消
 *
 * @returns
 */
export const cancel = async (id) => {
	return await request({
		url: `/preSaleOrder/cancel/${id}`,
		method: "get"
	})
}

/**
 * 导出
 *
 * @returns
 */
export const orderExport = async (params) => {
	return await request({
		url: `/preSaleOrder/export`,
		method: "get",
        params,
		responseType: 'blob'
	})
}

/**
 * 通知锁单
 *
 * @returns
 */
export const lockNotify = async (params) => {
	return await request({
		url: `/preSaleOrder/lockNotify`,
		method: "get",
        params
	})
}

/**
 * 分页列表
 *
 * @returns
 */
export const list = async (params) => {
	return await request({
		url: `/preSaleOrder/pageList`,
		method: "get",
        params
	})
}

/**
 * 分页列表
 *
 * @returns
 */
export const shopList = async (params) => {
	return await request({
		url: `/preSaleOrder/shopList`,
		method: "get",
        params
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
