<script setup>
import {nextTick, onMounted, reactive, ref} from 'vue'
import {listMcSeriesModels} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartCategory} from "@/api/part";


const ruleFormRef = ref(null)
const ruleForm = ref({})
const rules = reactive({
  categoryName: [
    {required: true, message: '请填写配件分类名称', trigger: 'change'}
  ],
  mcSeriesModelId: [
    {required: true, message: '请选择所属车款', trigger: 'change'}
  ],
  mainImageList: [
    {required: true, message: '请选择主图', trigger: 'change'}
  ],
  diagramImageList: [
    {required: true, message: '请选择图解图片', trigger: 'change'}
  ],
  sortOrder: [
    {required: true, message: '请填写排序', trigger: 'change'},
    {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
  ],
})

const has = (c) => hasPermission(c)
const p = PermissionConstants

const mcSeriesModels = ref([])
setTimeout(async () => {
  mcSeriesModels.value = (await listMcSeriesModels()).data
}, 100)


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
      const {message} = await updatePartCategory({
        ...ruleForm.value
      })
      ElMessage.success(message)
      handleClose()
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
}

onMounted(() => {
  initData()
})

</script>
<template>

  <div class="elForm">
    <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
      <el-form-item label="分类名称" prop="categoryName">
        <el-input v-model="ruleForm.categoryName" placeholder="" style="width: 100%;"/>
      </el-form-item>
      <el-form-item label="所属车款" prop="mcSeriesModelId">
        <el-select v-model="ruleForm.mcSeriesModelId" placeholder="" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item label="排序" prop="sortOrder">
        <el-input v-model="ruleForm.sortOrder" placeholder="" style="width: 100%;"/>
      </el-form-item>
      <el-form-item label="&nbsp;备注" prop="remarks">
        <el-input v-model="ruleForm.remarks" placeholder="" style="width: 100%;"/>
      </el-form-item>

    </el-form>
  </div>
  <div class="dialog-footer">
    <el-button icon="RefreshRight" @click="resetForm(ruleFormRef)">重置</el-button>
    <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
  </div>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}
</style>
