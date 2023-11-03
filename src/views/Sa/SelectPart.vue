<script>
import {reactive, ref} from 'vue'
import {listAccType, updateAccTransactionType} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";

export default {
  props: [],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref("创建")
    const showDialog = ref(false)
    const ruleFormRef = ref(null)
    const ruleForm = ref({})
    const rules = reactive({
      transactionCategory: [
        {required: true, message: '请选择收支类型', trigger: 'change'}
      ], accTypeId: [
        {required: true, message: '请选择账户类型', trigger: 'change'}
      ], name: [
        {required: true, message: '请填写名称', trigger: 'change'}
      ],
    })
    const accTypes = ref([])
    setTimeout(async () => {
      accTypes.value = (await listAccType()).data
    }, 100)
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updateAccTransactionType(ruleForm.value)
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

    const initData = (type) => {
      showDialog.value = true
      ruleForm.value = type
    }

    return {
      has,p,
      showDialog,
      accTypes,
      initData,
      handleClose,
      title,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="ruleForm.id ?  '编辑' : '创建'" width="400px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <el-form-item label="类型id" v-if="ruleForm.id">
          {{ ruleForm.id }}
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="ruleForm.name" placeholder="" style="width: 100%;"/>
        </el-form-item>
        <el-form-item label="收支" prop="transactionCategory">
          <el-select v-model="ruleForm.transactionCategory" placeholder="" clearable filterable>
            <el-option label="收" value="1"/>
            <el-option label="支" value="-1"/>
          </el-select>
        </el-form-item>
        <el-form-item label="账户类型" prop="accTypeId">
          <el-select v-model="ruleForm.accTypeId" placeholder="" clearable filterable>
            <el-option v-for="item in accTypes" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="" style="width: 100%;"/>
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
            <span class="dialog-footer">
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)"  v-if="has(p.updateAccTransactionType)">提交</el-button>
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}
</style>
