<script>
import {ref, reactive} from 'vue'
import {addOrUpdate} from '@/api/advisor'

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref('添加顾问')
    const EditorsRef = ref(null)

    const ruleFormRef = ref(null)
    const ruleForm = ref({
      name: null,
      phone: null,
      employed: 1,
    })

    const rules = reactive({
      name: [{required: true, message: '名称不能为空', trigger: 'blur'},],
      phone: [{required: true, message: '电话不能为空', trigger: 'blur'},{min: 11, max: 11, message: '17个字符', trigger: 'blur'}],
    })

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await addOrUpdate(ruleForm.value)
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
      ruleForm.value.id = undefined
      title.value = '添加顾问'
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const getDetail = async (obj) => {
      emit('update:showDialog', true)
      title.value = '修改顾问'
      ruleForm.value = {...obj}
    }

    return {
      handleClose,
      title,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      getDetail,
      EditorsRef
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="450px" :before-close="handleClose" :fullscreen="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" label-position="left">
        <el-form-item label="名称" prop="name">
          <el-input v-model="ruleForm.name"/>
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input v-model="ruleForm.phone"/>
        </el-form-item>

        <el-form-item label="状态" prop="type">
          <el-radio-group v-model="ruleForm.employed">
            <el-radio :label="0">离职</el-radio>
            <el-radio :label="1">在职</el-radio>
          </el-radio-group>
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