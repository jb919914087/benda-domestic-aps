<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {getLabourDetailList, updateLabour} from "@/api/labour.js";
import setting from "@element-plus/icons-vue/dist/es/setting.mjs";
import {listMcSeriesModels} from "@/api/dict";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {

    const searchRef = ref(null)
    const searchForm = reactive({})
    const tableData = ref([])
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

    const mcSeriesModels = ref([])
    const mcSeriesModelMap = {}

    const initData = async (data) => {
      mcSeriesModels.value = (await listMcSeriesModels()).data
      for (const o of mcSeriesModels.value) {
        mcSeriesModelMap[o.id] = o
      }

      tableData.value = (await getLabourDetailList({labourId: data.id})).data

      await nextTick(() => {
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
      tableData,
      searchRef,
      searchForm,
      mcSeriesModelMap,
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
             width="900px"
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
          <div class="unit">元&nbsp;&nbsp;&nbsp;</div>
          <el-form-item label="备注" prop="remarks">
            <el-input v-model="ruleForm.remarks" placeholder="" style="width: 100%;"/>
          </el-form-item>
        </div>
      </el-form>

    </div>

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="" prop="labourHours">
          <el-input v-model="searchForm.labourHours" placeholder="请输入标准工时" style="width: 270px;"/>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="setting" @click="setBatchLabourHours">批量设置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border>
        <el-table-column label="车型">
          <template #default="scope">
            <span>{{
                mcSeriesModelMap[scope.row.mcSeriesModelId].seriesModel
              }} {{ scope.row.id ? "" : "(新增)" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="标准工时">
          <template #default="scope">
            <el-input v-model="scope.row.labourHours" placeholder="请输入工时" style="width: 270px;"/>
          </template>
        </el-table-column>
        <el-table-column label="工时费">
          <template #default="scope">
            <span>{{ ruleForm.price * scope.row.labourHours }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态">
          <template #default="scope">
            <el-switch
                v-model="scope.row.status"
                active-color="#13ce66"
                inactive-color="#ff4949"
                @change="changeVisible(scope.row)"
            >
            </el-switch>
          </template>
        </el-table-column>

      </el-table>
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
