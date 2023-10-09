import {permissions} from "@/utils/auth";

export const Constants = {
    MotorcycleSeries_HQ500: "黑旗500",
    MotorcycleSeries_JJL450: "金吉拉450",
    MotorcycleSeries_NPL450: "拿破仑450"
}
export const desc = (order) => {
    function t(s) {
        return s ? '-' + s : ''
    }

    return order.motorcycleModel + t(order.motorcycleType) + t(order.motorcycleColor) + t(order.motorcycleConfig)
}
export const descColor = (order) => {
    function t(s) {
        return s ? '-' + s : ''
    }

    return order.motorcycleModel + t(order.motorcycleType) + t(order.motorcycleColor)
}
export const descType = (order) => {
    function t(s) {
        return s ? '-' + s : ''
    }

    return order.motorcycleModel + t(order.motorcycleType)
}

export const PermissionConstants = {
    /**
     * 查看（presale:order:view）
     */
    OrderView: "userOrders:order:view",
    /**
     * 创建（presale:drive:create）
     */
    OrderCreate: "userOrders:order:create",

    /**
     * 查看（presale:drive:qeury）
     */
    OrderQuery: "userOrders:order:qeury",

    /**
     * 通知锁单（presale:order:locknotify）
     */
    OrderLockNotify: "userOrders:order:locknotify",
    /**
     * 批量出厂（presale:order:batchexfactory）
     */
    OrderBatchExfactory: "userOrders:order:batchexfactory",
    /**
     * 导出（presale:order:export）
     */
    OrderExport: "userOrders:order:export",
    /**
     * 取消订单（presale:order:cancel）
     */
    OrderCancel: "userOrders:order:cancel",

    /**
     * 修改配置（presale:order:updateconfig）
     */
    OrderUpdateConfig: "userOrders:order:updateconfig",

    /**
     * 修改门店（presale:order:updateshop）
     */
    OrderUpdateShop: "userOrders:order:updateshop",
    /**
     * 交付（presale:order:delivery）
     */
    OrderDelivery: "userOrders:order:delivery",

    /**
     * 出厂（presale:order:exfactory）
     */
    OrderExfactory: "userOrders:order:exfactory",


    /**
     *
     根据来源筛选(presale:order:queryBySource）+
     */
    OrderQueryBySource: "userOrders:order:queryBySource",

    /**
     *
     根据省份筛选（presale:order:queryByProvince）+
     */
    OrderQueryByProvince: "userOrders:order:queryByProvince",

    /**
     *
     根据门店筛选(原来只有平台和经销商角色有权限)（presale:order:queryByShop）+
     */
    OrderQueryByShop: "userOrders:order:queryByShop",

    /**
     根据服务顾问筛选(原来只有店铺角色有权限)（presale:order:queryByAdvisor）+
     *
     */
    OrderQueryByAdvisor: "userOrders:order:queryByAdvisor",

    /**
     根据预售编号筛选(原来只有平台角色有权限)（presale:order:queryByPreSaleCode）+
     *
     */
    OrderQueryByPreSaleCode: "userOrders:order:queryByPreSaleCode",

    /**
     *
     根据车系筛选(原来只有平台 店铺 经销商 顾问  角色有权限)（presale:order:queryByMotorcycleSeries）+
     */
    OrderQueryByMotorcycleSeries: "userOrders:order:queryByMotorcycleSeries",

    /**
     根据可否锁单筛选(原来只有平台   角色有权限)（presale:order:queryByLockStatus）+
     *
     */
    OrderQueryByLockStatus: "userOrders:order:queryByLockStatus",

    /**
     *
     根据openId筛选(原来只有平台   角色有权限)（presale:order:queryByOpenId）+
     */
    OrderQueryByOpenId: "userOrders:order:queryByOpenId",

    /**
     *
     根据支付时间筛选(原来只有平台   角色有权限)（presale:order:queryByPayTime）+
     */
    OrderQueryByPayTime: "userOrders:order:queryByPayTime",

    /**
     *
     根据锁单时间筛选(原来只有平台   角色有权限)（presale:order:queryByLockTime）+
     */
    OrderQueryByLockTime: "userOrders:order:queryByLockTime",

    /**
     *
     根据创建时间筛选(原来只有平台   角色有权限)（presale:order:queryByCreateTime）+
     */

    OrderQueryByCreateTime: "userOrders:order:queryByCreateTime",

    /**
     *
     根据交付时间筛选presale:order:queryByDeliveryTime）+
     */

    OrderQueryByDeliveryTime: "userOrders:order:queryByDeliveryTime",

    /**
     * 根据是否精确筛选(原来只有客服   角色有权限)（presale:order:queryByEqualMatch）+
     */
    OrderQueryByEqualMatch: "userOrders:order:queryByEqualMatch",

    /**
     * 查看手机号（presale:drive:query）
     */
    DriveQuery: "userOrders:drive:qeury",
    /**
     * 查看手机号（presale:drive:phone）
     */
    DrivePhone: "userOrders:drive:phone",
    /**
     *
     根据门店筛选(原来只有平台和经销商角色有权限)（presale:drive:queryByShop）+
     */
    DriveQueryByShop: "userOrders:drive:queryByShop",


}
export const hasPermission = (p) => {
    const all = permissions()
    if (p && all) {
        return all.includes(p)
    } else {
        return false
    }
}
