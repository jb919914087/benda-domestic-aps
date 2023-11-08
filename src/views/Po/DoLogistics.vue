<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {delivery, updatePoShipment} from "@/api/po";
import {getImageList, needSubmitFile} from "@/api/file";
import {updatePart} from "@/api/part";

export default {
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)

    const ruleFormRef = ref(null)
    const ruleForm = ref({})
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

    const submitForm = async (formEl) => {
      if (!formEl) return

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePoShipment({...ruleForm.value})
          ElMessage.success(message)
          handleClose()
          emit('refresh')
        }
      })

    }
    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
    }
    // 关闭
    const handleClose = () => {
      showDialog.value = false
      ruleForm.value.id = {}
      resetForm(ruleFormRef.value)
    }

    const initData = (data) => {
      showDialog.value = true
      for (const o of data) {
        o.lastShippedQuantity = o.shippedQuantity
        o.shippedQuantity = 0
        tableData.value.push(o)
      }
    }

    return {
      has, p,
      showDialog,
      ruleFormRef,
      ruleForm,
      rules,
      submitForm,
      initData,
      handleClose,
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" title="物流" width="600px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <el-form-item label="物流公司" prop="logisticsId">
          <el-select v-model="ruleForm.logisticsId" placeholder="请选择" clearable filterable>
            <el-option v-for="item in partCategorys" :key="item.id" :label="item.categoryName" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号：" prop="logisticsNumber">
          <el-input v-model="ruleForm.logisticsNumber" placeholder="请输入"/>
        </el-form-item>
        <el-form-item label="备注：" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="请输入"/>
        </el-form-item>
      </el-form>
    </div>

    <div class="dialog-footer" style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="confirmAdd">submitForm</el-button>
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
