export const Constants = {
    MotorcycleSeries_HQ500: "黑旗500",
    MotorcycleSeries_JJL450: "金吉拉450"
}
export const desc = (order) => {
    if (order.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
        return order.motorcycleSeries + '-' + order.motorcycleType + '-' + order.motorcycleColor + '-' + order.motorcycleConfig
    } else if (order.motorcycleSeries === Constants.MotorcycleSeries_JJL450) {
        return order.motorcycleSeries + '-' + order.motorcycleColor
    }
    return ""
}