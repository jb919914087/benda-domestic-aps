<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updateCoRepaymentPlan, updateWarrantyDate} from "@/api/co";
import {queryCoShipment} from "@/api/kd100";
import {getImageList} from "@/api/file";
import {updatePart} from "@/api/part";

export default {
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)
    const has = (c) => hasPermission(c)
    const p = PermissionConstants
    const ruleFormRef = ref(null)
    const ruleForm = ref({})
    const rules = reactive({
      categoryId: [
        {repaymentPlan: true, message: '请选择计划', trigger: 'change'}
      ],
    })
    const repaymentPlans = ref([])
    const handleClose = () => {
      showDialog.value = false
      ruleForm.value = {}
    }
    const submitForm = async (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updateCoRepaymentPlan({
            coId: ruleForm.value.co.id,
            storeId: ruleForm.value.vin ? ruleForm.value.vin.sellingStoreId : null,
            repaymentPlan: ruleForm.value.repaymentPlan
          })
          ElMessage.success(message)
          handleClose()
          emit('refresh')
        }
      })
    }

    const initData = (data) => {
      showDialog.value = true
      ruleForm.value = JSON.parse(JSON.stringify(data))

      repaymentPlans.value = [
        //{id: 0, name: "继续联系门店交付车辆"},
        // {id: 1, name: "门店承担工时费"},
        // {id: 2, name: "经销商承担工时费"},
        // {id: 3, name: "平台承担工时费"},
      ]

      if (ruleForm.value.vin && ruleForm.value.vin.sellingStoreId) {
        repaymentPlans.value.push({id: 1, name: "门店承担工时费"})
      } else if (ruleForm.value.vin && ruleForm.value.vin.sellingDistributorId) {
        repaymentPlans.value.push({id: 0, name: "继续联系门店交付车辆"},)
        repaymentPlans.value.push({id: 2, name: "经销商承担工时费"})
        repaymentPlans.value.push({id: 3, name: "平台承担工时费"})
      } else {
        repaymentPlans.value.push({id: 0, name: "继续联系门店交付车辆"},)
        repaymentPlans.value.push({id: 3, name: "平台承担工时费"})
      }

    }

    return {
      has, p,
      showDialog,
      ruleFormRef,
      ruleForm,
      rules,
      repaymentPlans,
      initData,
      handleClose,
      submitForm,
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="待补充门店" width="400px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
    <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
      <el-form-item label="售出经销商" prop="">
        <div>{{ ruleForm.vin ? ruleForm.vin.sellingDistributorName || "未找到" : "未找到" }}</div>
      </el-form-item>
      <el-form-item label="售出门店" prop="">
        <div>{{ ruleForm.vin ? ruleForm.vin.sellingStoreName || "未找到" : "未找到" }}</div>
      </el-form-item>
      <el-form-item label="处理方案" prop="repaymentPlan">
        <el-select v-model="ruleForm.repaymentPlan" placeholder="请选择" filterable>
          <el-option v-for="item in repaymentPlans" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="一网门店" prop="" v-if="ruleForm.repaymentPlan === 2 ">
        <el-select v-model=" ruleForm.vin.sellingStoreId" placeholder="选择" clearable filterable>
          <el-option v-for="item in ruleForm.stores" :key="item.id" :label="item.id +' '+ item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
            <span class="dialog-footer" v-if="has(p.updateRepaymentPlan)">
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
            </span>
    </template>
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