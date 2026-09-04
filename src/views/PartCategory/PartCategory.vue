<script>
import {nextTick, reactive, ref} from 'vue'
import {listMcSeriesModels} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartCategory} from "@/api/part";
import {getImageList, previewFile2, removeFile2, setImageList, uploadFile2} from "@/api/file";
import {BRAND_OPTIONS} from "@/utils/brand.js";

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
        {required: false, message: '请选择主图', trigger: 'change'}
      ],
      sortOrder: [
        {required: true, message: '请填写排序', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const mcSeriesModels = ref([])
    const mcSeriesModelMap = {}
    const loadMcSeriesModels = async (brand) => {
      mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false, brand: brand || undefined})).data
      for (const o of mcSeriesModels.value) {
        mcSeriesModelMap[o.id] = o
      }
    }
    setTimeout(async () => {
      await loadMcSeriesModels(ruleForm.value?.brand || undefined)
    }, 100)

    const mcSeriesModelTypes = ref([])

    async function changeMcSeriesModelId(mcSeriesModelId) {
      mcSeriesModelTypes.value = mcSeriesModelId ? (mcSeriesModelMap[mcSeriesModelId]?.subList || []) : []
      // 切换车型时默认选中该车型下所有车款
      ruleForm.value.mcSeriesModelTypeIds = mcSeriesModelTypes.value.map(t => t.id)
    }
    const changeBrand = async (brand) => {
      ruleForm.value.mcSeriesModelId = undefined
      ruleForm.value.mcSeriesModelTypeIds = []
      mcSeriesModelTypes.value = []
      await loadMcSeriesModels(brand || undefined)
    }



    const mainImageList = ref([])
    const mainImageRef = ref({});
    const mainImageUpload = async (params) => {
      await uploadFile2(params, "PartCategoryMainImage", mainImageList)
    }
    const mainImageRemove = async (file) => {
      removeFile2(file, mainImageList)
    }

    const diagramImageList = ref([])
    const diagramImageRef = ref({});
    const diagramImageUpload = async (params) => {
      await uploadFile2(params, "PartCategoryDiagramImage", diagramImageList)
    }
    const diagramImageRemove = (file) => {
      removeFile2(file, diagramImageList)
    }

    const initData = (data) => {
      nextTick(() => {
        resetForm(ruleFormRef.value)
        ruleForm.value = data
        if (ruleForm.value.brand === undefined || ruleForm.value.brand === null) {
          ruleForm.value.brand = BRAND_OPTIONS[0].value
        }
        setImageList(mainImageList, data.mainImageList)
        setImageList(diagramImageList, data.diagramImageList)
        mcSeriesModelTypes.value = data.mcSeriesModel?data.mcSeriesModel.subList:[]
      })
    }

    const submitForm = async (formEl) => {
      if (!formEl) return

      ruleForm.value.mainImageList = getImageList(mainImageList)
      ruleForm.value.diagramImageList = getImageList(diagramImageList)

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePartCategory({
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
      BRAND_OPTIONS,
      mainImageList,
      mainImageRef,
      mainImageUpload,
      mainImageRemove,

      diagramImageList,
      diagramImageRef,
      diagramImageUpload,
      diagramImageRemove,

      previewFile2,
      mcSeriesModels,
      changeMcSeriesModelId,
      changeBrand,
      mcSeriesModelTypes,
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
  <el-dialog :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)"
             :title="ruleForm.id ? '编辑配件分类':'创建配件分类'"
             width="700px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>

        <el-form-item label="分类名称" prop="categoryName">
          <el-input v-model="ruleForm.categoryName" placeholder=""/>
        </el-form-item>
        <el-form-item label="品牌" prop="brand">
          <el-select v-model="ruleForm.brand" placeholder="品牌" clearable
                     @change="changeBrand(ruleForm.brand)">
            <el-option v-for="item in BRAND_OPTIONS" :key="item.value" :label="item.label" :value="item.value"/>
          </el-select>
        </el-form-item>
        <el-form-item label="所属车型" prop="mcSeriesModelId">
          <el-select v-model="ruleForm.mcSeriesModelId" placeholder="" clearable filterable
                     @change="changeMcSeriesModelId(ruleForm.mcSeriesModelId)"
          >
            <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="所属车款" prop="mcSeriesModelTypeId">
          <el-select v-model="ruleForm.mcSeriesModelTypeIds" placeholder="选择" clearable filterable multiple>
            <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="&nbsp;&nbsp;主图列表" prop="mainImageList">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="5"
              :auto-upload="false"
              list-type="picture"

              ref="mainImageRef"
              :http-request="mainImageUpload"
              :on-remove="mainImageRemove"
              :on-preview="previewFile2"
              :file-list="mainImageList"
          >
            <el-button slot="trigger">选取文件</el-button>
          </el-upload>
          <el-button style="margin-left: 10px" @click="mainImageRef.submit()">上传</el-button>
        </el-form-item>
        <el-form-item label="&nbsp;&nbsp;图解列表" prop="diagramImageList">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="5"
              :auto-upload="false"
              list-type="picture"

              ref="diagramImageRef"
              :http-request="diagramImageUpload"
              :on-remove="diagramImageRemove"
              :on-preview="previewFile2"
              :file-list="diagramImageList"
          >
            <el-button slot="trigger">选取文件</el-button>
          </el-upload>
          <el-button style="margin-left: 10px" @click="diagramImageRef.submit()">上传</el-button>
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
            <span class="dialog-footer" v-if="has(p.updatePartCategory)">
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
