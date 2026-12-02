<script setup>
import {ref} from "vue";

const tableData = ref([])
const setTableData = async (data) => {
  tableData.value = []
  if(data === undefined || data === null || data.length === 0) return
  for (const d of data) {
    tableData.value.push(d)
  }
}
defineExpose({
  setTableData
});
</script>
<template>
  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="配件编号" prop="partNumber"></el-table-column>
      <el-table-column label="配件名称" prop="partName"></el-table-column>
      <el-table-column label="价格" prop="purchasePriceCny"></el-table-column>
      <el-table-column label="工时" prop="replaceLabour"></el-table-column>
      <el-table-column label="数量" prop="quantity" width="140px">
        <template #default="scope">
          {{ scope.row.quantity }}
        </template>
      </el-table-column>
      <el-table-column label="点检状态" prop="checkStatus" >
        <template #default="scope">
          {{ scope.row.checkStatus==0?'未点检':(scope.row.checkStatus==1?'正常':(scope.row.checkStatus==2?'异常':'')) }}
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
