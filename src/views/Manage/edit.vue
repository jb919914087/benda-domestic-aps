<script>
import {ref, reactive, nextTick} from 'vue'
import {add, edit, detail} from '@/api/manage'
import Editors from '@/components/Editors/index.vue'
import {Constants} from '@/api/Constants'

export default {
  props: ['showDialog', 'lockProtocolList', 'preSaleProtocolList'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref('预售配置')
    const preCopywritingEditorsRef = ref(null)
    const delCopywritingEditorsRef = ref(null)

    const ruleFormRef = ref(null)
    const ruleForm = ref({
      motorcycleSeries: Constants.MotorcycleSeries_HQ500,
      preCopywriting: '',
      delCopywriting: ''
    })

    const validateLockStart = (rule, value, callback) => {
      if (ruleForm.value.lockType === 0) {
        if (value && ruleForm.value.startTime) {
          const nowDate = new Date(value).getTime()
          const startTime = new Date(ruleForm.value.startTime).getTime()
          if (nowDate < startTime) {
            callback(new Error('锁单开始时间不得早于预售开始时间'))
            return false
          }
        }
      }
      callback()
    }

    const validateLockEnd = (rule, value, callback) => {
      if (ruleForm.value.lockType === 0) {
        const nowDate = new Date(value).getTime()
        if (value && ruleForm.value.lockStartTime) {
          const lockStartTime = new Date(ruleForm.value.lockStartTime).getTime()
          if (nowDate < lockStartTime) {
            callback(new Error('锁单截止时间不得早于锁单开始时间'))
            return false
          }
        }
        if (value && ruleForm.value.startTime) {
          const startTime = new Date(ruleForm.value.startTime).getTime()
          if (nowDate < startTime) {
            callback(new Error('锁单截止时间不得早于预售开始时间'))
            return false
          }
        }
      }
      callback()
    }

    const validateEnd = (rule, value, callback) => {
      const nowDate = new Date(value).getTime()
      if (value && ruleForm.value.startTime) {
        const startTime = new Date(ruleForm.value.startTime).getTime()
        if (nowDate < startTime) {
          callback(new Error('预售结束时间不得早于预售开始时间'))
          return false
        }
      }
      callback()
    }


    const rules = reactive({
      startTime: [
        {required: true, message: '请选择预售开始时间', trigger: 'change'},
      ],
      lockStartTime: [
        {required: false, message: '请选择锁单开始时间', trigger: 'change'},
        {validator: validateLockStart, trigger: 'change'}
      ],
      deposit: [
        {required: true, message: '请输入订金', trigger: 'blur'},
      ],
      quantity: [
        {required: true, message: '请填写数量', trigger: 'blur'},
      ],
      lockEndTime: [
        {required: false, message: '请选择锁单截止时间', trigger: 'change'},
        {validator: validateLockEnd, trigger: 'change'},
      ],
      endTime: [
        {required: true, message: '请选择预售结束时间', trigger: 'change'},
        {validator: validateEnd, trigger: 'change'},
      ]

    })

    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          if (!ruleForm.value.staAmount) {
            ruleForm.value.staAmount = ''
          }
          if (!ruleForm.value.proAmount) {
            ruleForm.value.proAmount = ''
          }
          if (!ruleForm.value.ultraAmount) {
            ruleForm.value.ultraAmount = ''
          }
          if (ruleForm.value.id) {
            const {message} = await edit(ruleForm.value.id, ruleForm.value)
            ElMessage.success(message)
          } else {
            const {message} = await add(ruleForm.value)
            ElMessage.success(message)
          }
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
      title.value = '预售配置'
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const getDetail = async (id) => {
      emit('update:showDialog', true)
      title.value = '修改预售配置'
      const {data} = await detail(id)
      ruleForm.value = data
      nextTick(() => {
        data.preCopywriting = data.preCopywriting || ""
        data.delCopywriting = data.delCopywriting || ""
        preCopywritingEditorsRef.value.valueHtml = data.preCopywriting
        delCopywritingEditorsRef.value.valueHtml = data.delCopywriting
      })
    }

    return {
      handleClose,
      title,
      ruleFormRef,
      preCopywritingEditorsRef,
      delCopywritingEditorsRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      getDetail,
      Constants
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="900px" :before-close="handleClose" :fullscreen="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" label-position="left">
        <el-form-item label="预售车型" prop="motorcycleSeries">
          <el-select v-model="ruleForm.motorcycleSeries" placeholder="请选择车型">
            <el-option :value="Constants.MotorcycleSeries_HQ500" :label="Constants.MotorcycleSeries_HQ500"/>
            <el-option :value="Constants.MotorcycleSeries_JJL450" :label="Constants.MotorcycleSeries_JJL450"/>
            <el-option :value="Constants.MotorcycleSeries_NPL450" :label="Constants.MotorcycleSeries_NPL450"/>
          </el-select>
        </el-form-item>

        <el-form-item label="预售开始" prop="startTime">
          <el-date-picker
              v-model="ruleForm.startTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择开始时间"
          />
        </el-form-item>

        <el-form-item label="预售文案" prop="preCopywriting">
          <Editors ref="preCopywritingEditorsRef" v-model="ruleForm.preCopywriting"/>
        </el-form-item>
        <el-form-item label="交付文案" prop="delCopywriting">
          <Editors ref="delCopywritingEditorsRef" v-model="ruleForm.delCopywriting"/>
        </el-form-item>

        <el-form-item label="锁单方式" prop="lockType">
          <el-form-item label="锁单开始" prop="lockStartTime">
            <el-date-picker
                v-model="ruleForm.lockStartTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择锁单开始时间"
            />
          </el-form-item>
          <el-radio-group v-model="ruleForm.lockType">
            <div class="lockType">
              <el-radio :label="0">方式A</el-radio>
              <el-form-item label="锁单截止" prop="lockEndTime">
                <el-date-picker
                    v-model="ruleForm.lockEndTime"
                    type="datetime"
                    value-format="YYYY-MM-DD HH:mm:ss"
                    placeholder="请选择锁单开始时间"
                    :disabled="ruleForm.lockType!==0"
                />
              </el-form-item>
            </div>
            <div class="lockType">
              <el-radio :label="1">方式B-开始后（当前时间 至 支付后几小时）</el-radio>
              <el-form-item label="支付后" prop="lockTime">
                <el-input-number v-model="ruleForm.lockTime"
                                 :min="1"
                                 controls-position="right"
                                 placeholder="请输入"
                                 :disabled="ruleForm.lockType!==1"
                />
                小时
              </el-form-item>
            </div>
          </el-radio-group>

        </el-form-item>

        <el-form-item label="订金" prop="deposit">
          <el-input-number v-model="ruleForm.deposit" :min="0.01" controls-position="right" placeholder="请输入"/>
        </el-form-item>
        <el-form-item label="预售结束" prop="endTime">
          <el-date-picker
              v-model="ruleForm.endTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择结束时间"
          />
        </el-form-item>
        <el-form-item label="总价">

          <el-row style="width: 100%" v-if="ruleForm.motorcycleSeries===Constants.MotorcycleSeries_HQ500">
            <el-col :span="2">Pro</el-col>
            <el-col :span="10">
              <el-input-number v-model="ruleForm.proAmount" controls-position="right" placeholder="请输入"/>
            </el-col>
            <el-col :span="2">Ultra</el-col>
            <el-col :span="10">
              <el-input-number v-model="ruleForm.ultraAmount" controls-position="right" placeholder="请输入"/>
            </el-col>
          </el-row>

          <el-row style="width: 100%" v-else>
            <el-col :span="2">Sta</el-col>
            <el-col :span="10">
              <el-input-number v-model="ruleForm.staAmount" controls-position="right" placeholder="请输入"/>
            </el-col>
          </el-row>

        </el-form-item>
        <el-form-item label="数量" prop="quantity">
          <el-input-number v-model="ruleForm.quantity" :min="1" controls-position="right" placeholder="请输入"/>
        </el-form-item>

        <el-form-item label="预售协议" prop="preProtocolId">
          <el-select v-model="ruleForm.preProtocolId" placeholder="请选择">
            <el-option v-for="item in preSaleProtocolList" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="锁单协议" prop="lockProtocolId">
          <el-select v-model="ruleForm.lockProtocolId" placeholder="请选择">
            <el-option v-for="item in lockProtocolList" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>

        <el-form-item label="预售权益" prop="rights">
          <el-input v-model="ruleForm.rights" type="textarea" placeholder="请输入"/>
        </el-form-item>
        <el-form-item label="配置明细" prop="configDetail">
          <el-radio-group v-model="ruleForm.configDetail">
            <el-radio :label="1">展示</el-radio>
            <el-radio :label="0">不展示</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="是否开启" prop="status">
          <el-radio-group v-model="ruleForm.status">
            <el-radio :label="1">开启</el-radio>
            <el-radio :label="0">关闭</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="预约试驾" prop="appTestDriver">
          <el-radio-group v-model="ruleForm.appTestDriver">
            <el-radio :label="1">开启</el-radio>
            <el-radio :label="0">关闭</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="门店创建" prop="shopCreateOrder">
          <el-radio-group v-model="ruleForm.shopCreateOrder">
            <el-radio :label="1">开启</el-radio>
            <el-radio :label="0">关闭</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="false" label="包含权益" prop="includeRights">
          <el-radio-group v-model="ruleForm.includeRights">
            <el-radio :label="1">开启</el-radio>
            <el-radio :label="0">关闭</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="package1 " prop="rights">
          <el-input v-model="ruleForm.package1" type="textarea" placeholder="请输入，进口Brembo品牌前制动系"/>
        </el-form-item>
        <el-form-item label="package2 " prop="rights">
          <el-input v-model="ruleForm.package2" type="textarea" placeholder="请输入，定速巡航系统"/>
        </el-form-item>
        <el-form-item label="package3 " prop="rights">
          <el-input v-model="ruleForm.package3" type="textarea" placeholder="请输入，自适应电子可调悬挂系统"/>
        </el-form-item>
        <el-form-item label="package4 " prop="rights">
          <el-input v-model="ruleForm.package4" type="textarea" placeholder="请输入，驭光蓝价格"/>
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

.lockType {
  margin-top: 20px;
  margin-right: 20px;
  border: #cccccc solid 1px;
  padding: 10px;
  border-radius: 15px;
  height: 100px
}
</style>
