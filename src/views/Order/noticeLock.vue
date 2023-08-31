<script>
import {ref, reactive} from 'vue'
import {lockNotify} from '@/api/order'

export default {
  props: ['showDialog', 'multipleSelection'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref('通知锁单')

    const ruleFormRef = ref(null)
    const ruleForm = ref({})

    const validateLockEnd = (rule, value, callback) => {
      const nowDate = new Date(value).getTime()
      if (value && ruleForm.value.lockStartTime) {
        const lockStartTime = new Date(ruleForm.value.lockStartTime).getTime()
        if (nowDate < lockStartTime) {
          callback(new Error('锁单截止时间不得早于锁单开始时间'))
        }
      }
      callback()
    }

    const rules = reactive({
      lockStartTime: [
        {required: true, message: '请选择锁单开始时间', trigger: 'change'}
      ],
      lockEndTime: [
        {required: true, message: '请选择锁单截止时间', trigger: 'change'},
        {validator: validateLockEnd, trigger: 'change'},
      ]
    })

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const orders = []
          for (const order of props.multipleSelection) {
            if (order.lockType === 0) {//A 锁方式
              orders.push(order)
            }
          }
          if (orders.length !== props.multipleSelection.length) {
            ElMessageBox.alert('B锁订单无法通知', '提示', {
              // if you want to disable its autofocus
              // autofocus: false,
              confirmButtonText: 'OK',
              callback: (action) => {
                return
                ElMessage({
                  type: 'info',
                  message: `action: ${action}`,
                })
              },
            })

            return
          }

          if (orders.length > 0) {
            const ids = orders.map(m => m.id).join(',')
            const {message} = await lockNotify({
              ...ruleForm.value,
              id: ids
            })
            ElMessage.success(message)
            handleClose()
            emit('refresh')
          } else {
            ElMessageBox.alert('选择为空，或者没有有A锁方式的订单', '提示', {
              // if you want to disable its autofocus
              // autofocus: false,
              confirmButtonText: 'OK',
              callback: (action) => {
                return
                ElMessage({
                  type: 'info',
                  message: `action: ${action}`,
                })
              },
            })
          }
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

    return {
      handleClose,
      title,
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
  <el-dialog v-model="showDialog" :title="title" width="25%" :before-close="handleClose" :fullscreen="false" :closeOnClickModal="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>
        <el-form-item label="锁单开始" prop="lockStartTime">
          <el-date-picker
              v-model="ruleForm.lockStartTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择锁单开始时间"
          />
        </el-form-item>
        <el-form-item label="锁单截止" prop="lockEndTime">
          <el-date-picker
              v-model="ruleForm.lockEndTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择锁单开始时间"
          />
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
