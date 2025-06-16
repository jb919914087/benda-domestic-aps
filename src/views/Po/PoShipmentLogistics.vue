<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePoShipment} from "@/api/po";
import {listLogistics} from "@/api/dict";

export default {
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)

    const ruleFormRef = ref(null)
    const ruleForm = ref({autoGenLogisticsNumber: false})
    const rules = reactive({
      logisticsId: [
        {required: true, message: '请选择物流公司', trigger: 'change'}
      ],
      logisticsNumber: [
        {required: true, message: '请填写物流单号', trigger: 'change'}
      ],
    })

    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const logistics = ref([])
    setTimeout(async () => {
      logistics.value = (await listLogistics()).data
    }, 100)

    const submitForm = async (formEl) => {
      if (!formEl) return

      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePoShipment({...ruleForm.value})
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
      showDialog.value = false
      ruleForm.value = {}
      resetForm(ruleFormRef.value)
    }

    const opeAutoGenLogisticsNumber = (data) => {
      ruleForm.value.autoGenLogisticsNumber = !ruleForm.value.autoGenLogisticsNumber
      if (ruleForm.value.autoGenLogisticsNumber) {
        ruleForm.value.logisticsNumber = "********"
      } else {
        ruleForm.value.logisticsNumber = ""
      }
    }
    const initData = (data) => {
      data = JSON.parse(JSON.stringify(data))
      showDialog.value = true
      ruleForm.value = data;
    }

    return {
      has, p,
      showDialog,
      ruleFormRef,
      ruleForm,
      rules,
      logistics,
      submitForm,
      opeAutoGenLogisticsNumber,
      initData,
      handleClose,
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="物流" width="400px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <el-form-item label="物流公司：" prop="logisticsId">
          <el-select v-model="ruleForm.logisticsId" placeholder="请选择" clearable filterable @change="ruleForm.logisticsNumber = null">
            <el-option v-for="item in logistics" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号：" prop="logisticsNumber">
          <el-input v-model="ruleForm.logisticsNumber" placeholder="请输入"/>
          <el-checkbox v-if="ruleForm.logisticsId === 1" @click="opeAutoGenLogisticsNumber">自动生成</el-checkbox>
        </el-form-item>
        <el-form-item label="&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;备注：" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="请输入"/>
        </el-form-item>
      </el-form>
    </div>

    <div class="dialog-footer" style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="submitForm(ruleFormRef)" v-if="has(p.updatePoShipment)">提交</el-button>
    </div>

  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}

</style>