import request from "./request";

export const pageQueryPartCategory = async (params) => {
	return await request({
		url: "/part/pageQueryPartCategory",
		method: "get",
		params,
	})
}
export const updatePartCategory = async (data) => {
	return await request({
		url: "/part/updatePartCategory",
		method: "post",
		data,
	})
}
