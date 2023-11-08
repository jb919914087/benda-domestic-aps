<script setup>
import {onMounted, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import PoPart from "./PoPart.vue"
import PoShipment from "./PoShipment.vue"
import DoDelivery from "./DoDelivery.vue"
import DoLogistics from "./DoLogistics.vue"
import {getPoDto} from "@/api/po";
import {useRoute, useRouter} from "vue-router";


const router = useRouter()
const route = useRoute()

const poRef = ref({})
const poPartRef = ref()
const poShipmentRef = ref()
const poDoDeliveryRef = ref()
const poLogisticsRef = ref()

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
  <br>配件信息<br><br>
  <PoPart ref="poPartRef"></PoPart>
  <br>发货信息<br><br>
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
  <PoShipment ref="poShipmentRef"></PoShipment>
  <DoDelivery ref="poDoDeliveryRef" @refresh="initData"></DoDelivery>
  <DoLogistics ref="poLogisticsRef" @refresh="initData"></DoLogistics>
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
</style>
