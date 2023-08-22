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
 * 编辑
 *
 * @returns
 */
export const edit = async (data) => {
	return await request({
		url: `/preSaleConfig/edit/`,
		method: "post",
        data
	})
}

/**
 * 编辑
 *
 * @returns
 */
export const decorate = async (data) => {
	return await request({
		url: `/preSaleConfig/decorate/`,
		method: "post",
        data
	})
}

/**
 * 修改版本差异
 *
 * @returns
 */
export const compare = async (data) => {
	return await request({
		url: `/preSaleConfig/compare/`,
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
 * 所有车型
 *
 * @returns
 */
export const getAllModel = async () => {
	return await request({
		url: `/preSaleConfig/getAllModel`,
		method: "get"
	})
}


/**
 * 所有车款选装包
 *
 * @returns
 */
export const getAllModelOptions = async () => {
	return await request({
		url: `/preSaleConfig/getAllModelOptions`,
		method: "get"
	})
}


