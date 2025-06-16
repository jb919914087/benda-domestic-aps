<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updateWarrantyDate} from "@/api/co";

export default {
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)

    const ruleFormRef = ref(null)
    const ruleForm = ref({})
    const rules = reactive({
      warrantyStartDate: [
        {required: true, message: '请选择开始时间', trigger: 'change'}
      ],
      warrantyEndDate: [
        {required: true, message: '请选择结束时间', trigger: 'change'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants


    const submitForm = async (formEl) => {
      if (!formEl) return

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updateWarrantyDate(
              {
                coId: ruleForm.value.id,
                // warrantyStartDate: (ruleForm.value.warrantyStartDate + "").replaceAll("T", " "),
                // warrantyEndDate: (ruleForm.value.warrantyEndDate + "").replaceAll("T", " "),
                warrantyStartDate: ruleForm.value.warrantyStartDate ,
                warrantyEndDate: ruleForm.value.warrantyEndDate ,
              }
          )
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
      ruleForm.value = {}
      resetForm(ruleFormRef.value)
    }

    const initData = (data) => {
      data = JSON.parse(JSON.stringify(data))
      showDialog.value = true
      ruleForm.value = data;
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
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="三包时间" width="400px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <el-form-item label="开始时间：">
          <el-date-picker v-model="ruleForm.warrantyStartDate" type="date" value-format="YYYY-MM-DD"/>
        </el-form-item>
        <el-form-item label="结束时间：">
          <el-date-picker v-model="ruleForm.warrantyEndDate" type="date" value-format="YYYY-MM-DD"/>
        </el-form-item>
      </el-form>
    </div>

    <div class="dialog-footer" style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="submitForm(ruleFormRef)" v-if="has(p.getCoDto)">提交</el-button>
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