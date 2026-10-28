<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {delivery, getPoDto, getPoShipmentDetails, poPrintFaceOrder, updatePoShipment} from "@/api/po";
import {listLogistics} from "@/api/dict";
import {getPrintParam} from "@/api/kdn";

export default {
  computed: {
    test() {
      return 123
    }
  },
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)
    const onlyPrint = ref(false)
    const multipleTableRef = ref(null)
    const tableData = ref([])
    const poIdRef = ref(null)
    const poShipmentRef = ref(null)
    const multipleSelection = ref([])
    const remarks = ref(null)
    const printDto = ref({})
    const printFormRef = ref(null)
    const editRef = ref(true)
    const ruleFormRef = ref(null)
    const ruleForm = ref({autoGenLogisticsNumber: false, logisticsId: 1, quantity: 1})
    const rules = reactive({
      logisticsId: [
        {required: true, message: '请选择物流公司', trigger: 'change'}
      ],
      logisticsNumber: [
        {required: true, message: '请填写物流单号', trigger: 'change'}
      ],
      printName: [
        {required: true, message: '请输入打印机名称', trigger: 'change'}
      ],
    })

    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const logistics = ref([])
    setTimeout(async () => {
      logistics.value = (await listLogistics()).data
    }, 100)

    const printNameOptions = ref(['KM-118D', 'KM118DW'])

    const poDtoRef = ref({})
    const poRef = ref({})
    const sumShippedQuantityRef = ref(0)
    const confirmAdd = async (formEl, print) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (!valid) return

        //保存打印机名称
        if (ruleForm.value.printName)
          localStorage.setItem("PrintName", ruleForm.value.printName);

        let poShipment = poShipmentRef.value

        //新增发货
        if (editRef.value) {
          poShipment = (await delivery({poShipment: {remarks: remarks.value}, parts: multipleSelection.value})).data
          //无需新增发货 已经存在 发货单
          if (poShipment.logisticsNumber) {
            handleClose()
            return;
          }
          poShipmentRef.value = poShipment
        }

        //获取面单号
        poShipment.logisticsId = ruleForm.value.logisticsId
        poShipment.logisticsNumber = ruleForm.value.logisticsNumber
        poShipment.quantity = ruleForm.value.quantity
        const {message} = await updatePoShipment(poShipment)

        // 无需打印返回
        if (!print) {
          ElMessage.success(message)
          handleClose()
          return
        }

        await confirmPrint()

      })
    }

    const confirmPrint = async () => {
      //保存打印机名称
      if (ruleForm.value.printName)
        localStorage.setItem("PrintName", ruleForm.value.printName);
      let poShipment = poShipmentRef.value

      // 中通面单云直接打印
      if (poShipment.logisticsId === 1) {
        const {message} = await poPrintFaceOrder({poShipmentId: poShipment.id})
        ElMessage.success(message)
        handleClose()
        return
      }

      // 调用快递鸟打印
      {
        const {data} = await getPrintParam([{OrderCode: poShipment.logisticsOrderCode, PortName: ruleForm.value.printName}])
        printDto.value = data
        //printDto.value.IsPreview = 1

        setTimeout(() => {
          printFormRef.value.submit()
          setTimeout(handleClose, 3000)
        }, 1000)
      }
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
      emit('refresh')
    }

    const opeChangelogistics = (id) => {
      let l = logistics.value.filter(l => l.id === id)[0];
      ruleForm.value.logisticsPrintFace = l.printFace
      ruleForm.value.logisticsNumber = null
    }

    const opeAutoGenLogisticsNumber = (data) => {
      if (ruleForm.value.autoGenLogisticsNumber) {
        ruleForm.value.logisticsNumber = ""
      } else {
        ruleForm.value.logisticsNumber = "********"
      }
    }
    const updateSumShippedQuantityRef = () => {
      let sum = 0
      if (editRef.value) {
        for (let d of multipleSelection.value) {
          if (Number.parseInt(d.shippedQuantity)) {
            sum += Number.parseInt(d.shippedQuantity)
          }
        }
      } else {
        for (let d of tableData.value) {
          if (Number.parseInt(d.shippedQuantity)) {
            sum += Number.parseInt(d.shippedQuantity)
          }
        }
      }
      sumShippedQuantityRef.value = sum
    }


    const initData = async (poId) => {
      showDialog.value = true
      editRef.value = true
      poIdRef.value = poId
      const poDto = (await getPoDto({poId})).data
      poDtoRef.value = poDto
      poRef.value = poDto.po
      for (const o of poDto.poParts) {
        o.lastShippedQuantity = o.shippedQuantity
        o.shippedQuantity = o.quantity - (o.lastShippedQuantity || 0)
        if (o.shippedQuantity > 0) {
          tableData.value.push(o)
          multipleSelection.value.push(o)
        }
      }

      multipleTableRef.value.clearSelection(); // 清除原有选中状态，避免数据更新后的残留选中问题
      multipleTableRef.value.toggleAllSelection(); // 触发全选

      updateSumShippedQuantityRef()

      ruleForm.value = {autoGenLogisticsNumber: false, logisticsId: 1, quantity: 1}
      opeChangelogistics(1)

      let printName = localStorage.getItem("PrintName");
      if (printName) {
        ruleForm.value.printName = printName
        if (!printNameOptions.value.includes(printName)) printNameOptions.value.push(printName)
      }

    }
    const initData2 = async (poShipment, print) => {
      showDialog.value = true
      onlyPrint.value = print
      editRef.value = false
      poIdRef.value = poShipment.poId
      poShipmentRef.value = poShipment

      const details = (await getPoShipmentDetails({poShipmentId: poShipment.id})).data

      const poDto = (await getPoDto({poId: poShipment.poId})).data
      poDtoRef.value = poDto
      poRef.value = poDto.po
      for (const o of poDto.poParts) {
        for (const d of details) {
          if (o.id === d.poPartId) {
            o.shippedQuantity = d.shippedQuantity
            tableData.value.push(o)
            break;
          }
        }
      }

      updateSumShippedQuantityRef()

      ruleForm.value = {autoGenLogisticsNumber: false, logisticsId: poShipment.logisticsId, quantity: 1}
      opeChangelogistics(1)
      ruleForm.value.logisticsNumber = poShipment.logisticsNumber

      let printName = localStorage.getItem("PrintName");
      if (printName) {
        ruleForm.value.printName = printName
        if (!printNameOptions.value.includes(printName)) printNameOptions.value.push(printName)
      }

    }

    return {
      has, p,
      showDialog,
      onlyPrint,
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
      printNameOptions,
      poRef,
      sumShippedQuantityRef,
      editRef,
      updateSumShippedQuantityRef,
      opeChangelogistics,
      opeAutoGenLogisticsNumber,
      selectionChange,
      confirmAdd,
      confirmPrint,
      initData,
      initData2,
      handleClose,
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="发货" width="1000px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form status-icon class="form" inline>
        <el-form-item label="采购单号：">{{ poRef.orderNumber }}</el-form-item>
        <el-form-item label="门店名称：">{{ poRef.storeName }}</el-form-item>
        <el-form-item label="配件样数：">{{ editRef ? multipleSelection.length : tableData.length }}</el-form-item>
        <el-form-item label="发货数量：">{{ (editRef && multipleSelection.length === 0) ? 0 : sumShippedQuantityRef }}</el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
        <el-table-column type="selection" width="55" align="center" v-if="editRef"/>

        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="所属车型" prop="motorName"></el-table-column>
        <el-table-column label="实际发货" prop="shippedQuantity" v-if="!editRef"></el-table-column>

        <el-table-column label="待发数量" v-if="editRef">
          <template #default="scope">{{ scope.row.quantity - (scope.row.lastShippedQuantity || 0) }}</template>
        </el-table-column>
        <el-table-column label="实际发货" v-if="editRef">
          <template #default="scope">
            <el-input v-model="scope.row.shippedQuantity" placeholder="请输入数量" @change="updateSumShippedQuantityRef"/>
          </template>
        </el-table-column>
        <el-table-column label="剩余" v-if="editRef">
          <template #default="scope">
            {{ (scope.row.quantity - (scope.row.lastShippedQuantity || 0) - (scope.row.shippedQuantity || 0)) || 0 }}
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon inline>
        <el-form-item label="物流公司：" prop="logisticsId">
          <el-select v-model="ruleForm.logisticsId" placeholder="请选择" clearable filterable @change="opeChangelogistics" :disabled="onlyPrint">
            <el-option v-for="item in logistics" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号：" prop="logisticsNumber">
          <el-input v-model="ruleForm.logisticsNumber" placeholder="请输入" :disabled="onlyPrint"/>
        </el-form-item>
        <el-form-item label="" prop="">
          <el-checkbox v-if="ruleForm.logisticsPrintFace" :true-label="true" :false-label="false" v-model="ruleForm.autoGenLogisticsNumber" @click="opeAutoGenLogisticsNumber" :disabled="onlyPrint">自动生成</el-checkbox>
        </el-form-item>
        <el-form-item label="打印机名：" prop="printName">
          <el-select v-model="ruleForm.printName" placeholder="请选择或输入打印机名称" clearable filterable
                     allow-create default-first-option :disabled="onlyPrint">
            <el-option v-for="item in printNameOptions" :key="item" :label="item" :value="item"/>
          </el-select>
        </el-form-item>
        <el-form-item label="包裹数：" prop="quantity" v-if="ruleForm.logisticsId === 9">
          <el-input v-model="ruleForm.quantity" placeholder="请输入" datatype="number" :disabled="onlyPrint"/>
        </el-form-item>
        <el-form-item label="&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;备注：" prop="remarks" v-if="false">
          <el-input v-model="ruleForm.remarks" placeholder="请输入" :disabled="onlyPrint"/>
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

    <iframe id="hiddenIFrame" name="hiddenIFrame" style="display:none;"></iframe>
    <form ref="printFormRef" action="https://www.kdniao.com/External/PrintOrder.aspx" method="post" target="hiddenIFrame" v-show="false">
      RequestData <input type="text" name="RequestData" :value="printDto.RequestData"/><br>
      EBusinessID <input type="text" name="EBusinessID" :value="printDto.EBusinessID"/><br>
      DataSign <input type="text" name="DataSign" :value="printDto.DataSign"/><br>
      IsPreview <input type="text" name="IsPreview" :value="printDto.IsPreview"/><br>
      <button type="submit">submit</button>
    </form>

    <div class="dialog-footer" style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="confirmAdd(ruleFormRef)" v-if="has(p.poDelivery) && !onlyPrint">发货</el-button>
      <el-button type="primary" icon="Select" @click="confirmAdd(ruleFormRef,true)" v-if="has(p.poDelivery) && has(p.poPrintFaceOrder) && !onlyPrint">发货并打印面单</el-button>
      <el-button type="primary" icon="Select" @click="confirmPrint(ruleFormRef)" v-if="has(p.poDelivery) && has(p.poPrintFaceOrder) && onlyPrint">打印面单</el-button>
    </div>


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
