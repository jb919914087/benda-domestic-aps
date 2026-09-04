<script setup>
import {onMounted, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {onBeforeRouteLeave, useRoute, useRouter} from "vue-router";
import {listShop} from "@/api/dict";
import OrderQueryPart from "./OrderQueryPart.vue"
import {listAccType, queryAccount} from "@/api/acc";
import {getLogisticsAmount, poCreate} from "@/api/po";
import {parseThousandthWithAccTypeId} from "@/utils";
import {isAdmin, isShop, shop} from "@/utils/auth";
import {getBrandLabel} from "@/utils/brand.js";


const router = useRouter()
const route = useRoute()

const poRef = ref({po: {}, poParts: []})
const orderQueryPartRef = ref()
const multipleTableRef = ref(null)


const has = (c) => hasPermission(c)
const p = PermissionConstants

const accs = ref([])

const shops = ref([])
const shopMap = {}
const accTypes = ref([])
const accTypeMap = {}

const ruleFormRef = ref()
const rules = reactive({
  orderAmount: [
    {required: true, message: '订单金额不能为空', trigger: 'change'}
  ],
  accTypeId: [
    {required: true, message: '请选择账户类型', trigger: 'change'}
  ],
  poParts: [
    {required: true, message: '请添加配件', trigger: 'change'}
  ],
  "po.orderType": [
    {required: true, message: '请添加类型', trigger: 'change'}
  ],
  "po.storeId": [
    {required: false, message: '请选择采购门店', trigger: 'change'}
  ],
})
const admin = ref(false)

const initData = async () => {
  admin.value = isAdmin()
  poRef.value = {po: {}, poParts: [], logisticsId: 0}

  shops.value = (await listShop()).data
  for (const o of shops.value) {
    shopMap[o.id] = o
  }

  accTypes.value = (await listAccType()).data
  for (const o of accTypes.value) {
    accTypeMap[o.id] = o
  }
  if (isShop) {
    const loginShop = shop();
    poRef.value.po.storeId = loginShop.id
    await onSelectShop(loginShop.id)
  }
}
const openQueryPart = async () => {
  orderQueryPartRef.value.initData()
}
const addParts = async (parts) => {
  if (!parts || parts.length === 0) return
  for (const part of parts) {
    part.partId = part.id
    const r = poRef.value.poParts.find(p => p.partId === part.partId)
    if (!r) {
      poRef.value.poParts.push(part)
    }
  }
  await updateAmount()
}
const updateAmount = async () => {

  poRef.value.partAmount = 0
  for (let part of poRef.value.poParts) {
    if (!part.quantity || !part.amount) {
      part.quantity = 1
    }
    part.unitPrice = part.purchasePriceCny
    part.unitWeight = part.weight
    part.amount = part.quantity * part.purchasePriceCny
    poRef.value.partAmount += part.amount
  }

  const {data} = await getLogisticsAmount(poRef.value);
  poRef.value.logisticsAmount = data.amount
  poRef.value.freeShippingLacksAmount = data.freeShippingLacksAmount
  poRef.value.orderAmount = poRef.value.partAmount + poRef.value.logisticsAmount

}

const deletePart = (part) => {
  ElMessageBox.confirm(
      '确定删除吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    poRef.value.poParts = poRef.value.poParts.filter(item => item.partId !== part.partId);
    updateAmount()
  }).catch(async () => {
  })
}
const submit = (formEl) => {
  if (!formEl) return

  formEl.validate(async (valid) => {
    if (!valid) {
      return
    }
    ElMessageBox.confirm(
        '提交订单？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
    ).then(async () => {
      const {message} = await poCreate(poRef.value)
      ElMessage.success(message)
      router.back()
    }).catch(async () => {
    })

  })

}
const cancel = (approval) => {
  ElMessageBox.confirm(
      '取消？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    router.back()
  }).catch(async () => {
  })
}
const onSelectShop = async (shopId) => {
  accs.value = []
  let shop = shopMap[shopId];


  {
    const accTypeId = 1
    const accTypeName = accTypeMap[accTypeId] ? accTypeMap[accTypeId].name : "售后账户"

    const {data} = await queryAccount({
      entityId: shopId,
      entityTypeId: 3,
      entityName: shop.shopName,
      accTypeId
    })
    if (data) {
      data.accTypeName = accTypeName
      accs.value.push(data)
    }
  }


  {
    const accTypeId = 11
    const accTypeName = accTypeMap[accTypeId] ? accTypeMap[accTypeId].name : "售后补贴账户"

    const {data} = await queryAccount({
      entityId: shopId,
      entityTypeId: 3,
      entityName: shop.shopName,
      accTypeId
    })
    if (data) {
      data.accTypeName = accTypeName
      accs.value.push(data)
    }
    poRef.value.accTypeId = accTypeId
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
  <div class="elForm" v-if="has(p.poCreate)">
    <el-form status-icon class="form" ref="ruleFormRef" :model="poRef" :rules="rules">
      <el-form-item label="采购门店：" prop="po.storeId" v-if="admin">
        <el-select v-model="poRef.po.storeId" placeholder="选择" clearable filterable @change="onSelectShop">
          <el-option v-for="item in shops" :key="item.id" :label="item.id +' '+ item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="订单类型：" prop="po.orderType">
        <el-select v-model="poRef.po.orderType" placeholder="选择">
          <el-option label="配件订单" :value="0"/>
          <el-option label="装修订单" :value="1"/>
        </el-select>
      </el-form-item>
      <el-form-item label="配件信息：" prop="poParts">
        <div class="tablebar" style="width: 100%">
          <el-button icon="Plus" @click="openQueryPart" type="primary" v-if="has(p.poCreate)">添加配件</el-button>
          <el-table ref="multipleTableRef" :data="poRef.poParts" key="id" border>
            <el-table-column label="配件Id" prop="partId" width="100px"></el-table-column>
            <el-table-column label="配件编号" prop="partNumber"></el-table-column>
            <el-table-column label="配件名称" prop="partName"></el-table-column>
            <el-table-column label="品牌">
              <template #default="scope">
                <span>{{ getBrandLabel(scope.row.brand) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="所属车型">
              <template #default="scope">
                {{ scope.row.mcSeriesModel ? scope.row.mcSeriesModel.seriesModel : "" }}
              </template>
            </el-table-column>
            <el-table-column label="单价" prop="purchasePriceCny" width="100px"></el-table-column>
            <el-table-column label="订购数量">
              <template #default="scope">
                <el-input-number v-model="scope.row.quantity" min="1" max="10000" @change="updateAmount"></el-input-number>
              </template>
            </el-table-column>
            <el-table-column label="订购金额" prop="amount" width="100px"></el-table-column>
            <el-table-column label="操作" width="100px">
              <template #default="scope">
                <el-button icon="Close" @click="deletePart(scope.row)" type="primary">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>

      </el-form-item>
      <el-form-item label="运费方式：" prop="logisticsId">
        <el-radio-group v-model="poRef.logisticsId">
          <el-radio :label="0">常规发运（推荐）</el-radio>
          <el-radio :label="2">顺丰加急（到付，费用高）</el-radio>
        </el-radio-group>
      </el-form-item>
      <div style="display: flex;justify-content: space-between">
        <el-form-item label="配件金额：" prop="partAmount">{{ parseThousandthWithAccTypeId(poRef.partAmount, poRef.accTypeId) }}</el-form-item>
        <el-form-item label="运费金额：" prop="logisticsAmount">
          {{ parseThousandthWithAccTypeId(poRef.logisticsAmount, poRef.accTypeId) }}
          <span v-if="poRef.logisticsAmount > 0" style="color: red;">&nbsp;&nbsp;&nbsp;&nbsp; 差&nbsp;{{ parseThousandthWithAccTypeId(poRef.freeShippingLacksAmount, poRef.accTypeId) }}&nbsp;免运费</span>
        </el-form-item>
        <el-form-item label="订单金额：" prop="orderAmount">{{ parseThousandthWithAccTypeId(poRef.orderAmount, poRef.accTypeId) }}</el-form-item>
      </div>
      <el-form-item label="扣款账户：" prop="accTypeId">
        <el-radio-group v-model="poRef.accTypeId" style="display: flex;flex-direction: column;">
          <div v-for="acc in accs">
            <el-radio :label="acc.accTypeId">
              <span style="display:inline-block;width: 150px">{{ acc.accTypeName }}</span>
              <span style="display:inline-block;width: 150px">余额：{{ parseThousandthWithAccTypeId(acc.accountBalance, acc.accTypeId) }}</span>
              <span style="display:inline-block;width: 150px">授信：{{ parseThousandthWithAccTypeId(acc.creditLimit, acc.accTypeId) }}</span>
            </el-radio>
          </div>
        </el-radio-group>
      </el-form-item>
    </el-form>
  </div>
  <div class="dialog-footer">
    <el-button icon="Check" @click="submit(ruleFormRef)" type="primary" v-if="has(p.poCreate)">立即下单</el-button>
    <el-button icon="Close" @click="cancel(ruleFormRef)" type="primary">返回</el-button>
  </div>

  <OrderQueryPart ref="orderQueryPartRef" @confirmAdd="addParts"></OrderQueryPart>

</template>

<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.elForm .form {
}

.elForm .form .remarks {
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
