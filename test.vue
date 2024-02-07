// 部分数据不能被选，选框禁用
handleSelectable (row, index) {
console.log(this.parentTableData, this.parentTableData.includes(row.uid), row.uid)
if (!this.parentTableData.includes(row.uid)) {
return true
}
},

// 部分数据不能被选，整行不能选中
handleRowClick (row) {
if (!this.parentTableData.includes(row.uid)) {
this.$refs.multipleTable.toggleRowSelection(row)
// 获取当前选中的数据
const _selectData = this.$refs.multipleTable.selection
this.handleSelectRow(_selectData)
}
},

handleSelectRow (row) {
this.tableSelectedRows = row
}