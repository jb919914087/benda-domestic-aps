<script>
import {nextTick, reactive, ref} from 'vue'
import {compare, getAllModel} from '@/api/manage'
import {Constants} from '@/api/Constants'
import Editors from '@/components/Editors/index.vue'

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref('版本差异')
    const compareContentEditorsRef = ref({compareContent: ''})
    const ruleFormRef = ref()
    const ruleForm = ref({compareContent: ""})

    const rules = reactive({
      compareContent: [
        {required: true, message: '内容不能为空', trigger: 'change'},
      ],
    })

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          console.log("submitForm", ruleForm.value)
          const {message} = await compare(ruleForm.value)
          ElMessage.success(message)
          handleClose()
          emit('refresh')
        }
      })
    }

    const init = () => {
      ruleForm.value = {
        compareContent: ''
      }
      compareContentEditorsRef.value.valueHtml = ''
    }

    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
      init()
    }

    // 关闭
    const handleClose = () => {
      init()
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const getDetail = async (data) => {
      console.log("getDetail", data)
      emit('update:showDialog', true)
      data.compareContent = data.compareContent || ""
      ruleForm.value = data
      nextTick(async () => {
        compareContentEditorsRef.value.valueHtml = data.compareContent
      })
    }


    init()

    return {
      handleClose,
      title,
      compareContentEditorsRef,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      getDetail,
      Constants
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="900px" :before-close="handleClose" :fullscreen="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" label-position="left">
        <el-form-item label="" labelWidth="0px" prop="compareContent">
          <Editors ref="compareContentEditorsRef" v-model="ruleForm.compareContent"/>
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

.lockType {
  padding-top: 5px;
  width: 100%;
  display: flex;
  flex-direction: row;
}

.el-form-item--default {
  margin-bottom: 5px;
}
</style>
