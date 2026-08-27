<script>
import {nextTick, reactive, ref, triggerRef} from 'vue'
import {listPartTypes} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {pageQueryPartCategory, updatePart} from "@/api/part";
import {getImageList, previewFile2, removeFile2, setImageList, uploadFile2} from "@/api/file";
import {Select} from "@element-plus/icons-vue";

export default {
  components: {Select},
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const ruleForm = ref({
      minPurchaseQuantity: 1,
      maxPurchaseQuantity: 2000,
      creditLimit: true,
      status: true,
      mcSeriesModelTypeIds: []
    })
    const rules = reactive({
      categoryId: [
        {required: true, message: '请选择分类', trigger: 'change'}
      ],
      partName: [
        {required: true, message: '请填写配件名称', trigger: 'change'}
      ],
      partNumber: [
        {required: true, message: '配件编号', trigger: 'change'}
      ],
      partTypeId: [
        {required: true, message: '请选择配件类型', trigger: 'change'}
      ],
      mainImageList: [
        {required: false, message: '请选择主图', trigger: 'change'}
      ],
      detailImageList: [
        {required: false, message: '请选择详情图片', trigger: 'change'}
      ],
      purchasePriceCny: [
        {required: true, message: '请填写采购单价', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      discountUnitPrice: [
        {required: true, message: '请填写折扣单价', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      minPurchaseQuantity: [
        {required: true, message: '请填写最小采购量', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      maxPurchaseQuantity: [
        {required: true, message: '请填写最大采购量', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      creditLimit: [
        {required: true, message: '请选择是否支持授信额度', trigger: 'change'}
      ],
      status: [
        {required: true, message: '请选择状态', trigger: 'change'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const partCategorys = ref([])
    const partCategoryMap = {}
    setTimeout(async () => {
      partCategorys.value = (await pageQueryPartCategory({curPage: 0, pageSize: 100000})).data.list
      for (const o of partCategorys.value) {
        partCategoryMap[o.id] = o
      }
    }, 100)

    const mcSeriesModelTypes = ref([])
    const changeCategoryId = (categoryId) => {
      mcSeriesModelTypes.value = partCategoryMap[categoryId].mcSeriesModel.subList
      // 切换分类时默认选中该分类对应车型下所有车款
      ruleForm.value.mcSeriesModelTypeIds = mcSeriesModelTypes.value.map(t => t.id)
      triggerRef(mcSeriesModelTypes)
    }
    const changeCategoryId2 = (categoryId) => {
      const timer = setInterval(() => {
        if (partCategoryMap[categoryId]) {
          mcSeriesModelTypes.value = partCategoryMap[categoryId].mcSeriesModel.subList
          triggerRef(mcSeriesModelTypes)
          clearInterval(timer)
        }
      }, 300)
    }


    const partTypes = ref([])
    setTimeout(async () => {
      partTypes.value = (await listPartTypes()).data
    }, 100)

    const mainImageList = ref([])
    const mainImageRef = ref({});
    const mainImageUpload = async (params) => {
      await uploadFile2(params, "PartMainImage", mainImageList)
    }
    const mainImageRemove = async (file) => {
      removeFile2(file, mainImageList)
    }

    const detailImageList = ref([])
    const detailImageRef = ref({});
    const detailImageUpload = async (params) => {
      await uploadFile2(params, "PartDetailImage", detailImageList)
    }
    const detailImageRemove = (file) => {
      removeFile2(file, detailImageList)
    }

    const initData = (data) => {
      nextTick(() => {
        resetForm(ruleFormRef.value)
        ruleForm.value = data
        setImageList(mainImageList, data.mainImageList)
        setImageList(detailImageList, data.detailImageList)
        if (data.categoryId) changeCategoryId2(data.categoryId)
      })
    }

    const submitForm = async (formEl) => {
      if (!formEl) return

      ruleForm.value.mainImageList = getImageList(mainImageList)
      ruleForm.value.detailImageList = getImageList(detailImageList)

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePart({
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
      mainImageList,
      mainImageRef,
      mainImageUpload,
      mainImageRemove,

      detailImageList,
      detailImageRef,
      detailImageUpload,
      detailImageRemove,

      previewFile2,
      mcSeriesModelTypes,
      partCategorys,
      changeCategoryId,
      partTypes,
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
             :title="ruleForm.id ? '编辑配件':'创建配件'"
             width="1000px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon label-width="120px">

        <div class="line">
          <el-form-item label="分类:" prop="categoryId">
            <el-select v-model="ruleForm.categoryId" placeholder="请选择" clearable filterable
                       @change="changeCategoryId(ruleForm.categoryId)"
                       :disabled="ruleForm.id>0">
              <el-option v-for="item in partCategorys" :key="item.id"
                         :label="item.categoryName+' - ' + ( item.mcSeriesModel?item.mcSeriesModel.seriesModel:item.mcSeriesModelId )"
                         :value="item.id"/>
            </el-select>
          </el-form-item>
          <el-form-item label="所属车款" prop="mcSeriesModelTypeId">
            <el-select v-model="ruleForm.mcSeriesModelTypeIds" placeholder="选择" clearable filterable multiple>
              <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
            </el-select>
          </el-form-item>
        </div>

        <div class="line">
          <el-form-item label="配件名称:" prop="partName">
            <el-input v-model="ruleForm.partName" placeholder="请输入" :disabled="ruleForm.id>0"/>
          </el-form-item>
          <div class="unit">&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="配件编号:" prop="partNumber">
            <el-input v-model="ruleForm.partNumber" placeholder="请输入" :disabled="ruleForm.id>0"/>
          </el-form-item>
        </div>

        <div class="line">
          <el-form-item label="配件类型:" prop="partTypeId">
            <el-select v-model="ruleForm.partTypeId" placeholder="请选择" clearable filterable>
              <el-option v-for="item in partTypes" :key="item.id" :label="item.name" :value="item.id"/>
            </el-select>
          </el-form-item>
          <div class="unit">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="图解序号:" prop="">
            <el-input v-model="ruleForm.diagramNum" placeholder="请输入"/>
          </el-form-item>
        </div>

        <el-form-item label="主图列表:" prop="mainImageList">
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
          <el-button slot="trigger" style="margin-left: 10px" @click="mainImageRef.submit()">上传</el-button>
        </el-form-item>

        <el-form-item label="详情图片:" prop="detailImageList">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="5"
              :auto-upload="false"
              list-type="picture"

              ref="detailImageRef"
              :http-request="detailImageUpload"
              :on-remove="detailImageRemove"
              :on-preview="previewFile2"
              :file-list="detailImageList"
          >
            <el-button slot="trigger">选取文件</el-button>
          </el-upload>
          <el-button slot="trigger" style="margin-left: 10px" @click="detailImageRef.submit()">上传</el-button>
        </el-form-item>

        <div class="line">
          <el-form-item label="&nbsp;&nbsp;保修期限:" prop="warrantyDurationMonths">
            <el-input v-model="ruleForm.warrantyDurationMonths" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;个月 &nbsp;&nbsp;</div>
          <el-form-item label="保修里程:" prop="warrantyMileageKm">
            <el-input v-model="ruleForm.warrantyMileageKm" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;km</div>
        </div>

        <div class="line">
          <el-form-item label="采购单价:" prop="purchasePriceCny">
            <el-input v-model="ruleForm.purchasePriceCny" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;元&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="&nbsp;&nbsp;&nbsp;零售价:" prop="retailPriceCny">
            <el-input v-model="ruleForm.retailPriceCny" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;元</div>
        </div>
        <div class="line">
          <el-form-item label="折扣单价:" prop="discountUnitPrice">
            <el-input v-model="ruleForm.discountUnitPrice" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;元&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
          <!--          <el-form-item label="&nbsp;&nbsp;&nbsp;零售价:" prop="retailPriceCny">
                      <el-input v-model="ruleForm.retailPriceCny" placeholder="请输入"/>
                    </el-form-item>
                    <div class="unit">&nbsp;元</div>-->
        </div>

        <div class="line">
          <el-form-item label="最小采购量:" prop="purchasePriceCny">
            <el-input v-model="ruleForm.minPurchaseQuantity" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;个&nbsp;&nbsp;</div>
          <el-form-item label="最大采购量:" prop="maxPurchaseQuantity">
            <el-input v-model="ruleForm.maxPurchaseQuantity" placeholder="请输入"/>
          </el-form-item>
          <div class="unit">&nbsp;个</div>
        </div>

        <div class="line">
          <el-form-item label="授信额度购买:" prop="creditLimit">
            <el-radio v-model="ruleForm.creditLimit" :label="true">支持</el-radio>
            <el-radio v-model="ruleForm.creditLimit" :label="false">不支持</el-radio>
          </el-form-item>
          <div class="unit">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="状态:" prop="status">
            <el-radio v-model="ruleForm.status" :label="true">启用</el-radio>
            <el-radio v-model="ruleForm.status" :label="false">停用</el-radio>
          </el-form-item>
        </div>

        <div class="line">
          <el-form-item label="默认单车用量:" prop="">
            <el-input v-model="ruleForm.defaultPerVehicleUsage" placeholder="请输入数量"/>
          </el-form-item>
          <div class="unit">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="默认原配件返厂:" prop="">
            <el-select v-model="ruleForm.defaultRequiresFactoryReturn" placeholder="请选择">
              <el-option label="需要" :value="true"/>
              <el-option label="不需要" :value="false"/>
            </el-select>
          </el-form-item>
        </div>

        <div class="line">
          <el-col :span="12">
            <el-form-item label="更换工时费：" prop="replaceLabour">
              <el-input v-model="ruleForm.replaceLabour" type="number" placeholder="请输入"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="维修工时费：" prop="repairLabour">
              <el-input v-model="ruleForm.repairLabour" type="number" placeholder="请输入"/>
            </el-form-item>
          </el-col>
        </div>

        <el-form-item label="&nbsp;&nbsp;&nbsp;备注:" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="请输入" style="width: 100%;"/>
        </el-form-item>

      </el-form>
    </div>
    <template #footer>
            <span class="dialog-footer" v-if="has(p.updatePart)">
                <el-button icon="RefreshRight" @click="resetForm(ruleFormRef)">重置</el-button>
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0 30px;
}

.line {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.line .unit {
  margin-bottom: 18px;
}

.el-select {
  width: 200px;
}

.el-input {
  width: 200px;
}
</style>
