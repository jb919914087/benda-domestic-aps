<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])

const setTableData = (data) => {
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
        <template #default="scope">{{ scope.row.actionTime.replaceAll("T"," ")}}  </template>
      </el-table-column>
      <el-table-column label="操作人" prop="actionUserName"></el-table-column>
      <el-table-column label="操作事件" prop="actionEvent"></el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
    </el-table>
  </div>
</template>