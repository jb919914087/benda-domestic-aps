<script setup>
import {nextTick, onMounted, reactive, ref} from 'vue'
import {listMaterialTypes, listMcSeriesModels, listSaTypes} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";
import SaLabour from "./SaLabour.vue"
import SaPart from "./SaPart.vue"
import {getSaDto, updateSa} from "@/api/sa";
import {useRoute, useRouter} from "vue-router";


const router = useRouter()
const route = useRoute()

const ruleFormRef = ref(null)
const ruleForm = ref({includeAllPart: true, includeAllLabour: true})
const rules = reactive({
  activityName: [
    {required: true, message: '请填写活动名称', trigger: 'change'}
  ],
  saTypeId: [
    {required: true, message: '请选择服务类型', trigger: 'change'}
  ],
  mcSeriesModelId: [
    {required: true, message: '请选择所属车款', trigger: 'change'}
  ],
  startDate: [
    {required: true, message: '请选择有效期限开始', trigger: 'change'}
  ],
  endDate: [
    {required: true, message: '请选择有效期限结束', trigger: 'change'}
  ],
  materialTypeIds: [
    {required: true, message: '请选择必传材料', trigger: 'change'}
  ],
  duplicateClaim: [
    {required: true, message: '请选择是否支持 单车重复申请', trigger: 'change'}
  ],
})

const select = ref("third")

const saPartRef = ref()
const saLabourRef = ref()

const has = (c) => hasPermission(c)
const p = PermissionConstants

const mcSeriesModels = ref([])
setTimeout(async () => {
  mcSeriesModels.value = (await listMcSeriesModels({"filterOnline": false})).data
}, 100)

const saTypes = ref([])
setTimeout(async () => {
  saTypes.value = (await listSaTypes()).data
}, 100)


const materialTypes = ref([])
setTimeout(async () => {
  materialTypes.value = (await listMaterialTypes()).data
}, 100)

let lastMcSeriesModelId = null
const changeMcSeriesModelId = (data) => {
  if (!lastMcSeriesModelId) {
    lastMcSeriesModelId = data
    return
  }
  if (saPartRef.value.tableData.length === 0 && saLabourRef.value.tableData.length === 0) {
    lastMcSeriesModelId = data
    return
  }


  ElMessageBox.confirm(
      '切换不同车型，会清空配件和工时，确定要切换吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    lastMcSeriesModelId = data
    saPartRef.value.tableData = []
    saLabourRef.value.tableData = []
  }).catch(() => {
    ruleForm.value.mcSeriesModelId = lastMcSeriesModelId
  })

}

const initData = async () => {
  nextTick(() => {
    resetForm(ruleFormRef.value)
  })

  const id = route.query.id
  if (id) {
    const saDto = (await getSaDto({id})).data
    lastMcSeriesModelId = saDto.sa.mcSeriesModelId
    saDto.sa.materialTypeIds = saDto.sa.materialTypeIds ? JSON.parse(saDto.sa.materialTypeIds) : []
    ruleForm.value = saDto.sa
    saPartRef.value.setTableData(saDto.saParts)
    saLabourRef.value.setTableData(saDto.saLabours)
  }

}

const submitForm = async (formEl) => {
  if (!formEl) return
  formEl.validate(async (valid) => {
    if (valid) {
      const data = JSON.parse(JSON.stringify(ruleForm.value))
      data.materialTypeIds = JSON.stringify(data.materialTypeIds)
      const {message} = await updateSa({
        sa: data,
        saParts: saPartRef.value &&  saPartRef.value.tableData ? JSON.parse(JSON.stringify(saPartRef.value.tableData)):null,
        saLabours: saLabourRef.value && saLabourRef.value.tableData ? JSON.parse(JSON.stringify(saLabourRef.value.tableData)):null
      })
      ElMessage.success(message)
      handleClose()
      setTimeout(() => {
        router.back()
      }, 600)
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

  <div class="elForm" v-if="has(p.updateSa)">
    <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>

      <div class="line">
        <el-form-item label="活动名称" prop="activityName">
          <el-input v-model="ruleForm.activityName" placeholder="" style="width: 200px;"/>
        </el-form-item>
      </div>

      <div class="line">
        <el-form-item label="服务类型" prop="saTypeId">
          <el-select v-model="ruleForm.saTypeId" placeholder="" style="width: 200px;">
            <el-option v-for="item in saTypes" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="有效期限（起）" prop="startDate">
          <el-date-picker
              v-model="ruleForm.startDate"
              type="date" placeholder="选择日期"
              style="width: 200px;"
          />
        </el-form-item>
        <el-form-item label="有效期限（止）" prop="endDate">
          <el-date-picker
              v-model="ruleForm.endDate"
              type="date" placeholder="选择日期"
              style="width: 200px;"
          />
        </el-form-item>
      </div>

      <div class="line">
        <el-form-item label="所属车型" prop="mcSeriesModelId">
          <el-select v-model="ruleForm.mcSeriesModelId" placeholder="" @change="changeMcSeriesModelId"
                     :disabled="ruleForm.id !=null && ruleForm.id > 0 "
                     style="width: 200px;">
            <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="单车重复申请" prop="duplicateClaim">
          &nbsp;&nbsp;&nbsp;
          <el-select v-model="ruleForm.duplicateClaim" placeholder="" style="width: 200px;">
            <el-option label="不支持" :value="false"/>
            <el-option label="支持" :value="true"/>
          </el-select>
        </el-form-item>
      </div>

      <el-form-item label="必传材料" prop="materialTypeIds">
        <el-checkbox-group v-model="ruleForm.materialTypeIds">
          <el-checkbox v-for="item in materialTypes" :key="item.id" :label="item.name"/>
        </el-checkbox-group>
      </el-form-item>

      <div class="line" v-if="false">
        <el-form-item label="备注" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="" style="width: 600px;"/>
        </el-form-item>
      </div>

    </el-form>
  </div>

  <el-tabs type="card" v-model="select" style="width: 700px;" v-if="has(p.updateSa)">
    <el-tab-pane label="适用配件" name="first" v-if="false">
      <el-radio v-model="ruleForm.includeAllPart" :label="true">全部配件</el-radio>
      <el-radio v-model="ruleForm.includeAllPart" :label="false">指定配件</el-radio>
      <SaPart ref="saPartRef" v-show="!ruleForm.includeAllPart" :mcSeriesModelId="ruleForm.mcSeriesModelId"></SaPart>
    </el-tab-pane>
    <el-tab-pane label="工时标准" name="second" v-if="false">
      <el-radio v-model="ruleForm.includeAllLabour" :label="true">全部工时</el-radio>
      <el-radio v-model="ruleForm.includeAllLabour" :label="false">指定工时</el-radio>
      <SaLabour ref="saLabourRef" v-show="!ruleForm.includeAllLabour" :mcSeriesModelId="ruleForm.mcSeriesModelId"></SaLabour>
    </el-tab-pane>
    <el-tab-pane label="实施细则" name="third">
      <el-input
          v-model="ruleForm.implementationDetails"
          :autosize="{ minRows: 5, maxRows: 20 }"
          type="textarea"
          placeholder="请输入"
      />
    </el-tab-pane>
  </el-tabs>

  <div class="dialog-footer" style="width: 700px; margin-top: 10px">
    <el-button type="primary" icon="Select" @click="submitForm(ruleFormRef)" v-if="has(p.updateSa)">提交保存</el-button>
  </div>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}

.el-form-item--default {
  margin-right: 10px;
}

.line {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
}

.line .unit {
  margin-bottom: 18px;
}
</style>
