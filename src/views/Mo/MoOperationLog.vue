<script setup>
import {ref} from "vue";

const tableData = ref([])
const setTableData = async (data) => {
  if(data === undefined || data === null || data.length === 0) return
  tableData.value = []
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
      <el-table-column label="操作时间" prop="actionTime">
        <template #default="scope">
          {{ scope.row.actionTime ? scope.row.actionTime.replaceAll("T", " ") : "" }}
        </template>
      </el-table-column>
      <el-table-column label="操作人" prop="actionUserName"></el-table-column>
      <el-table-column label="操作事件" prop="actionEvent"></el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
    </el-table>
  </div>
</template>