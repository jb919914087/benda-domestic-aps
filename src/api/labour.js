import request from "./request";

export const pageQueryLabour = async (params) => {
	return await request({
		url: "/labour/pageQueryLabour",
		method: "get",
		params,
	})
}
export const pageQueryLabourDetail = async (params, config = {}) => {
	return await request({
		...config,
		url: "/labour/pageQueryLabourDetail",
		method: "get",
		params,
	})
}
export const updateLabour = async (data) => {
	return await request({
		url: "/labour/updateLabour",
		method: "post",
		data,
	})
}
export const getLabourDetailList = async (params) => {
	return await request({
		url: "/labour/getLabourDetailList",
		method: "get",
		params,
	})
}
export const updateLabourDetial = async (data) => {
	return await request({
		url: "/labour/updateLabourDetial",
		method: "post",
		data,
	})
}
