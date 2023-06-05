<script>
import {ref, reactive} from 'vue'
import {updateOrderConfig} from '@/api/order'
import {Constants} from '@/api/Constants'

export default {
  props: ['showDialog', 'order'],
  emits: ['update:showDialog', 'refresh'],


  setup(props, {emit}) {
    const title = ref('修改配置')


    const ruleFormRef = ref(null)
    const ruleForm = ref({
      motorcycleColor: '玄夜黑',
      motorcycleConfig: null,
      motorcycleSeries: Constants.MotorcycleSeries_HQ500,
      motorcycleType: null
    })
    const rules = reactive({})

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        console.log(1)
        if (valid) {
          const {message} = await updateOrderConfig({
            id: props.order.id,
            motorcycleType: ruleForm.value.motorcycleType,
            motorcycleColor: ruleForm.value.motorcycleColor,
            motorcycleConfig: ruleForm.value.motorcycleConfig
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
    const beforeDialogOpen = () => {
      const order = props.order
      title.value = "修改配置 " + order.motorcycleSeries
      ruleForm.value.motorcycleColor = order.motorcycleColor
      ruleForm.value.motorcycleConfig = order.motorcycleConfig
      ruleForm.value.motorcycleSeries = order.motorcycleSeries
      ruleForm.value.motorcycleType = order.motorcycleType
    }
    return {
      handleClose,
      title,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      beforeDialogOpen,
      Constants
    }
  },
}


</script>
<template>
  <div>


    <el-dialog v-model="showDialog" :title="title" width="25%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
      <div class="elForm" v-if="ruleForm.motorcycleSeries === Constants.MotorcycleSeries_HQ500">
        <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>
          <el-form-item label="版本" prop="motorcycleType">
            <el-radio-group v-model="ruleForm.motorcycleType">
              <el-radio label="Pro"></el-radio>
              <el-radio label="Ultra"></el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="颜色" prop="motorcycleColor">
            <el-radio-group v-model="ruleForm.motorcycleColor">
              <el-radio label="曜夜黑"></el-radio>
              <el-radio label="辰曦金"></el-radio>
              <el-radio label="星霁灰"></el-radio>
              <el-radio label="驭光蓝"></el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="尾排" prop="motorcycleConfig">
            <el-radio-group v-model="ruleForm.motorcycleConfig">
              <el-radio label="阵列式圆形排气"></el-radio>
              <el-radio label="一体式矩形排气" v-if="ruleForm.motorcycleType === 'Ultra' "></el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
      </div>
      <div class="elForm" v-if="ruleForm.motorcycleSeries === Constants.MotorcycleSeries_JJL450">
        <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>
          <el-form-item label="颜色" prop="motorcycleColor">
            <el-radio-group v-model="ruleForm.motorcycleColor">
              <el-radio label="玄夜黑"></el-radio>
              <el-radio label="月影白"></el-radio>
              <el-radio label="星空灰"></el-radio>
              <el-radio label="魂动红"></el-radio>
              <el-radio label="南星蓝"></el-radio>
            </el-radio-group>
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
  </div>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}
</style>