<script setup>
import {onMounted, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import CoPart from "./CoPart.vue"
import CoLabour from "./CoLabour.vue"
import CoImage from "./CoImage.vue"
import CoOperationLog from "./CoOperationLog.vue"
import CoShipment from "./CoShipment.vue"
import HisCos from "./HisCos.vue"
import WarrantyDate from "./WarrantyDate.vue"
import {audit, exportCoDetailByCoId, getCoDto, sign, updateCo} from "@/api/co";
import {useRoute, useRouter} from "vue-router";
import RepaymentPlan from "@/views/Co/RepaymentPlan.vue";
import {exportExcel} from "@/utils";
import {getBrandLabel} from "@/utils/brand.js";


const router = useRouter()
const route = useRoute()

const statusMap = {
  "-2": "已拒绝",
  "-1": "已取消",
  "0": "待旧件寄回",
  "1": "待审核",
  "2": "待返厂签收",
  "3": "已完成",
  "4": "待补充门店"
}


const select = ref("first")
const coDtoRef = ref({co: {}})
const coPartRef = ref()
const coImageRef = ref()
const coLabourRef = ref()
const coShipmentRef = ref()
const hisCosRef = ref()
const coOperationLogRef = ref()
const warrantyDateRef = ref()
const repaymentPlanRef = ref()
const edit = ref(false)

const has = (c) => hasPermission(c)
const p = PermissionConstants

const initData = async () => {
  const coId = route.query.id

  const coDto = (await getCoDto({coId})).data
  edit.value = false

  coDtoRef.value = coDto
  coPartRef.value.setTableData(coDtoRef.value.coParts, edit.value)
  coLabourRef.value.setTableData(coDtoRef.value.coLabours, edit.value)
  coShipmentRef.value.setTableData(coDtoRef.value.coShipments)
  hisCosRef.value.setTableData(coDtoRef.value.hisCos)
  coOperationLogRef.value.setTableData(coDtoRef.value.coOperationLogs)
  coImageRef.value.setTableData(JSON.parse(coDtoRef.value.co.imageData))
}

const openEditAble = ( ) => {
  edit.value = true
  coPartRef.value.setTableData(coDtoRef.value.coParts, edit.value)
  coLabourRef.value.setTableData(coDtoRef.value.coLabours, edit.value)
}

const doAudit = (approval) => {
  const coId = route.query.id
  //通过
  if (approval) {
    ElMessageBox.confirm(
        '审核通过？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
    ).then(async () => {
      const {message} = await audit({coId, approval, remarks: ""})
      await initData()
      ElMessage.success(message)
    }).catch(async () => {
    })
  }

  //拒绝
  if (!approval) {
    ElMessageBox.prompt(
        '输入原因',
        '确定要拒绝吗？',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
    ).then(async (res) => {
      const {message} = await audit({coId, approval, remarks: res.value})
      await initData()
      ElMessage.success(message)
    }).catch(async () => {
    })
  }
}

const updateCoOper = () => {
  ElMessageBox.confirm(
      '确定要提交吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    const {message} = await updateCo(coDtoRef.value)
    await initData()
    ElMessage.success(message)
  }).catch(async () => {
  })
}


const doSign = (agree) => {
  const coId = route.query.id
  //通过
  if (agree) {
    ElMessageBox.confirm(
        '确定签收吗？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
    ).then(async () => {
      const {message} = await sign({coId, agree, remarks: ""})
      await initData()
      ElMessage.success(message)
    }).catch(async () => {
    })
  }

  //拒绝
  if (!agree) {
    ElMessageBox.prompt(
        '输入原因',
        '确定要拒绝签收吗？',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
    ).then(async (res) => {
      const {message} = await sign({coId, agree, remarks: res.value})
      await initData()
      ElMessage.success(message)
    }).catch(async () => {
    })
  }
}

