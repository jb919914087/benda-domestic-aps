<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {getLabourDetailList, updateLabour, updateLabourDetial} from "@/api/labour.js";
import {listMcSeriesModels} from "@/api/dict";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {

    const searchRef = ref(null)
    const searchForm = reactive({status: false})
    const searchRules = reactive({
      labourHours: [
        {required: true, message: '请填写配件工时', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],

    })

    const ruleFormRef = ref(null)
    const ruleForm = ref({})
    const rules = reactive({
      name: [
        {required: true, message: '请填写配件工时名称', trigger: 'change'}
      ],
      price: [
        {required: true, message: '请填写配件工时单价', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      type: [
        {required: true, message: '请选择类型', trigger: 'change'}
      ]
    })

    const tableData = ref([])

    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const mcSeriesModels = ref([])
    const mcSeriesModelMap = {}

    const initData = async (data) => {
      data = JSON.parse(JSON.stringify(data))//copy数据，有可能会把父数据搞空
      mcSeriesModels.value = (await listMcSeriesModels({"filterOnline": false})).data
      for (const o of mcSeriesModels.value) {
        mcSeriesModelMap[o.id] = o
      }

      let list = (await getLabourDetailList({labourId: data.id})).data;
      tableData.value = list

      await nextTick(() => {
        resetForm(searchRef.value)
        resetForm(ruleFormRef.value)
        ruleForm.value = data
      })
    }

    const setBatchLabourHours = async () => {
      searchRef.value.validate(async (valid) => {
        if (!valid) return
        for (const row of tableData.value) {
          row.labourHours = searchForm.labourHours
        }
      })
    }

    const setBatchStatus = async () => {
      searchForm.status = !searchForm.status
      for (const row of tableData.value) {
        row.status = searchForm.status
      }
    }

    const addLabourDetail = async (sample) => {
      const newRow = {
        mcSeriesModelId: sample.mcSeriesModelId,
        labourHours: sample.labourHours
      }
      tableData.value.push(newRow)
    }

    const submitForm = async (formEl) => {

      if (!formEl) return

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updateLabour({
            labour: ruleForm.value,
            labourDetail: tableData.value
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
      setBatchLabourHours,
      setBatchStatus,
      tableData,
      searchRef,
      searchForm,
      searchRules,
      mcSeriesModelMap,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      addLabourDetail,
      rules
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)"
             :title="ruleForm.id ? '编辑工时':'创建工时'"
             width="1200px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <div class="line">
          <el-form-item label="名称" prop="name">
            <el-input v-model="ruleForm.name" placeholder="工时名称" style="width: 100%;"/>
          </el-form-item>
          <el-form-item label="单价" prop="price">
            <el-input v-model="ruleForm.price" placeholder="标准工时单价" style="width: 100%;"/>
          </el-form-item>
          <el-form-item label="默认费用承方" prop="defaultUndertaker">
            <el-select v-model="ruleForm.defaultUndertaker" placeholder="请选择">
              <el-option label="平台" :value="1"/>
              <el-option label="门店" :value="2"/>
            </el-select>
          </el-form-item>
          <el-form-item label="类型" prop="type">
            <el-select v-model="ruleForm.type" placeholder="请选择">
              <el-option label="更换" :value="1"/>
              <el-option label="维修" :value="2"/>
              <el-option label="其他" :value="3"/>
            </el-select>
          </el-form-item>
          <div class="unit">元&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="备注" prop="remarks">
            <el-input v-model="ruleForm.remarks" placeholder="" style="width: 100%;"/>
          </el-form-item>
        </div>
      </el-form>

    </div>

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm" :rules="searchRules">
        <div class="line">
          <el-form-item label="" prop="labourHours">
            <el-input v-model="searchForm.labourHours" placeholder="请输入标准工时"/>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="setting" @click="setBatchLabourHours">批量设置工时</el-button>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="setting" @click="setBatchStatus">批量设置状态</el-button>
          </el-form-item>
        </div>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border>
        <el-table-column label="车型">
          <template #default="scope">
            <span>{{
                mcSeriesModelMap[scope.row.mcSeriesModelId] ? mcSeriesModelMap[scope.row.mcSeriesModelId].seriesModel : scope.row.mcSeriesModelId
              }} {{ scope.row.id ? "" : "(新增)" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="配件位置">
          <template #default="scope">
            <el-input v-model="scope.row.position" placeholder="请输入配件位置"/>
          </template>
        </el-table-column>
        <el-table-column label="标准工时">
          <template #default="scope">
            <el-input v-model="scope.row.labourHours" placeholder="请输入工时"/>
          </template>
        </el-table-column>
        <el-table-column label="工时费">
          <template #default="scope">
            <span>{{ (ruleForm.price && scope.row.labourHours) ? Number(ruleForm.price * scope.row.labourHours).toFixed(2) : "" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态">
          <template #default="scope">
            <el-switch
                v-model="scope.row.status"
                active-color="#13ce66"
                inactive-color="#ff4949"
            >
            </el-switch>
          </template>
        </el-table-column>

        <el-table-column label="">
          <template #default="scope">
            <el-button @click="addLabourDetail(scope.row)">添加</el-button>
          </template>
        </el-table-column>


      </el-table>
    </div>

    <template #footer>
            <span class="dialog-footer">
                <el-button icon="RefreshRight" @click="resetForm(ruleFormRef)">重置</el-button>
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)" v-if="has(p.updateLabour)">提交</el-button>
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.el-form-item--default {
  margin-right: 10px;
}

.searchbar {
  border-top: #cccccc solid 1px;
  padding-top: 10px;
}

.line {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.line .unit {
  margin-bottom: 18px;
}
</style>