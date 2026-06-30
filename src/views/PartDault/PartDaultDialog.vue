<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartDault} from "@/api/part.js";
import QueryPart from "./QueryPart.vue";

export default {
  components: {QueryPart},
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const queryPartRef = ref(null)
    const ruleForm = ref({
      status: true,
    })
    const rules = reactive({
      partId: [
        {required: true, message: '请选择配件', trigger: 'change'}
      ],
      faultDescription: [
        {required: true, message: '请输入原因名称', trigger: 'blur'}
      ],
      status: [
        {required: true, message: '请选择状态', trigger: 'change'}
      ],
      sortOrder: [
        {required: true, message: '请输入排序', trigger: 'blur'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    // 打开选择配件弹窗
    const openSelectPart = () => {
      queryPartRef.value.initData()
    }

    // 选择配件回调
    const onPartSelected = (part) => {
      ruleForm.value.partId = part.id
      ruleForm.value.partNumber = part.partNumber
      ruleForm.value.partName = part.partName
    }

    const initData = async (data) => {
      data = JSON.parse(JSON.stringify(data))
      await nextTick(() => {
        resetForm(ruleFormRef.value)
        ruleForm.value = data || {}
        if (!ruleForm.value.status && ruleForm.value.status !== false) {
          ruleForm.value.status = true
        }
      })
    }

    const submitForm = async (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePartDault(ruleForm.value)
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

    const handleClose = () => {
      ruleForm.value = {}
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    return {
      has, p,
      queryPartRef,
      openSelectPart,
      onPartSelected,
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
             :title="ruleForm.id ? '编辑原因':'新增原因'"
             width="700px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="110px">
        <el-form-item label="配件编号：" prop="partId">
          <el-select v-model="ruleForm.partId" placeholder="请选择配件" filterable clearable
                     style="width: 100%;" @focus="openSelectPart">
            <el-option v-if="ruleForm.partId" :label="ruleForm.partNumber || ''" :value="ruleForm.partId"/>
            <template #empty>
              <div style="text-align:center;padding:5px;">
                <el-button type="primary" link @click="openSelectPart">点击选择配件</el-button>
              </div>
            </template>
          </el-select>
        </el-form-item>

        <el-form-item label="配件名称：" prop="partName">
          <el-input v-model="ruleForm.partName" placeholder="选择配件后自动带出" disabled style="width: 100%;"/>
        </el-form-item>

        <el-form-item label="原因名称：" prop="faultDescription">
          <el-input v-model="ruleForm.faultDescription" placeholder="请输入原因名称" maxlength="50"
                    show-word-limit style="width: 100%;"/>
        </el-form-item>

        <el-form-item label="状态：" prop="status">
          <el-radio-group v-model="ruleForm.status">
            <el-radio :value="true">启用</el-radio>
            <el-radio :value="false">停用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="排序：" prop="sortOrder">
          <el-input-number v-model="ruleForm.sortOrder" :min="0" controls-position="right"
                           placeholder="请输入排序" style="width: 100%;"/>
        </el-form-item>

        <el-alert type="info" show-icon :closable="false" style="margin-left: 10px;">
          排序值越小越靠前
        </el-alert>
      </el-form>
    </div>

    <template #footer>
      <span class="dialog-footer">
        <el-button icon="Close" @click="handleClose">取消</el-button>
        <el-button type="primary" icon="Check" @click="submitForm(ruleFormRef)"
                   v-if="has(p.updatePartDault)">确定</el-button>
      </span>
    </template>

    <!-- 选择配件弹窗 -->
    <QueryPart ref="queryPartRef" @confirmAdd="onPartSelected"/>
  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  width: 100%;
}

.line {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}
</style>
