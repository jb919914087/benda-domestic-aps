<script setup>
import {onMounted, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import CoPart from "./CoPart.vue"
import CoLabour from "./CoLabour.vue"
import {audit, getCoDto} from "@/api/co";
import {useRoute, useRouter} from "vue-router";


const router = useRouter()
const route = useRoute()

const statusMap = {
  "-2": "已拒绝",
  "-1": "已取消",
  "0": "待补充物流",
  "1": "待审核",
  "2": "待返厂签收",
  "3": "已完成"
}

const coDtoRef = ref({co:{}})
const coPartRef = ref()
const coLabourRef = ref()

const has = (c) => hasPermission(c)
const p = PermissionConstants

const initData = async () => {
  const coId = route.query.id
  console.log("coId", coId)
  const coDto = (await getCoDto({coId})).data
  console.log(coDto)
  coDtoRef.value = coDto
  coPartRef.value.setTableData(coDto.coParts)
  coLabourRef.value.setTableData(coDto.coParts)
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

onMounted(() => {
  initData()
})

</script>
<template>

  <div class="elForm">
    <el-form status-icon class="form">
      <el-form-item label="采购单号：">{{ coDtoRef.co.claimNumber }}</el-form-item>
      <el-form-item label="状态：">{{ statusMap[coDtoRef.co.status] }}</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="门店名称：">{{ coDtoRef.co.applyingStoreName }}</el-form-item>
      <el-form-item label="下单人：">{{ coDtoRef.co.applicantName }}</el-form-item>
      <el-form-item label="下单时间：">{{ coDtoRef.co.applicationTime }}</el-form-item>
      <el-form-item label="订单金额：">{{ coDtoRef.co.claimAmount }}</el-form-item>
      <el-form-item label="备注：" class="remarks">{{ coDtoRef.co.remarks }}</el-form-item>
    </el-form>
  </div>

  <div class="paneTitle">
    配件费：{{ 21 }}
  </div>
  <CoPart ref="coPartRef"></CoPart>

  <div class="paneTitle">
    工时费：{{ 12 }}
  </div>
  <CoLabour ref="coLabourRef"></CoLabour>


  <div class="dialog-footer" v-if="coDtoRef.co.status === 0">
    <el-button icon="Check" @click="doAudit(true)" type="primary">通过</el-button>
    <el-button icon="Close" @click="doAudit(false)" type="warning">拒绝</el-button>
  </div>

</template>

<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.elForm .form {
  display: grid;
  grid-template-columns: 300px 200px 300px;
}

.elForm .form .remarks {
  grid-column-start: 2;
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
  border-top: #e8e8e8 1px solid;
  font-weight: 700;
  padding: 20px 0px;
  margin-top: 40px;
  color: #1b1e21;
}

.dialog-footer {
  margin-top: 50px;
}
</style>
