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
const detailCo = (m) => {
  // router.push({
  //   path: "/DetailCo",
  //   query: {
  //     id: m.id
  //   }
  // })
  let routeData = router.resolve({
    path: "/DetailCo",
    query: {
      id: m.id
    }
  })
  window.open(routeData.href, '_blank')

}

defineExpose({
  setTableData
});

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="索赔提交时间" prop="applicationTime">
        <template #default="scope">{{ scope.row.applicationTime.replaceAll("T"," ")}}  </template>
      </el-table-column>
      <el-table-column label="索赔单号">
        <template #default="scope">
          {{scope.row.claimNumber}} &nbsp;&nbsp;&nbsp;&nbsp;<el-button size="small" @click="detailCo(scope.row)">详情</el-button>
        </template>
      </el-table-column>
      <el-table-column label="申请活动" prop="saName"></el-table-column>
      <el-table-column label="索赔金额（元）" prop="claimAmount"></el-table-column>
      <el-table-column label="索赔门店" prop="applyingStoreName"></el-table-column>
    </el-table>
  </div>


</template>