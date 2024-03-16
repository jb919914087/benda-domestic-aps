this.$http({
url: ' ', //后端提供的接口
method: 'get'
}).then(({data}) => {
let list = []
this.dataList.forEach((item) => {
data.data.forEach(val => {
if (val.customerId === item.id) {
list.push(item)
}
})
})
if (list) {
list.forEach((row) => {
this.$refs.dataTable.toggleRowSelection(row, true)
})
}
})
