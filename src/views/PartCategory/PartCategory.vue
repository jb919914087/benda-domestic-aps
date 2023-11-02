<script>
import {reactive, ref} from 'vue'
import {ElMessage} from "element-plus";
import {listMcSeriesModels} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartCategory} from "@/api/part";
import {previewFile2, removeFile2, uploadFile2} from "@/api/file";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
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
        {required: true, message: '请填写排序', trigger: 'change'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const mcSeriesModels = ref([])
    setTimeout(async () => {
      mcSeriesModels.value = (await listMcSeriesModels()).data
    }, 100)


    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePartCategory({
            ...ruleForm.value,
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
      ruleForm.value.id = undefined
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }
    const initData = (data) => {
      ruleForm.value = data
    }

    const mainImageList = ref([])
    const mainImageRef = ref({});
    const mainImageUpload = async (params) => {
      await uploadFile2(params, "PartCategoryMainImage", mainImageList)
    }
    const mainImageRemove = async (file) => {
      await removeFile2(file, mainImageList)
    }

    return {
      has, p,
      mainImageList,
      mainImageRef,
      mainImageUpload,
      mainImageRemove,
      previewFile2,
      mcSeriesModels,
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
             :title="ruleForm.id ? '编辑配件分类':'创建配件分类'"
             width="700px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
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
        <el-form-item label="主图列表" prop="mainImageList">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="2"
              :auto-upload="false"
              list-type="picture"

              ref="mainImageRef"
              :http-request="mainImageUpload"
              :on-remove="mainImageRemove"
              :on-preview="previewFile2"
              :file-list="mainImageList"
          >
            <el-button slot="trigger" size="small" type="primary">选取文件</el-button>
          </el-upload>
          <el-button style="margin-left: 10px;" size="small" type="success" @click="mainImageRef.submit">上传文件
          </el-button>
        </el-form-item>
        <el-form-item label="图解列表" prop="diagramImageList">
          <el-input v-model="ruleForm.diagramImageList" placeholder="" style="width: 100%;"/>
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input v-model="ruleForm.sortOrder" placeholder="" style="width: 100%;"/>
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
