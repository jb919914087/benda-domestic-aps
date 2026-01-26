<script setup>
import {onMounted, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import PoPart from "./PoPart.vue"
import PoShipment from "./PoShipment.vue"
import PoDelivery from "./PoDelivery.vue"
import {audit, getPoDto} from "@/api/po";
import {onBeforeRouteLeave, useRoute, useRouter} from "vue-router";
import PoOperationLog from "@/views/Po/PoOperationLog.vue";
import {isAdmin} from "@/utils/auth";
import {listAccType} from "@/api/acc";
import PoDelivery2 from "@/views/Po/PoDelivery2.vue";


const router = useRouter()
const route = useRoute()

const poDtoRef = ref({})
const poRef = ref({})
const poPartRef = ref()
const poShipmentRef = ref()
const poDelivery2Ref = ref()
const poOperationLogRef = ref()
const accTypes = ref([])
const accTypeMap = {}

const statusMap = {
  "-2": "拒绝",
  "-1": "已取消",
  "0": "待支付",
  "1": "待审核",
  "2": "待发货",
  "3": "发货中",
  "4": "已完结"
}

const has = (c) => hasPermission(c)
const p = PermissionConstants

const admin = ref(false)

const initData = async () => {
  accTypes.value = (await listAccType()).data
  for (const o of accTypes.value) {
    accTypeMap[o.id] = o
  }
  admin.value = isAdmin()
  const poId = route.query.id
  const poDto = (await getPoDto({poId})).data
  poDtoRef.value = poDto
  poRef.value = poDto.po
  poPartRef.value.setTableData(poDto.poParts, poDto.po)
  poShipmentRef.value.setTableData(poDto.poShipments)
  poOperationLogRef.value.setTableData(poDto.poOperationLogs)
}

const openDelivery = async () => {
  if (!has(p.poDelivery)) return
  const poId = route.query.id
  poDelivery2Ref.value.initData(poId)
}

const doAudit = (approval) => {
  const poId = route.query.id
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
      const {message} = await audit({poId, approval, remarks: ""})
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
      const {message} = await audit({poId, approval, remarks: res.value})
      await initData()
      ElMessage.success(message)
    }).catch(async () => {
    })
  }
}

onBeforeRouteLeave((to, from, next) => {
  to.meta.keepAlive = true;
  next(0);
})

onMounted(() => {
  initData()
})

</script>
<template>

  <div class="elForm" v-if="has(p.getPoDto)">
    <el-form status-icon class="form">
      <el-form-item label="采购单号：">{{ poRef.orderNumber }}</el-form-item>
      <el-form-item label="状态：">{{ statusMap[poRef.status] }}</el-form-item>
      <el-form-item label="门店名称：">{{ poRef.storeName }}</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="下单人：">{{ poRef.userName }}</el-form-item>
      <el-form-item label="下单时间：">{{ poRef.orderTime ? poRef.orderTime.replaceAll("T", " ") : "" }}</el-form-item>
      <el-form-item label="扣款账户："> {{ accTypeMap[poDtoRef.accTypeId ] ? accTypeMap[poDtoRef.accTypeId ].name : "" }}</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="配件金额：">{{ poRef.partAmount }}</el-form-item>
      <!-- TODO：在和业务讨论 什么时候 放开-->
      <el-form-item label="运费金额：" v-if="false">{{ poRef.logisticsAmount>0?poRef.logisticsAmount:"" }}{{ poRef.logisticsWay === 1 ? "0（包邮）" : poRef.logisticsWay === 2 ? "（到付）" : "（自费）" }}</el-form-item>
      <el-form-item label="订单金额：">{{ poRef.orderAmount }}</el-form-item>
      <el-form-item label="订单金额：">{{ poRef.orderType === 0 ? "配件类型" : (poRef.orderType === 1 ? "装修订单" : "其他") }}</el-form-item>
      <el-form-item label="备注：" class="remarks">{{ poRef.remarks }}</el-form-item>
    </el-form>
  </div>
  <div class="paneTitle" v-if="has(p.getPoDto)">
    配件信息
  </div>
  <PoPart ref="poPartRef" v-if="has(p.getPoDto)"></PoPart>

  <blockquote v-show="poRef.status === 2 || poRef.status === 3 || poRef.status === 4 " v-if="has(p.getPoDto)">
    <div class="paneTitle">
      发货信息
    </div>
    <div class="searchbar" v-show="poRef.status === 2 || poRef.status === 3 ">
      <el-form :inline="true">
        <el-form-item>
          <el-button type="primary" icon="Plus" @click="openDelivery" v-if="has(p.poDelivery)">发货</el-button>
        </el-form-item>
        <el-form-item @click="openDelivery" style="cursor: pointer">
          待发货：<span> {{ (poRef.quantity - poRef.shippedQuantity) || 0 }} </span>
        </el-form-item>
      </el-form>
    </div>
    <PoShipment ref="poShipmentRef" @refresh="initData"></PoShipment>
  </blockquote>

  <div class="paneTitle">
    操作记录
  </div>

  <PoOperationLog ref="poOperationLogRef"></PoOperationLog>


  <PoDelivery2 ref="poDelivery2Ref" @refresh="initData"></PoDelivery2>
  
  <div class="dialog-footer" v-show="poRef.status === 1" v-if="admin && has(p.getPoDto)">
    <el-button icon="Check" @click="doAudit(true)" type="primary" v-if="has(p.poAudit)">通过</el-button>
    <el-button icon="Close" @click="doAudit(false)" type="warning" v-if="has(p.poAudit)">拒绝</el-button>
  </div>
  <div class="dialog-footer" v-if="false">
    <el-button icon="Close" @click="router.back()" type="primary">返回</el-button>
  </div>

</template>

<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.elForm .form {
  display: grid;
  grid-template-columns: 300px 300px 300px 300px;
}

.elForm .form .remarks {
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
  border-top: #e8e8e8 1px solid;
  font-weight: 1000;
  padding: 20px 0px;
  margin-top: 40px;
  color: #8c939d;
}

.dialog-footer {
  margin-top: 50px;
}
</style>
