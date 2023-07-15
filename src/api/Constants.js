import {permissions} from "@/utils/auth";

export const Constants = {
    MotorcycleSeries_HQ500: "黑旗500",
    MotorcycleSeries_JJL450: "金吉拉450"
}
export const desc = (order) => {
    function t(s) {
        return s ? '-' + s : ''
    }

    if (order.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
        return order.motorcycleSeries + t(order.motorcycleType) + t(order.motorcycleColor) + t(order.motorcycleConfig)
    } else if (order.motorcycleSeries === Constants.MotorcycleSeries_JJL450) {
        return order.motorcycleSeries + t(order.motorcycleColor)
    }
    return ""
}

export const PermissionConstants = {
    /**
     * 查看（presale:order:view）
     */
    OrderView: "presale:order:view",
    /**
     * 创建（presale:drive:create）
     */
    OrderCreate: "presale:order:create",

    /**
     * 查看（presale:drive:qeury）
     */
    OrderQuery: "presale:order:qeury",

    /**
     * 通知锁单（presale:order:locknotify）
     */
    OrderLockNotify: "presale:order:locknotify",
    /**
     * 批量出厂（presale:order:batchexfactory）
     */
    OrderBatchExfactory: "presale:order:batchexfactory",
    /**
     * 导出（presale:order:export）
     */
    OrderExport: "presale:order:export",
    /**
     * 取消订单（presale:order:cancel）
     */
    OrderCancel: "presale:order:cancel",

    /**
     * 修改配置（presale:order:updateconfig）
     */
    OrderUpdateConfig: "presale:order:updateconfig",

    /**
     * 修改门店（presale:order:updateshop）
     */
    OrderUpdateShop: "presale:order:updateshop",
    /**
     * 交付（presale:order:delivery）
     */
    OrderDelivery: "presale:order:delivery",

    /**
     * 出厂（presale:order:exfactory）
     */
    OrderExfactory: "presale:order:exfactory",

    /**
     *
     根据门店筛选(原来只有平台和经销商角色有权限)（presale:order:queryByShop）+
     */
    OrderQueryByShop: "presale:order:queryByShop",
    /**
     根据服务顾问筛选(原来只有店铺角色有权限)（presale:order:queryByAdvisor）+
     *
     */
    OrderQueryByAdvisor: "presale:order:queryByAdvisor",

    /**
     根据预售编号筛选(原来只有平台角色有权限)（presale:order:queryByPreSaleCode）+
     *
     */
    OrderQueryByPreSaleCode: "presale:order:queryByPreSaleCode",

    /**
     *
     根据车系筛选(原来只有平台 店铺 经销商 顾问  角色有权限)（presale:order:queryByMotorcycleSeries）+
     */
    OrderQueryByMotorcycleSeries: "presale:order:queryByMotorcycleSeries",

    /**
     根据可否锁单筛选(原来只有平台   角色有权限)（presale:order:queryByLockStatus）+
     *
     */
    OrderQueryByLockStatus: "presale:order:queryByLockStatus",

    /**
     *
     根据openId筛选(原来只有平台   角色有权限)（presale:order:queryByOpenId）+
     */
    OrderQueryByOpenId: "presale:order:queryByOpenId",

    /**
     *
     根据支付时间筛选(原来只有平台   角色有权限)（presale:order:queryByPayTime）+
     */
    OrderQueryByPayTime: "presale:order:queryByPayTime",

    /**
     *
     根据锁单时间筛选(原来只有平台   角色有权限)（presale:order:queryByLockTime）+
     */
    OrderQueryByLockTime: "presale:order:queryByLockTime",

    /**
     *
     根据创建时间筛选(原来只有平台   角色有权限)（presale:order:queryByCreateTime）+
     */

    OrderQueryByCreateTime: "presale:order:queryByCreateTime",

    /**
     * 根据是否精确筛选(原来只有客服   角色有权限)（presale:order:queryByEqualMatch）+
     */
    OrderQueryByEqualMatch: "presale:order:queryByEqualMatch",

    /**
     * 查看手机号（presale:drive:query）
     */
    DriveQuery: "presale:drive:qeury",
    /**
     * 查看手机号（presale:drive:phone）
     */
    DrivePhone: "presale:drive:phone",
    /**
     *
     根据门店筛选(原来只有平台和经销商角色有权限)（presale:drive:queryByShop）+
     */
    DriveQueryByShop: "presale:drive:queryByShop",


}
export const hasPermission = (p) => {
    const all = permissions()
    if (p && all) {
        return all.includes(p)
    } else {
        return false
    }
}
