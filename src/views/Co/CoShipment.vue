<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {copyText} from "@/utils";
import Logistics from "./Logistics.vue"

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const logisticsRef = ref()

const setTableData = (data) => {
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
}

defineExpose({setTableData})


const copyLogisticsNumber = (coShipment) => {
  copyText(coShipment.logisticsNumber).then(function (e) {
  }, function (e) {
  })
}

const open100 = (coShipment) => {
  copyText(coShipment.logisticsNumber).then(function (e) {
    window.open("https://www.kuaidi100.com/")
  }, function (e) {
  })
}
const openLogistics = (coShipment) => {
  logisticsRef.value.initData(JSON.parse(JSON.stringify(coShipment)))
}


</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="提交时间" prop="shipmentTime">
        <template #default="scope">{{ scope.row.shipmentTime.replaceAll("T", " ") }}</template>
      </el-table-column>
      <el-table-column label="物流公司" prop="logisticsName"></el-table-column>
      <el-table-column label="物流单号" prop="logisticsNumber">
        <template #default="scope">
          {{ scope.row.logisticsNumber }}&nbsp;&nbsp;&nbsp;&nbsp;
          <el-button size="small" icon="CopyDocument" @click="copyLogisticsNumber(scope.row)" v-if="scope.row.logisticsNumber" title="复制"></el-button>
          <el-button size="small" icon="Link" @click="open100(scope.row)" v-if="scope.row.logisticsNumber" title="快捷打开快递页面"></el-button>
          <el-button size="small" icon="Position" @click="openLogistics(scope.row)" v-if="scope.row.logisticsNumber" title="打开物流进度"></el-button>
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
    </el-table>
  </div>
  <Logistics ref="logisticsRef"></Logistics>
</template>