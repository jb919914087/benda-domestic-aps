<script>
import {ref, reactive, nextTick} from 'vue'
import {addOrUpdate} from '@/api/protocol'
import Editors from '@/components/Editors/index.vue'
import {getAllModelOptions} from "@/api/manage";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref('添加协议')
    const EditorsRef = ref(null)

    const allModelOptionsRef = ref(null)
    const ruleFormRef = ref(null)
    const ruleForm = ref({})

    const rules = reactive({
      startTime: [
        {required: true, message: '请选择预售开始时间', trigger: 'change'},
      ]
    })

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          if (ruleForm.type === 6 && !ruleForm.mcSeriesModelOptionId) {
            ElMessage.fail("请选择对应的选装包")
            return
          }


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
      EditorsRef.value.valueHtml = ""
    }

    // 关闭
    const handleClose = () => {
      EditorsRef.value.valueHtml = ""
      ruleForm.value.id = undefined
      title.value = '添加协议'
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const getDetail = async (obj) => {
      emit('update:showDialog', true)
      title.value = '修改协议'
      ruleForm.value = {...obj}
      nextTick(() => {
        EditorsRef.value.valueHtml = obj.content
      })
    }


    {//获取所有的车款选装包
      nextTick(async () => {
        const {data} = await getAllModelOptions()
        allModelOptionsRef.value = data
      })

    }
    return {
      handleClose,
      title,
      ruleFormRef,
      ruleForm,
      allModelOptionsRef,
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
  <el-dialog v-model="showDialog" :title="title" width="1600px" :before-close="handleClose" :fullscreen="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" label-position="left">
        <el-form-item label="协议类型" prop="type">
          <el-radio-group v-model="ruleForm.type">
<!--            <el-radio :label="0">用户隐私协议</el-radio>-->
            <el-radio :label="1">锁单协议</el-radio>
            <el-radio :label="2">预售协议</el-radio>
<!--            <el-radio :label="3">定速巡航系统使用说明</el-radio>-->
<!--            <el-radio :label="4">自适应电子可调悬挂系统使用说明</el-radio>-->
<!--            <el-radio :label="5">帮助中心</el-radio>-->
            <el-radio :label="6">选装包协议</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="选装包" prop="mcSeriesModelOptionId" v-if="ruleForm.type === 6">
          <el-select v-model="ruleForm.mcSeriesModelOptionId" prop="mcSeriesModelOptionId" placeholder="请选择" clearable filterable class="custom-input">
            <el-option v-for="option in allModelOptionsRef" :value="option.id" :label="option.seriesModel +'-' + option.name +':' +option.value "/>
          </el-select>
        </el-form-item>
        <el-form-item label="协议名称" prop="name">
          <el-input v-model="ruleForm.name"/>
        </el-form-item>
        <el-form-item label="协议内容" prop="content">
          <Editors ref="EditorsRef" v-model="ruleForm.content"/>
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
