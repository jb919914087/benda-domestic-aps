<script>
import {ref, reactive} from 'vue'
import {doDelivery} from '@/api/order'
import {Constants} from '@/api/Constants'
import {queryVin} from "@/api/vin";


export default {
  props: ['showDialog', 'order', 'pickupCode'],
  emits: ['update:showDialog', 'refresh'],
  setup: function (props, {emit}) {
    const title = ref('核验提车码和车架号以完成交付')
    const showPickupCode = ref(true)
    const ruleFormRef = ref(null)
    const ruleForm = ref({
      desc: null,
      orderId: null,
      pickupCode: null,
      vin: null,
    })

    const rules = reactive({
      pickupCode: [{required: true, message: '提车码格式不正确', trigger: 'blur'}, {min: 4, max: 4, message: '4个字符', trigger: 'blur'}],
      vin: [{required: true, message: '车架号格式不正确', trigger: 'blur'}, {min: 11, max: 11, message: '17个字符', trigger: 'change'}],
    })
    const validate = (formEl, calback) => {
      formEl.validate(async (valid) => {
        if (!valid) return
        await calback()
      })
    }

    const submitForm = (formEl) => {
      validate(formEl, async () => {

        const {message} = await doDelivery({id: ruleForm.value.orderId, pickupCode: ruleForm.value.pickupCode, vin: ruleForm.value.vin})
        ElMessage.success(message)
        handleClose()
        emit('refresh')
      })
    }

    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
    }

    const handleClose = () => {
      ruleForm.value.id = undefined
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }
    const getMessage = (row) => {
      let v = ""
      if (row.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
        v = row.motorcycleSeries + row.motorcycleType + " - " + row.motorcycleColor + "-" + row.motorcycleConfig
      }
      if (row.motorcycleSeries === Constants.MotorcycleSeries_JJL450) {
        v = row.motorcycleSeries + " - " + row.motorcycleColor
      }
      const s = row.province + "-" + row.city + "-" + row.district + " " + row.shopName
      const u = row.username + row.phone
      let message = `
        订单: ${row.orderNum}<br>
        车型: ${v}<br>
        交付门店: ${s}<br>
        订车人: ${u}<br>
        `
      message = message.replaceAll("-null", "")
      message = message.replaceAll("null", "")
      return message
    }

    const beforeDialogOpen = async () => {
      ruleForm.value.desc = getMessage(props.order)
      ruleForm.value.orderId = props.order.id
      ruleForm.value.pickupCode = props.pickupCode
      showPickupCode.value = !props.pickupCode
    }

    const querySearch = async (queryCode, cb) => {
      if (!queryCode ) {
        return
      }
      const {data} = await queryVin({code: queryCode.trim()})
      cb(data)
    }

    const handleSelect = (item) => {
      console.log('Selected item:', item);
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
      Constants,
      showPickupCode,
      querySearch,
      handleSelect,
    }
  },
}


</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="650px" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="130px" status-icon>
        <div v-html="ruleForm.desc" style="padding-left: 70px ;padding-bottom: 5px;line-height: 2em;font-weight: 600"></div>
        <el-form-item label="提车码" prop="pickupCode" v-if="showPickupCode">
          <el-input v-model="ruleForm.pickupCode" class="custom-input"></el-input>
        </el-form-item>
        <el-form-item label="车架号" prop="vin">
          <el-autocomplete
              v-model="ruleForm.vin"
              :fetch-suggestions="querySearch"
              placeholder="请输入后4位数字"
              @select="handleSelect"
              value-key="code" style="width:200px"
              class="custom-input"
          ></el-autocomplete>
        </el-form-item>
        <el-form-item label="" prop="">
          <div style="color: red">*每个车架号仅能交付一次，若填写错误，请及时联系奔达技术顾问进行修改</div>
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
        <span class="dialog-footer">
            <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
            <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
        </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0 30px;
}

.custom-input {
  width: 200px;
  margin-right: 5px;
  margin-bottom: 5px;
}

</style>