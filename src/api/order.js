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
 * 修改配置
 *
 * @returns
 */
export const updateOrderConfig = async (data) => {
	return await request({
		url: `/preSaleOrder/updateOrderConfig`,
		method: "post",
        data
	})
}

/**
 * 修改门店
 *
 * @returns
 */
export const updateOrderShop = async (data) => {
	return await request({
		url: `/preSaleOrder/updateOrderShop`,
		method: "post",
		data
	})
}

/**
 * 创建订单
 *
 * @returns
 */
export const createOrder = async (data) => {
	return await request({
		url: `/preSaleOrder/create`,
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
		url: `/preSaleOrder/pageList`,
		method: "get",
        params
	})
}
/**
 * 我的推广订单
 *
 * @returns
 */
export const listMyPromote = async (params) => {
	return await request({
		url: `/preSaleOrder/pageListMyPromote`,
		method: "get",
        params
	})
}
/**
 * 他人推广订单
 *
 * @returns
 */
export const listOtherPromote = async (params) => {
	return await request({
		url: `/preSaleOrder/pageListOtherPromote`,
		method: "get",
        params
	})
}
/**
 * 查询统计
 *
 * @returns
 */
export const sum = async (params) => {
	return await request({
		url: `/preSaleOrder/pageSum`,
		method: "get",
        params
	})
}

/**
 * 分页列表
 *
 * @returns
 */
export const provinceList = async (params) => {
	return await request({
		url: `/preSaleOrder/provinces`,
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
 * 分页列表
 *
 * @returns
 */
export const getAdvisorList = async (params) => {
	return await request({
		url: `/preSaleOrder/advisorList`,
		method: "get",
        params
	})
}

/**
 * 分页列表
 *
 * @returns
 */
export const getRecordList = async (params) => {
	return await request({
		url: `/preSaleOrder/records`,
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

/**
 * 根据提车码获取订单
 *
 * @returns
 */
export const getOrderByPickupCode = async (params) => {
	return await request({
		url: `/preSaleOrder/getShopOrderByPickupCode`,
		method: "get",
		params
	})
}

/**
 * 待锁单
 *
 * @returns
 */
export const allCurrentSale = async () => {
	return await request({
		url: `/preSaleOrder/allCurrentSale`,
		method: "get",
	})
}

export const getSaleConfig = async (params) => {
	return await request({
		url: `/preSaleOrder/getSaleConfig`,
		method: "get",
		params
	})
}

export const sendVcode = async (data) => {
	return await request({
		url: "/preSaleOrder/sendVcode",
		method: "post",
		data
	})
}

export const batchCheck = async (data) => {
	return await request({
		url: "/preSaleOrder/batchCheck",
		method: "post",
		data
	})
}

export const batchDo = async (data) => {
	return await request({
		url: "/preSaleOrder/batchDo",
		method: "post",
		data
	})
}
