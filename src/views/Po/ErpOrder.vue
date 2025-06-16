<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {reactive, ref} from 'vue';
import {useRouter} from "vue-router";
import {getPoDto, submitErpOrder} from "@/api/po";
import {listAccType} from "@/api/acc";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants

const title = ref("制单")
const info = ref("")
const showDialog = ref(false)
const searchRef = ref({})
const searchForm = reactive({})
const multipleTableRef = ref({})
const tableData = ref([])
const multipleSelection = ref([])

let poIdList = ref([])
let poRef = ref({})

const emits = defineEmits(['refresh']);

const accTypes = ref([])
const accTypeMap = {}

const initData = async (param) => {
  showDialog.value = true
  info.value = ""
  if (param) {
    poIdList.value = param.poIdList || []
  }
  accTypes.value = (await listAccType()).data
  for (const o of accTypes.value) {
    accTypeMap[o.id] = o
  }
  reset()
}

// 暴露出去
defineExpose({
  initData
})

const updatePoPart = async (poPart, partId) => {
  console.log("updatePoPart", poPart, partId)
  poPart.relationParts.filter(item => item.id === partId).forEach(part => {
    poPart.partId = part.id
    poPart.partNumber = part.partNumber
    poPart.motorName = part.motorName
    poPart.partName = part.partName
    poPart.unitPrice = part.purchasePriceCny
    if (poPart.discountUnitPrice > 0) {
      poPart.discountUnitPrice = part.purchasePriceCny
    }
    poPart.amount = poPart.unitPrice * poPart.quantity
  })
}
const confirmErpOrder = async () => {
  if (await ElMessageBox.confirm('确定要提交吗？', '提示', {confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning',})) {
    await submitErpOrder({po: poRef.value, poParts: tableData.value})
    handleClose()
  }
}

const handleClose = () => {
  showDialog.value = false
  tableData.value = []
  emits('refresh');
}

const selectionChange = (val) => {
  multipleSelection.value = val
}
const handleRowClick = (row) => {
  // 从已选中数据中 判断当前点击的是否被选中
  const selected = multipleSelection.value.some(item => item.id === row.id)
  if (!selected) { // 不包含
    multipleSelection.value.push(row)
    multipleTableRef.value.toggleRowSelection(row, true);
  } else {
    multipleSelection.value = multipleSelection.value.filter((item) => item.id !== row.id)
    multipleTableRef.value.toggleRowSelection(row, false);
  }
}

const getList = async () => {
  const {data} = await getPoDto({poId: poIdList.value[0]})
  poRef.value = data.po || {}
  tableData.value = data.poParts || []
}

const search = () => {
  info.value = ""
  getList()
}
const reset = () => {
  if (searchRef.value.resetFields) searchRef.value.resetFields()
  search()
}

</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" :title="title+' '+info" width="1000px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form status-icon class="form" :inline="true">
        <el-form-item label="门店名称：">{{ poRef.storeName }}</el-form-item>
        <el-form-item label="ERP商户名称：">{{ poRef.erpName }}</el-form-item>
        <el-form-item label="扣款账户："> {{ accTypeMap[poRef.accTypeId ] ? accTypeMap[poRef.accTypeId ].name : "" }}</el-form-item>
        <el-form-item label="订单金额：">{{ poRef.orderAmount }}</el-form-item>
        <br>
        <el-form-item label="收获地址:" v-if="false"></el-form-item>
      </el-form>
    </div>

    <div class="tablebar" v-if="has(p.printPoPart) || has(p.printPart)">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
        <el-table-column label="配件编号" prop="partNumber" width="200px">
          <template #default="scope">
            <el-select v-model="scope.row.partId" placeholder="选择" filterable @change="(partId)=>{updatePoPart(scope.row , partId)}">
              <el-option v-for="item in scope.row.relationParts" :key="item.id" :label="  item.partNumber" :value="item.id"/>
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="单价" prop="unitPrice"></el-table-column>
        <el-table-column label="订购数量" prop="quantity"></el-table-column>
        <el-table-column label="折扣单价" prop="discountUnitPrice"></el-table-column>
        <el-table-column label="折扣金额">
          <template #default="scope">
            {{ scope.row.discountUnitPrice * scope.row.quantity }}
          </template>
        </el-table-column>
        <el-table-column label="订购金额" prop="amount">
          <template #default="scope">
            {{ scope.row.unitPrice * scope.row.quantity - scope.row.discountUnitPrice * scope.row.quantity }}
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="elForm" style="width: 400px;">
      <el-form status-icon class="form">
        <el-form-item label="备注：" class="remarks">
          <el-input type="textarea" v-model="poRef.remarks"></el-input>
        </el-form-item>
      </el-form>
    </div>

    <div class="paging" v-if="has(p.printPoPart) || has(p.printPart)">
      <el-button type="primary" icon="" @click="confirmErpOrder">确定&nbsp;&nbsp;{{ info }}</el-button>
    </div>

  </el-dialog>
</template>