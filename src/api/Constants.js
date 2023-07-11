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
     * 查看手机号（presale:drive:query）
     */
    DriveQuery: "presale:drive:qeury",
    /**
     * 查看手机号（presale:drive:phone）
     */
    DrivePhone: "presale:drive:phone",

}
export const hasPermission = (p) => {
    const all = permissions()
    if (p && all) {
        return all.includes(p)
    } else {
        return false
    }
}