const detailSa = (saId) => {
  // router.push({
  //   path: "/DetailCo",
  //   query: {
  //     id: m.id
  //   }
  // })
  let routeData = router.resolve({
    path: "/EditeSa",
    query: {
      id: saId
    }
  })
  window.open(routeData.href, '_blank')

}

const openWarrantyDate = () => {
  warrantyDateRef.value.initData(JSON.parse(JSON.stringify(coDtoRef.value.co)))
}
const openRepaymentPlan = () => {
  repaymentPlanRef.value.initData(JSON.parse(JSON.stringify(coDtoRef.value)))
}

const exportCoDetailsExcel = async () => {
  const res = await exportCoDetailByCoId({coId: coDtoRef.value.co.id,})
  exportExcel(res, "理赔明细数据")
}

onMounted(() => {
  initData()
})

</script>
<template>

  <div class="elForm" v-if="has(p.getCoDto)">
    <el-form status-icon class="form">
      <el-form-item label="索赔单号：" class="grid2">{{ coDtoRef.co.claimNumber }}（{{ statusMap[coDtoRef.co.status] }}）</el-form-item>
      <el-form-item label="维保单号：">{{ coDtoRef.co.moNumber }}</el-form-item>

      <el-form-item label="车架号：" class="grid2">{{ coDtoRef.co.vin }}（{{ coDtoRef.co.motorName }}）</el-form-item>
      <el-form-item label="车主姓名：">{{ coDtoRef.co.ownerName }}</el-form-item>
      <el-form-item label="行驶里程：">{{ coDtoRef.co.mileage }}km</el-form-item>

      <el-form-item label="售出门店：">{{ coDtoRef.co.sellingStoreName }}</el-form-item>
      <el-form-item label="三包有效期：" class="grid2">
        {{ (coDtoRef.co.warrantyStartDate + "").substring(0, 10) }}&nbsp;至&nbsp;{{ (coDtoRef.co.warrantyEndDate + "").substring(0, 10) }}
        &nbsp;&nbsp;&nbsp;&nbsp;<a :href="coDtoRef.co.invoiceImageUrl" target="_blank" style="color: #3a8ee6" v-if="coDtoRef.co.invoiceImageUrl">查看发票</a>
        &nbsp;&nbsp;&nbsp;&nbsp;<span v-else>没有发票</span>
        &nbsp;&nbsp;&nbsp;&nbsp;<el-button size="small" @click="openWarrantyDate()" v-if="has(p.updateWarrantyDate)">修改</el-button>
      </el-form-item>

      <el-form-item label="申请门店：">{{ coDtoRef.co.applyingStoreName }}</el-form-item>
      <el-form-item label="申请单人：">{{ coDtoRef.co.applicantName }}</el-form-item>
      <el-form-item label="申请时间：">{{ (coDtoRef.co.applicationTime + "").replaceAll("T", " ") }}</el-form-item>

      <el-form-item label="服务活动：">
        {{ coDtoRef.co.saName }} &nbsp;&nbsp;&nbsp;&nbsp;
        <el-button size="small" @click="detailSa(coDtoRef.co.saId)" v-if="false">详情</el-button>
      </el-form-item>
      <el-form-item label="索赔金额：" class="grid2">{{ coDtoRef.co.claimAmount }}</el-form-item>
      <el-form-item label="品牌：">{{ getBrandLabel(coDtoRef.co.brand) }}</el-form-item>

      <el-form-item label="故障描述：" class="grid3">{{ coDtoRef.co.faultDescription }}</el-form-item>

      <el-form-item label="维修方案：" class="grid3">{{ coDtoRef.co.repairPlan }}</el-form-item>

      <el-form-item label="备注：" class="grid3">{{ coDtoRef.co.remarks }}</el-form-item>

      <el-form-item label="" class="grid3">
        <el-button type="primary" icon="search" @click="exportCoDetailsExcel" v-if="has(p.exportCoDetailByCoId)">导出明细</el-button>
      </el-form-item>
    </el-form>
  </div>


  <el-tabs type="card" v-model="select" v-if="has(p.getCoDto)">
    <el-tab-pane label="索赔明细" name="first">
      <div class="paneTitle">配件费：<span>￥{{ Number(coDtoRef.coPartAmount).toFixed(2) || 0 }}</span></div>
      <CoPart ref="coPartRef"></CoPart>
      <span class="paneTitle" style="margin-right: 50px;">
        工时费：<span>￥{{ Number(coDtoRef.coLabourAmount).toFixed(2) || 0 }}</span>
      </span>
      <span class="paneTitle" v-if="coDtoRef.co.repaymentPlan !== 0" style="margin-right: 50px;">
        费用承担方:
        <span v-if="coDtoRef.co.repaymentPlan === 1">{{ coDtoRef.co.repaymentStoreName }}（门店）</span>
        <span v-if="coDtoRef.co.repaymentPlan === 2">{{ coDtoRef.co.repaymentStoreName }}（门店）</span>
        <span v-if="coDtoRef.co.repaymentPlan === 3">平台</span>
      </span>
      <br>
      <br>
      <CoLabour ref="coLabourRef" v-show="false"></CoLabour>
    </el-tab-pane>
    <el-tab-pane label="图片材料" name="second">
      <CoImage ref="coImageRef"></CoImage>
    </el-tab-pane>
    <el-tab-pane label="返厂物流" name="third">
      <CoShipment ref="coShipmentRef"></CoShipment>
    </el-tab-pane>
    <el-tab-pane label="历史索赔记录" name="fourth">
      <HisCos ref="hisCosRef"></HisCos>
    </el-tab-pane>
    <el-tab-pane label="操作记录" name="fifth">
      <CoOperationLog ref="coOperationLogRef"></CoOperationLog>
    </el-tab-pane>
  </el-tabs>

  <div class="dialog-footer" v-if="edit" v-show="has(p.updateCo)">
    <el-button icon="Check" @click="updateCoOper()" type="primary">保存</el-button>
  </div>
  <div class="dialog-footer" v-else-if="coDtoRef.co.status === 4" v-show="has(p.updateRepaymentPlan)">
    <el-button icon="Check" @click="openRepaymentPlan()" type="primary">补充门店</el-button>
  </div>
  <div class="dialog-footer" v-else-if="!edit && coDtoRef.co.status === 1" v-show="has(p.coAudit)">
    <el-button icon="Check" @click="openEditAble" type="primary">编辑</el-button>
    <el-button icon="Check" @click="doAudit(true)" type="primary">通过</el-button>
    <el-button icon="Close" @click="doAudit(false)" type="warning">拒绝</el-button>
  </div>
  <div class="dialog-footer" v-else-if="coDtoRef.co.status === 2" v-show="has(p.coSign)">
    <el-button icon="Check" @click="doSign(true)" type="primary">签收</el-button>
    <el-button icon="Close" @click="doSign(false)" type="warning">配件不齐，拒绝签收</el-button>
  </div>
  <div class="dialog-footer" v-else-if="false">
    <el-button icon="Close" @click="router.back()" type="primary">返回</el-button>
  </div>

  <WarrantyDate ref="warrantyDateRef" @refresh="initData"></WarrantyDate>
  <RepaymentPlan ref="repaymentPlanRef" @refresh="initData"></RepaymentPlan>

</template>

<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.elForm .form {
  display: grid;
  grid-template-columns: 400px 300px 300px;
}

.elForm .form .grid2 {
  grid-column-start: 1;
  grid-column-end: 2;
}

.elForm .form .grid3 {
  grid-column-start: 1;
  grid-column-end: 4;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}

.el-form-item--default {
  margin-right: 10px;
}

.line {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
}

.line .unit {
  margin-bottom: 18px;
}

.paneTitle {
  width: 100%;
  padding: 0 0 5px 0;
  color: #1b1e21;
  font-size: 15px;
}

.paneTitle span {
  color: #f53b3b;
}

.dialog-footer {
  margin-top: 50px;
}
</style>