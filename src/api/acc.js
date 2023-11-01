import request from "./request";

export const queryAccList = async (params) => {
	return await request({
		url: "/acc/queryAccList",
		method: "get",
		params,
	})
}
