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