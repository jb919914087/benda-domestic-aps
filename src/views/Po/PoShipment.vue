<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {getPoShipmentDetails} from "@/api/po";
import DoLogistics from "@/views/Po/DoLogistics.vue";
import PoShipmentDetail from "@/views/Po/PoShipmentDetail.vue";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const poLogisticsRef = ref()
const poShipmentDetailRef = ref()

const setTableData = (data) => {
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
}

const updatePoShipmentDetails = (poShipment) => {
  poLogisticsRef.value.initData(poShipment)
}
const openPoShipmentDetails = async (poShipmentId) => {
  const details = (await getPoShipmentDetails({poShipmentId})).data
  poShipmentDetailRef.value.initData(details)
}
const exportPoShipmentDetails = (poShipmentId) => {

}

defineExpose({
  setTableData
});

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="物流">
        <template #default="scope">
          {{ scope.row.logisticsName }}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          {{ scope.row.logisticsNumber }}&nbsp;&nbsp;&nbsp;&nbsp;
          <el-button-group size="small" @click="updatePoShipmentDetails(scope.row)" v-if="scope.row.logisticsId">修改</el-button-group>
          <el-button-group size="small" @click="updatePoShipmentDetails(scope.row)" v-else>填写</el-button-group>
        </template>
      </el-table-column>
      <el-table-column label="发货数量" prop="shippedQuantity"></el-table-column>
      <el-table-column label="发货人" prop="shippedUserName"></el-table-column>
      <el-table-column label="发货时间" prop="shippedTime"></el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small" @click="openPoShipmentDetails(scope.row.id)">明细</el-button-group>
          &nbsp;&nbsp;&nbsp;&nbsp;
          <el-button-group size="small" @click="exportPoShipmentDetails(scope.row.id)">下载</el-button-group>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <DoLogistics ref="poLogisticsRef" @refresh="$emit('refresh')"></DoLogistics>
  <PoShipmentDetail ref="poShipmentDetailRef"></PoShipmentDetail>

</template>