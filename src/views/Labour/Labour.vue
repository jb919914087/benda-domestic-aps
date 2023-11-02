<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updateLabour} from "@/api/labour.js";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const ruleForm = ref({})
    const rules = reactive({
      name: [
        {required: true, message: '请填写配件工时名称', trigger: 'change'}
      ],
      price: [
        {required: true, message: '请填写配件工时单价名称', trigger: 'change'}
      ]
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const initData = (data) => {
      nextTick(() => {
        resetForm(ruleFormRef.value)
        ruleForm.value = data

      })
    }

    const submitForm = async (formEl) => {
      if (!formEl) return

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updateLabour({
            ...ruleForm.value
          })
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
      ruleForm.value.id = {}
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    return {
      has, p,

      initData,
      handleClose,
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
  <el-dialog v-model="showDialog"
             :title="ruleForm.id ? '编辑工时':'创建工时'"
             width="700px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>

        <el-form-item label="工时名称" prop="name">
          <el-input v-model="ruleForm.name" placeholder="" style="width: 100%;"/>
        </el-form-item>
        <el-form-item label="标准工时单价" prop="name">
          <el-input v-model="ruleForm.price" placeholder="" style="width: 100%;"/>
        </el-form-item>
        <el-form-item label="&nbsp;备注" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="" style="width: 100%;"/>
        </el-form-item>

      </el-form>
    </div>
    <template #footer>
            <span class="dialog-footer">
                <el-button icon="RefreshRight" @click="resetForm(ruleFormRef)">重置</el-button>
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}
</style>
