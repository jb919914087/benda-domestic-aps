import request from "./request";

export const listMcSeriesModels = async (params) => {
	return await request({
		url: "/dict/listMcSeriesModels",
		method: "get",
		params,
	})
}
export const listPartTypes = async (params) => {
	return await request({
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
