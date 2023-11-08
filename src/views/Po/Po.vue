<script setup>
import {onMounted, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import PoPart from "./PoPart.vue"
import PoShipment from "./PoShipment.vue"
import DoDelivery from "./DoDelivery.vue"
import {audit, cancel, getPoDto} from "@/api/po";
import {useRoute, useRouter} from "vue-router";
import {updatePart} from "@/api/part";


const router = useRouter()
const route = useRoute()

const poRef = ref({})
const poPartRef = ref()
const poShipmentRef = ref()
const poDoDeliveryRef = ref()


const has = (c) => hasPermission(c)
const p = PermissionConstants

const initData = async () => {
  const poId = route.query.id
  const poDto = (await getPoDto({poId})).data
  poRef.value = poDto.po
  poPartRef.value.setTableData(poDto.poParts)
  poShipmentRef.value.setTableData(poDto.poShipments)
}

const openDelivery = async () => {
  const poId = route.query.id
  const poDto = (await getPoDto({poId})).data
  poDoDeliveryRef.value.initData(poDto.poParts)
}
const doAudit = async (approval) => {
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
      await audit({poId, approval, remarks: ""})
      await initData()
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
    ).then(async (value) => {
      await audit({poId, approval, remarks: value})
      await initData()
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
      <el-form-item label="采购单号：">{{ poRef.orderNumber }}</el-form-item>
      <el-form-item label="状态：">{{ poRef.status }}</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="门店名称：">{{ poRef.storeName }}</el-form-item>
      <el-form-item label="下单人：">{{ poRef.userName }}</el-form-item>
      <el-form-item label="下单时间：">{{ poRef.orderTime }}</el-form-item>
      <el-form-item label="订单金额：">{{ poRef.orderAmount }}</el-form-item>
      <el-form-item label="备注：" class="remarks">{{ poRef.remarks }}</el-form-item>
    </el-form>
  </div>
  <div class="paneTitle">
    配件信息
  </div>
  <PoPart ref="poPartRef"></PoPart>
  <div class="paneTitle">
    发货信息
  </div>
  <div class="searchbar">
    <el-form :inline="true">
      <el-form-item>
        <el-button type="primary" icon="Plus" @click="openDelivery">发货</el-button>
      </el-form-item>
      <el-form-item>
        待发货：<span> {{ (poRef.quantity - poRef.shippedQuantity) || 0 }} </span>
      </el-form-item>
    </el-form>
  </div>
  <PoShipment ref="poShipmentRef" @refresh="initData"></PoShipment>

  <DoDelivery ref="poDoDeliveryRef" @refresh="initData"></DoDelivery>

  <template #footer>
      <span class="dialog-footer">
          <el-button icon="RefreshRight" @click="doAudit(true)">通过</el-button>
          <el-button type="primary" icon="Position" @click="doAudit(false)">拒绝</el-button>
      </span>
  </template>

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
  font-weight: 1000;
  padding: 20px 0px;
  margin-top: 40px;
  color: #8c939d;
}
</style>
