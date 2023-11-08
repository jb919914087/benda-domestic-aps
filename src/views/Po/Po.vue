<script setup>
import {onMounted, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import PoPart from "./PoPart.vue"
import PoShipment from "./PoShipment.vue"
import {getPoDto} from "@/api/po";
import {useRoute, useRouter} from "vue-router";


const router = useRouter()
const route = useRoute()

const select = ref("first")

const poRef = reactive({})
const poPartRef = ref()
const poShipmentRef = ref()

const has = (c) => hasPermission(c)
const p = PermissionConstants

const initData = async () => {
  const poId = route.query.id
  if (poId) {
    const poDto = (await getPoDto({poId})).data
    poRef.value = poDto.po
    poPartRef.value.setTableData(poDto.poParts)
    poShipmentRef.value.setTableData(poDto.poShipments)
  }
}

onMounted(() => {
  initData()
})

</script>
<template>

  <div class="elForm">
    <el-form status-icon  :model="poRef">
      <div class="line">
        <el-form-item label="采购单号："> <el-input v-model="poRef.id" placeholder="配件名称/配件编号" style="width: 270px;"/> </el-form-item>
        <el-form-item label="状态：">{{ poRef.id }}</el-form-item>
        <el-form-item label=""></el-form-item>
      </div>
      <div class="line">
        <el-form-item label="门店名称：">{{ poRef.id }}</el-form-item>
        <el-form-item label="下单人：">{{ poRef.id }}</el-form-item>
        <el-form-item label="下单时间：">{{ poRef.id }}</el-form-item>
      </div>
      <div class="line">
        <el-form-item label="订单金额：">{{ poRef.id }}</el-form-item>
        <el-form-item label="备注：">{{ poRef.id }}</el-form-item>
        <el-form-item label=""></el-form-item>
      </div>
    </el-form>
  </div>
  <PoPart ref="poPartRef"></PoPart>
  <PoShipment ref="poShipmentRef"></PoShipment>
</template>

<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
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
