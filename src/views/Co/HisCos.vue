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
      <el-table-column label="索赔提交时间" prop="applicationTime"></el-table-column>
      <el-table-column label="索赔单号" prop="claimNumber"></el-table-column>
      <el-table-column label="申请活动" prop="saName"></el-table-column>
      <el-table-column label="索赔金额（元）" prop="claimAmount"></el-table-column>
      <el-table-column label="索赔门店" prop="applyingStoreName"></el-table-column>
    </el-table>
  </div>


</template>