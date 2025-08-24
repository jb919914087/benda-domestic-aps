import request from "./request";
 
export const canUseCoupon = async (data) => {
	return await request({
		url: `/coupon/canUse`,
		method: "post",
        data
	})
}
