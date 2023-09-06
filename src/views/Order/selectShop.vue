<script>
import {ref, reactive, nextTick} from 'vue'
import {getAdvisorList, updateOrderShop} from '@/api/order'
import {Constants} from '@/api/Constants'

export default {
  props: ['showDialog', 'order', 'shoplist'],
  emits: ['update:showDialog', 'refresh'],


  setup(props, {emit}) {
    const title = ref('选择门店')
    const shoplistRef = ref(null)
    const advisorListRef = ref([])
    const ruleFormRef = ref(null)
    const ruleForm = ref({
      shopId: null,
      shopName: null,
      advisorId: null,
      advisorName: null,
    })
    const rules = reactive({})

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          const {message} = await updateOrderShop({
            id: props.order.id,
            shopId: ruleForm.value.shopId,
            advisorId: ruleForm.value.advisorId,
          })
          ElMessage.success(message)
          handleClose()
          emit('refresh')
        }
      })
    }
    const selectAdvisor = async () => {
      ruleForm.value.advisorId = null
      const {data} = await getAdvisorList({
        shopId: ruleForm.value.shopId
      })
      advisorListRef.value = data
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

    const beforeDialogOpen = async () => {
      const order = props.order
      shoplistRef.value = props.shoplist
      ruleForm.value.shopId = order.shopId
      ruleForm.value.advisorId = order.advisorId === 0 ? null : order.advisorId
      const {data} = await getAdvisorList({
        shopId: order.shopId
      })
      advisorListRef.value = data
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
      selectAdvisor,
      shoplistRef,
      advisorListRef,
      Constants
    }
  },
}


</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="25%" :before-close="handleClose" :fullscreen="false" :closeOnClickModal="false" @opened="beforeDialogOpen">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>
        <el-form-item label="门店" prop="shopId">

          <el-select v-model="ruleForm.shopId" placeholder="请选择" clearable filterable @change="selectAdvisor">
            <el-option v-for="item in shoplistRef" :value="item.id" :label="item.shopName"/>
          </el-select>


        </el-form-item>
        <el-form-item label="顾问" prop="advisorId">
          <el-select v-model="ruleForm.advisorId" placeholder="请选择" clearable filterable>
            <el-option v-for="item in advisorListRef" :value="item.id" :label="item.name"/>
          </el-select>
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
