import request from "./request";

/**
 * 登录
 *
 * @returns
 */
export const login = async (data) => {
	return await request({
		url: "/base/login",
		method: "post",
		data,
	})
}
export const sendVcode = async (data) => {
	return await request({
		url: "/base/sendVcode",
		method: "post",
		data,
	})
}
