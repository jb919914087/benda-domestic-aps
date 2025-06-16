<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartSupplier} from "@/api/part.js";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const ruleForm = ref({})
    const rules = reactive({
      name: [
        {required: true, message: '名称', trigger: 'change'}
      ],
      erpName: [
        {required: true, message: 'ERP编码', trigger: 'change'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants
    const initData = async (data) => {
      data = JSON.parse(JSON.stringify(data))//copy数据，有可能会把父数据搞空
      await nextTick(() => {
        resetForm(ruleFormRef.value)
        ruleForm.value = data
      })
    }

    const submitForm = async (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updatePartSupplier(ruleForm.value)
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
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)"
             :title="ruleForm.id ? '编辑配件供应商':'创建配件供应商'"
             width="900px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <el-form-item label="供应商名称" prop="name">
          <el-input v-model="ruleForm.name" placeholder="" style="width: 100%;"/>
        </el-form-item>
        <el-form-item label="供应商ERP编码" prop="erpName">
          <el-input v-model="ruleForm.erpName" placeholder="" style="width: 100%;"/>
        </el-form-item>
        <el-form-item label="备注" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="" style="width: 100%;"/>
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
            <span class="dialog-footer">
                <el-button icon="RefreshRight" @click="resetForm(ruleFormRef)">重置</el-button>
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)" v-if="has(p.updatePartSupplier)">提交</el-button>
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