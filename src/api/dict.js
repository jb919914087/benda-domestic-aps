import request from "./request";

// config：仅前端请求选项（如 apsNoShield），不改变 URL/方法/参数
export const listMcSeriesModels = async (params, config = {}) => {
	return await request({
		...config,
		url: "/dict/listMcSeriesModels",
		method: "get",
		params,
	})
}
export const listPartTypes = async (params, config = {}) => {
	return await request({
		...config,
		url: "/dict/listPartTypes",
		method: "get",
		params,
	})
}
export const listSaTypes = async (params) => {
	return await request({
		url: "/dict/listSaTypes",
		method: "get",
		params,
	})
}
export const listMaterialTypes = async (params) => {
	return await request({
		url: "/dict/listMaterialTypes",
		method: "get",
		params,
	})
}
export const listLogistics = async (params) => {
	return await request({
		url: "/dict/listLogistics",
		method: "get",
		params,
	})
}
export const listShop = async (params) => {
	return await request({
		url: "/dict/listShop",
		method: "get",
		params,
	})
}
