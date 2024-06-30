<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {delivery, getPoDto, poPrintFaceOrder, updatePoShipment} from "@/api/po";
import {listLogistics} from "@/api/dict";
import {getPrintParam} from "@/api/kdn";

export default {
  computed: {
    fa() {
      return fa
    }
  },
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)

    const multipleTableRef = ref(null)
    const tableData = ref([])
    const poIdRef = ref(null)
    const multipleSelection = ref([])
    const remarks = ref(null)
    const printDto = ref({})
    const printFormRef = ref(null)
    const ruleFormRef = ref(null)
    const ruleForm = ref({autoGenLogisticsNumber: false, logisticsId: 1})
    const rules = reactive({
      logisticsId: [
        {required: true, message: '请选择物流公司', trigger: 'change'}
      ],
      logisticsNumber: [
        {required: true, message: '请填写物流单号', trigger: 'change'}
      ],
    })

    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const logistics = ref([])
    setTimeout(async () => {
      logistics.value = (await listLogistics()).data
    }, 100)

    const poDtoRef = ref({})
    const poRef = ref({})
    const sumShippedQuantityRef = ref(0)
    const confirmAdd = async (formEl, print) => {

      if (!formEl) return

      formEl.validate(async (valid) => {
        if (valid) {

          const poShipmentDto = {
            poShipment: {remarks: remarks.value},
            parts: multipleSelection.value
          }
          await delivery(poShipmentDto)

          const poDto = (await getPoDto({poId: poRef.value.id})).data

          for (let poShipment of poDto.poShipments) {
            if (poShipment.logisticsNumber) {//无需发货 已经存在 发货单
              continue;
            }

            poShipment.logisticsId = ruleForm.value.logisticsId
            poShipment.logisticsNumber = ruleForm.value.logisticsNumber
            const {message} = await updatePoShipment(poShipment)

            if (!print) {// 无需打印返回
              ElMessage.success(message)
              return
            }
            if (poShipment.logisticsId === 1) {// 中通直接打印
              const {message} = await poPrintFaceOrder({poShipmentId: poShipment.id})
              ElMessage.success(message)
              return
            }
            {// 调用快递鸟打印
              const {data} = await getPrintParam([{OrderCode: poShipment.logisticsNumber, PortName: "Microsoft Print to PDF"}])
              printDto.value = data
              setTimeout(() => {
                printFormRef.value.submit()
              }, 1000)
            }
          }
          // handleClose()
          // emit('refresh')
        }
      })


    }

    const selectionChange = (val) => {
      multipleSelection.value = val
      updateSumShippedQuantityRef()
    }

    // 关闭
    const handleClose = () => {
      showDialog.value = false
      tableData.value = []
      remarks.value = ""
    }

    const opeAutoGenLogisticsNumber = (data) => {
      ruleForm.value.autoGenLogisticsNumber = !ruleForm.value.autoGenLogisticsNumber
      if (ruleForm.value.autoGenLogisticsNumber) {
        ruleForm.value.logisticsNumber = "********"
      } else {
        ruleForm.value.logisticsNumber = ""
      }
    }
    const updateSumShippedQuantityRef = () => {
      console.log(multipleSelection.value)
      let sum = 0
      for (let d of multipleSelection.value) {
        if (Number.parseInt(d.shippedQuantity)) {
          sum += Number.parseInt(d.shippedQuantity)
        }
      }
      sumShippedQuantityRef.value = sum
    }


    const initData = async (poId) => {
      showDialog.value = true
      poIdRef.value = poId
      const poDto = (await getPoDto({poId})).data
      poDtoRef.value = poDto
      poRef.value = poDto.po
      for (const o of poDto.poParts) {
        o.lastShippedQuantity = o.shippedQuantity
        o.shippedQuantity = o.quantity - (o.lastShippedQuantity || 0)
        if (o.shippedQuantity > 0)
          tableData.value.push(o)
        multipleSelection.value.push(o)
      }
      multipleTableRef.value.clearSelection(); // 清除原有选中状态，避免数据更新后的残留选中问题
      multipleTableRef.value.toggleAllSelection(); // 触发全选
      updateSumShippedQuantityRef()
      ruleForm.value = {autoGenLogisticsNumber: false, logisticsId: 1}
    }

    return {
      has, p,
      showDialog,
      multipleTableRef,
      tableData,
      multipleSelection,
      remarks,
      printDto,
      printFormRef,
      ruleFormRef,
      ruleForm,
      rules,
      logistics,
      poRef,
      sumShippedQuantityRef,
      updateSumShippedQuantityRef,
      opeAutoGenLogisticsNumber,
      selectionChange,
      confirmAdd,
      initData,
      handleClose,
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" title="发货" width="1000px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form status-icon class="form" inline>
        <el-form-item label="采购单号：">{{ poRef.orderNumber }}</el-form-item>
        <el-form-item label="门店名称：">{{ poRef.storeName }}</el-form-item>
        <el-form-item label="配件样数：">{{ multipleSelection.length }}</el-form-item>
        <el-form-item label="发货数量：">{{ multipleSelection.length == 0 ? 0 : sumShippedQuantityRef }}</el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
        <el-table-column type="selection" width="55" align="center"/>

        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="所属车型" prop="motorName"></el-table-column>
        <el-table-column label="待发数量">
          <template #default="scope">{{ scope.row.quantity - (scope.row.lastShippedQuantity || 0) }}</template>
        </el-table-column>
        <el-table-column label="实际发货">
          <template #default="scope">
            <el-input v-model="scope.row.shippedQuantity" placeholder="请输入数量" @change="updateSumShippedQuantityRef"/>
          </template>
        </el-table-column>
        <el-table-column label="剩余">
          <template #default="scope">
            {{ (scope.row.quantity - (scope.row.lastShippedQuantity || 0) - (scope.row.shippedQuantity || 0)) || 0 }}
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon inline>
        <el-form-item label="物流公司：" prop="logisticsId">
          <el-select v-model="ruleForm.logisticsId" placeholder="请选择" clearable filterable @change="ruleForm.logisticsNumber = null">
            <el-option v-for="item in logistics" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号：" prop="logisticsNumber">
          <el-input v-model="ruleForm.logisticsNumber" placeholder="请输入"/>
        </el-form-item>
        <el-form-item label="" prop="">
          <el-checkbox v-if="ruleForm.logisticsId === 1" @click="opeAutoGenLogisticsNumber">自动生成</el-checkbox>
        </el-form-item>
        <el-form-item label="&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;备注：" prop="remarks" v-if="false">
          <el-input v-model="ruleForm.remarks" placeholder="请输入"/>
        </el-form-item>
      </el-form>
    </div>

    <div class="elForm" v-if="false">
      <el-form status-icon class="form">
        <el-form-item label="备注：">
          <el-input v-model="remarks" placeholder="请输入"/>
        </el-form-item>
      </el-form>
    </div>


    <div class="dialog-footer" style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="confirmAdd(ruleFormRef)" v-if="has(p.poDelivery)">发货</el-button>
      <el-button type="primary" icon="Select" @click="confirmAdd(ruleFormRef,true)" v-if="has(p.poDelivery) && has(p.poPrintFaceOrder) ">发货并打印面单</el-button>
    </div>

    <form ref="printFormRef" action="https://www.kdniao.com/External/PrintOrder.aspx" method="post" target="_blank">
      RequestData <input type="text" name="RequestData" :value="printDto.RequestData"/><br>
      EBusinessID <input type="text" name="EBusinessID" :value="printDto.EBusinessID"/><br>
      DataSign <input type="text" name="DataSign" :value="printDto.DataSign"/><br>
      IsPreview <input type="text" name="IsPreview" :value="printDto.IsPreview"/><br>
      <button type="submit">submit</button>
    </form>

  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}

</style>
