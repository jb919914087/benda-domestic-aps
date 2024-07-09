<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {exportPoShipmentDetails, getPoShipmentDetails, poPrintFaceOrder} from "@/api/po";
import PoShipmentLogistics from "@/views/Po/PoShipmentLogistics.vue";
import PoShipmentDetail from "@/views/Po/PoShipmentDetail.vue";
import {copyText, exportExcel} from "@/utils";
import PoShipmentLogisticsTracking from "./PoShipmentLogisticsTracking.vue";
import PoDelivery2 from "@/views/Po/PoDelivery2.vue";
import {getPrintParam} from "@/api/kdn";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const poLogisticsRef = ref()
const poDelivery2Ref = ref()
const poShipmentDetailRef = ref()
const logisticsTrackingRef = ref()


const setTableData = (data) => {
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
}

const updatePoShipmentDetails = (poShipment) => {
  poDelivery2Ref.value.initData2(JSON.parse(JSON.stringify(poShipment)))
}


const copyLogisticsNumber = (poShipment) => {
  copyText(poShipment.logisticsNumber).then(function (e) {
  }, function (e) {
  })
}

const open100 = (poShipment) => {
  copyText(poShipment.logisticsNumber).then(function (e) {
    window.open("https://www.kuaidi100.com/")
  }, function (e) {
  })
}
const openLogistics = (poShipment) => {
  logisticsTrackingRef.value.initData(JSON.parse(JSON.stringify(poShipment)))
}
const openPoShipmentDetails = async (poShipmentId) => {
  const details = (await getPoShipmentDetails({poShipmentId})).data
  poShipmentDetailRef.value.initData(details)
}
const doExportPoShipmentDetails = async (poShipment) => {
  // 接口请求
  const res = await exportPoShipmentDetails({poShipmentId: poShipment.id})
  exportExcel(res, "发货明细")
}

const opePrintFace = (poShipment) => {
  poDelivery2Ref.value.initData2(JSON.parse(JSON.stringify(poShipment)), true)
  return

  ElMessageBox.confirm(
      '确定要打印吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    // 中通面单云直接打印
    if (poShipment.logisticsId === 1) {
      const {message} = await poPrintFaceOrder({poShipmentId: poShipment.id})
      ElMessage.success(message)
      return
    }


  }).catch(async () => {
  })


}


defineExpose({setTableData})
defineEmits(['refresh'])

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="物流" width="450">
        <template #default="scope">
          {{ scope.row.logisticsName }}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          {{ scope.row.logisticsNumber }}&nbsp;&nbsp;&nbsp;&nbsp;
          <el-button size="small" icon="EditPen" @click="updatePoShipmentDetails(scope.row)" v-if="scope.row.logisticsId" v-show="has(p.updatePoShipment)" title="修改"></el-button>
          <el-button size="small" icon="Plus" @click="updatePoShipmentDetails(scope.row)" v-else v-show="has(p.updatePoShipment)" title="填写"></el-button>
          <el-button size="small" icon="CopyDocument" @click="copyLogisticsNumber(scope.row)" v-if="scope.row.logisticsNumber" title="复制"></el-button>
          <el-button size="small" icon="Link" @click="open100(scope.row)" v-if="false && scope.row.logisticsNumber" title="快捷打开快递页面"></el-button>
          <el-button size="small" icon="Position" @click="openLogistics(scope.row)" v-if="scope.row.logisticsNumber" title="打开物流进度"></el-button>
        </template>
      </el-table-column>
      <el-table-column label="物流订单编号" prop="logisticsOrderCode"></el-table-column>
      <el-table-column label="发货数量" prop="shippedQuantity"></el-table-column>
      <el-table-column label="发货人" prop="shippedUserName"></el-table-column>
      <el-table-column label="发货时间" prop="shippedTime">
        <template #default="scope">
          {{ scope.row.shippedTime ? scope.row.shippedTime.replaceAll("T", " ") : "" }}
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button size="small" @click="openPoShipmentDetails(scope.row.id)">明细</el-button>
          <el-button size="small" @click="doExportPoShipmentDetails(scope.row)" v-if="has(p.exportPoShipmentDetails)">下载</el-button>
          <el-button size="small" @click="opePrintFace(scope.row)" type="primary"
                     v-if="(scope.row.logisticsId === 1 || scope.row.logisticsId === 2 || scope.row.logisticsId === 3) && has(p.poPrintFaceOrder)"
          >打印
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <PoShipmentDetail ref="poShipmentDetailRef"></PoShipmentDetail>
  <PoShipmentLogistics ref="poLogisticsRef" @refresh="$emit('refresh')"></PoShipmentLogistics>
  <PoShipmentLogisticsTracking ref="logisticsTrackingRef"></PoShipmentLogisticsTracking>
  <PoDelivery2 ref="poDelivery2Ref" @refresh="$emit('refresh')"></PoDelivery2>


</template>