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
      <el-table-column label="工时名称" prop="labourName"></el-table-column>
      <el-table-column label="工时单价" prop="unitPrice"></el-table-column>
      <el-table-column label="标准工时" prop="labourHours"></el-table-column>
      <el-table-column label="工时费" prop="labourCost"></el-table-column>
      <el-table-column label="工时承担方">
        <template #default="scope">
          {{ scope.row.undertaker === 1 ? "平台" : (scope.row.undertaker === 2 ? "门店" : "")}}
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
    </el-table>
  </div>


</template>