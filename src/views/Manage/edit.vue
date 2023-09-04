<script>
import {nextTick, reactive, ref} from 'vue'
import {add, getAllModel, edit} from '@/api/manage'
import {Constants} from '@/api/Constants'

export default {
  props: ['showDialog', 'lockProtocolList', 'preSaleProtocolList'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const title = ref('预售配置')
    const allModelRef = ref(null)
    const selectModelRef = ref({types: []})
    const editConfigRef = ref(null)
    const ruleFormRef = ref(null)
    const ruleForm = ref()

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
      mcSeriesModelId: [
        {required: true, message: '请选择预售车型', trigger: 'change'},
      ],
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
          {
            ruleForm.value.highlight = JSON.stringify(ruleForm.value.highlightArray)
          }
          if (ruleForm.value.id) {
            const {message} = await edit(ruleForm.value)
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

    const init = () => {
      ruleForm.value = {
        highlightArray: [{name: '', value: ''}, {name: '', value: ''}, {name: '', value: ''}],
        configTypes: []
      }
    }
    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
      init()
    }

    // 关闭
    const handleClose = () => {
      init()
      selectModelRef.value = null
      editConfigRef.value = null
      title.value = '预售配置'
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const getDetail = async (data) => {
      emit('update:showDialog', true)
      title.value = '修改预售配置'
      editConfigRef.value = JSON.parse(JSON.stringify(data))
      selectModel(editConfigRef.value.mcSeriesModelId)
    }

    const selectModel = (id) => {
      console.log('selectModel', id)
      for (const model of allModelRef.value) {
        if (model.id === id) {
          selectModelRef.value = model
          break;
        }
      }
      let edit = editConfigRef.value && editConfigRef.value.mcSeriesModelId === selectModelRef.value.id;
      console.log('edit', edit)
      if (edit) {
        ruleForm.value = JSON.parse(JSON.stringify(editConfigRef.value))
      } else {
        init()
        ruleForm.value.mcSeriesModelId = id
      }

      if (edit) {
        ruleForm.value.highlightArray = JSON.parse(editConfigRef.value.highlight)
      }
      if (!edit || !ruleForm.value.highlightArray) {
        ruleForm.value.highlightArray = [{name: '', value: ''}, {name: '', value: ''}, {name: '', value: ''}]
      }

      if (edit) {
        ruleForm.value.configTypes = editConfigRef.value.configTypes
      }
      if (!edit || ruleForm.value.configTypes.length !== selectModelRef.value.types.length) {
        ruleForm.value.configTypes = []
        for (const type of selectModelRef.value.types) {
          ruleForm.value.configTypes.push({
            type: {modeltype: type.modeltype},
            mcSeriesModelTypeId: type.id,
            highlight: "",
            previewImg: ""
          })
        }
      }

    }

    {//获取所有的 model
      nextTick(async () => {
        const {data} = await getAllModel();
        console.log("getAllModel", data)
        allModelRef.value = data
      })
    }
    init()

    return {
      handleClose,
      title,
      allModelRef,
      selectModelRef,
      editConfigRef,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      getDetail,
      selectModel,
      Constants
    }
  },
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="900px" :before-close="handleClose" :fullscreen="false">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" label-position="left">
        <el-form-item label="预售车型" prop="mcSeriesModelId">
          <el-col :span="8">
            <el-select v-model="ruleForm.mcSeriesModelId" placeholder="请选择车型" @change="selectModel($event)" :disabled="editConfigRef!==null">
              <el-option v-for="model in allModelRef" :value="model.id" :label="model.seriesModel"/>
            </el-select>
          </el-col>
          <el-col :span="2" prop="themeColor">主题颜色</el-col>
          <el-col :span="6">
            <el-input v-model="ruleForm.themeColor" controls-position="right" placeholder="请输入"/>
          </el-col>
        </el-form-item>

        <el-form-item label="预售开始" prop="startTime">
          <el-col :span="8">
            <el-date-picker
                v-model="ruleForm.startTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择开始时间"
            />
          </el-col>
          <el-col :span="2" prop="endTime">预售结束</el-col>
          <el-col :span="6">
            <el-date-picker
                v-model="ruleForm.endTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择结束时间"
            />
          </el-col>
        </el-form-item>

        <el-form-item label="预售文案" prop="preCopywriting">
          <el-col :span="8">
            <el-input v-model="ruleForm.preCopywriting" :autosize="{ minRows: 1, maxRows: 10}" type="textarea" style="width: 90%"/>
          </el-col>
          <el-col :span="2" prop="delCopywriting">交付文案</el-col>
          <el-col :span="8">
            <el-input v-model="ruleForm.delCopywriting" :autosize="{ minRows: 1, maxRows: 10}" type="textarea" style="width: 90%"/>
          </el-col>
        </el-form-item>

        <el-form-item label="锁单方式" prop="lockType">
          <el-form-item label="开始时间" prop="lockStartTime">
            <el-date-picker
                v-model="ruleForm.lockStartTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择锁单开始时间"
            />
          </el-form-item>
          <el-radio-group v-model="ruleForm.lockType">
            <div class="lockType">
              <el-col :span="5" prop="lockEndTime">
                <el-radio :label="0">方式 <b>A</b> 锁单截止到</el-radio>
              </el-col>
              <el-col :span="8">
                <el-date-picker v-model="ruleForm.lockEndTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择锁单开始时间" :disabled="ruleForm.lockType!==0"/>
              </el-col>
            </div>
            <div class="lockType">
              <el-col :span="4" prop="lockTime">
                <el-radio :label="1">方式 <b>B</b> 下单后</el-radio>
              </el-col>
              <el-col :span="7">
                <el-input-number v-model="ruleForm.lockTime" :min="1" controls-position="right" placeholder="请输入" :disabled="ruleForm.lockType!==1"/>
                <span style="font-size: 14px">小时</span>
              </el-col>
            </div>
            <div class="lockType">
              <el-col :span="6" prop="">
                <el-radio :label="2">方式 <b>N</b> 无需锁单</el-radio>
              </el-col>
            </div>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="意向金" prop="deposit">
          <el-col :span="4">
            <el-input v-model="ruleForm.deposit"/>
          </el-col>
          <el-col :span="2" prop="quantity">&nbsp;&nbsp;&nbsp;&nbsp;数量</el-col>
          <el-col :span="4">
            <el-input v-model="ruleForm.quantity"/>
          </el-col>
        </el-form-item>

        <el-form-item label="预售协议" prop="preProtocolId">
          <el-col :span="8">
            <el-select v-model="ruleForm.preProtocolId" placeholder="请选择">
              <el-option v-for="item in preSaleProtocolList" :key="item.id" :label="item.name" :value="item.id"/>
            </el-select>
          </el-col>
          <el-col :span="2" prop="lockProtocolId">锁单协议</el-col>
          <el-col :span="6">
            <el-select v-model="ruleForm.lockProtocolId" placeholder="请选择">
              <el-option v-for="item in lockProtocolList" :key="item.id" :label="item.name" :value="item.id"/>
            </el-select>
          </el-col>
        </el-form-item>

        <el-form-item label="其它">
          <el-col :span="3">
            <el-checkbox v-model="ruleForm.configDetail" :true-label="1" :false-label="0">配置明细</el-checkbox>
          </el-col>
          <el-col :span="3">
            <el-checkbox v-model="ruleForm.shopCreateOrder" :true-label="1" :false-label="0">门店创建</el-checkbox>
          </el-col>
          <el-col :span="2">
            <el-checkbox v-model="ruleForm.appTestDriver" :true-label="1" :false-label="0">试驾</el-checkbox>
          </el-col>
          <el-col :span="2">
            <el-checkbox v-model="ruleForm.buyLimit" :true-label="1" :false-label="0">限购</el-checkbox>
          </el-col>
          <el-col :span="2">
            <el-input v-model="ruleForm.quantityLimit" :disabled="ruleForm.buyLimit !== 1 "></el-input>
          </el-col>
          <el-col :span="4.8">
            &nbsp;&nbsp;<el-checkbox v-model="ruleForm.status" :true-label="1" :false-label="0" style="color:red">开启预售,顺序为</el-checkbox>&nbsp;
          </el-col>
          <el-col :span="2">
            <el-input v-model="ruleForm.sortNum"></el-input>
          </el-col>
        </el-form-item>

        <el-form-item label="首期">
          <el-col :span="5">
            <el-checkbox v-model="ruleForm.firstModel" :true-label="1" :false-label="0" style="color:red">是否首期，图片URL</el-checkbox>
          </el-col>
          <el-col :span="10">
            <el-input v-model="ruleForm.firstModelImg" :disabled="ruleForm.firstModel===0" style="margin-left: 10px" placeholder="链接"></el-input>
          </el-col>
        </el-form-item>
        <el-form-item label="分享">
          <el-col :span="5">
            <el-input v-model="ruleForm.shareText" placeholder="分享文字"></el-input>
          </el-col>
          <el-col :span="10">
            <el-input v-model="ruleForm.shareImg" placeholder="分享图链接" style="margin-left: 10px"></el-input>
          </el-col>
        </el-form-item>

        <el-form-item label="Logo" prop="logoImg">
          <el-input v-model="ruleForm.logoImg" placeholder="url" style="width: 600px;"/>
        </el-form-item>

        <el-form-item :label="'车款亮点'+(index+1)" v-for="(hl ,index) in ruleForm.highlightArray">
          <el-col :span="5">
            <el-input v-model="hl.name"/>
          </el-col>
          &nbsp;&nbsp;&nbsp;
          <el-col :span="5">
            <el-input v-model="hl.value"/>
          </el-col>
        </el-form-item>

        <el-form-item label="车型配置" v-if="selectModelRef && selectModelRef.types && selectModelRef.types.length > 0">
          <el-row v-for=" (type,index) in ruleForm.configTypes" style="width: 100%;display: flex;margin-bottom: 4px;">
            <el-col :span="2">
              {{ ruleForm.configTypes[index] && ruleForm.configTypes[index].type.modeltype }}
            </el-col>
            <el-col :span="8">
              <el-input v-model="ruleForm.configTypes[index].highlight" :autosize="{ minRows: 1, maxRows: 5}" type="textarea" style="width: 100%"/>
            </el-col>
            &nbsp;&nbsp;预览图&nbsp;&nbsp;
            <el-col :span="8">
              <el-input v-model="ruleForm.configTypes[index].previewImg"/>
            </el-col>
          </el-row>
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
  padding-top: 5px;
  width: 100%;
  display: flex;
  flex-direction: row;
}

.el-form-item--default {
  margin-bottom: 5px;
}
</style>
