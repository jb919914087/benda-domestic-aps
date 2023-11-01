import request from "./request";

export const listMcSeriesModels = async (params) => {
	return await request({
		url: "/dict/listMcSeriesModels",
		method: "get",
		params,
	})
}
