<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {exportPoShipmentDetails, getPoShipmentDetails, poPrintFaceOrder} from "@/api/po";
import PoShipmentLogistics from "@/views/Po/PoShipmentLogistics.vue";
import PoShipmentDetail from "@/views/Po/PoShipmentDetail.vue";
import {copyText} from "@/utils";
import PoShipmentLogisticsTracking from "./PoShipmentLogisticsTracking.vue";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const poLogisticsRef = ref()
const poShipmentDetailRef = ref()
const logisticsTrackingRef = ref()

const setTableData = (data) => {
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
}

const updatePoShipmentDetails = (poShipment) => {
  poLogisticsRef.value.initData(JSON.parse(JSON.stringify(poShipment)))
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
  const link = document.createElement('a')
  //定义文件名
  // const fileName = (poShipment.logisticsName || "") + (poShipment.logisticsNumber || "") + "发货明细.xlsx";  //后面必须加.xlsx，否则文件导出打开会提示文损坏之类的....
  const fileName = "发货明细.xlsx";  //后面必须加.xlsx，否则文件导出打开会提示文损坏之类的....
  // const fileName = '自定义命名的表格名' + new Date().getTime()+'.xlsx';  //返回时间戳
  //  blob(size,type) Blob构造函数，接受两个参数。第一个参数是一个包含实际数据的数组，第二个参数是数据的类型(注：有的需要res.data看后台返回的实际数据参数了)
  let blob = new Blob([res], {type: 'application/vnd.ms-excel'})
  //如果您设置 display:none，将隐藏整个元素，如果您设置 visibility:hidden，元素的内容将不可见，但元素保持原来的位置和大小。
  link.style.display = 'none'
  //URL.createObjectURL() 静态方法会创建一个 DOMString，其中包含一个表示参数中给出的对象的URL。这个 URL 的生命周期和创建它的窗口中的 document 绑定。这个新的URL 对象表示指定的 File 对象或 Blob 对象。该URL可用于指定源 object(blob)的内容。
  link.href = URL.createObjectURL(blob)
  //download="filename" 属性规定被下载的超链接目标。filename规定作为文件名来使用的文本。
  link.download = fileName //下载的文件名
  //link(a)是一个dom元素（一个标签），向body中插入了一个dom(a)元素。
  document.body.appendChild(link)
  //创建一个a链接 使用a.click()模拟点击
  link.click()
  //removeChild() 方法指定元素的某个指定的子节点。以 Node 对象返回被删除的节点，如果节点不存在则返回 null。
  document.body.removeChild(link)
}

const opePrintFace = async (poShipment) => {
  const poShipmentId = poShipment.id

  const {message} = await poPrintFaceOrder({poShipmentId, remarks: ""})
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
    const {message} = await poPrintFaceOrder({poShipmentId, remarks: ""})
    ElMessage.success(message)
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
          <el-button size="small" icon="Link" @click="open100(scope.row)" v-if="false && scope.row.logisticsNumber"  title="快捷打开快递页面"></el-button>
          <el-button size="small" icon="Position" @click="openLogistics(scope.row)" v-if="scope.row.logisticsNumber" title="打开物流进度"></el-button>
        </template>
      </el-table-column>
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
          <el-button size="small" @click="opePrintFace(scope.row)" type="primary" v-if="scope.row.logisticsId === 1 && has(p.poPrintFaceOrder)">打印</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <PoShipmentDetail ref="poShipmentDetailRef"></PoShipmentDetail>
  <PoShipmentLogistics ref="poLogisticsRef" @refresh="$emit('refresh')"></PoShipmentLogistics>
  <PoShipmentLogisticsTracking ref="logisticsTrackingRef"></PoShipmentLogisticsTracking>
</template>