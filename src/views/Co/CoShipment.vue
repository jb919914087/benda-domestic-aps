<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {exportPoShipmentDetails, getPoShipmentDetails} from "@/api/po";
import DoLogistics from "@/views/Po/DoLogistics.vue";
import PoShipmentDetail from "@/views/Po/PoShipmentDetail.vue";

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

defineExpose({setTableData})

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="提交时间" prop="shipmentTime">
        <template #default="scope">{{ scope.row.shipmentTime.replaceAll("T"," ")}}  </template>
      </el-table-column>
      <el-table-column label="物流公司" prop="logisticsName"></el-table-column>
      <el-table-column label="物流单号" prop="logisticsNumber"></el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
    </el-table>
  </div>

</template>