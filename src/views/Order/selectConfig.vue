<script>
import {ref, reactive} from 'vue'
import {getSaleConfig, updateOrderConfig} from '@/api/order'
import {Constants} from '@/api/Constants'

export default {
  props: ['showDialog', 'order'],
  emits: ['update:showDialog', 'refresh'],


  setup(props, {emit}) {
    const title = ref('修改配置')

    const selectSaleRef = ref({model: {}})
    const selectSaleTypeRef = ref(null)

    const ruleFormRef = ref(null)
    const ruleForm = ref({
      checkboxOptions: [],
      radioOptions: {},
    })

    const rules = reactive({})
    const preConfig = ref({})
    const configList = ref([])


    const selectPackage = () => {
      ruleForm.value.package1 = preConfig.value.package1 === 0
      ruleForm.value.package2 = preConfig.value.package2 === 0
      ruleForm.value.package3 = preConfig.value.package3 === 0
      if (ruleForm.value.motorcycleType === "Pro") {
        ruleForm.value.package3 = false
      }
      ruleForm.value.motorcycleConfig = '阵列式圆形排气'
    }


    const submitForm = (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {

          ruleForm.value.modelOptions = [];
          for (const option of selectSaleRef.value.model.options) {
            if (ruleForm.value.checkboxOptions.includes(option.id)) {
              option.select = true;
              ruleForm.value.modelOptions.push(option)
            }
            if (ruleForm.value.radioOptions[option.name] === option.id) {
              option.select = true;
              ruleForm.value.modelOptions.push(option)
            }
          }

          const {message} = await updateOrderConfig({
            id: props.order.id,
            preSaleTypeId: ruleForm.value.preSaleTypeId,
            modelOptions: ruleForm.value.modelOptions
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
      ruleForm.value.preSaleTypeId = null
      selectSaleRef.value = null
      props.order = null
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const selectSaleTypeId = (id) => {
      for (const configType of selectSaleRef.value.configTypes) {
        if (configType.id === id) {
          selectSaleTypeRef.value = configType
          break;
        }
      }

      ruleForm.value.checkboxOptions = []
      ruleForm.value.radioOptions = {}
      for (const option of selectSaleRef.value.model.options) {
        if (!showOption(option)) continue
        if (option.selectType === 2 && option.include === 1) { //多选 包含
          ruleForm.value.checkboxOptions.push(option.id)
        }
        if (option.selectType === 1) { //单选
          ruleForm.value.radioOptions[option.name] = option.id
        }
      }
    }

    const getPackageDescription = (option) => {
      if (option == null) return "";
      if (option.price === 0) {
        return option.value;
      } else {
        return option.value  ;
      }
    }

    const showOption = (option) => {
      if (!selectSaleTypeRef.value) {
        return false;
      }
      const typeIds = JSON.parse(option.mcSeriesModelTypeIds)
      return typeIds.includes(selectSaleTypeRef.value.mcSeriesModelTypeId + "")
    }


    const beforeDialogOpen = async () => {
      const order = props.order
      const {data} = await getSaleConfig({id: order.preSaleId})
      selectSaleRef.value = data
      ruleForm.value.preSaleTypeId = order.preSaleTypeId
      selectSaleTypeId(order.preSaleTypeId)
      const optionMap = JSON.parse(order.optionPackage);
      for (const key in optionMap) {
        const options = optionMap[key]
        if (options[0].selectType === 1) {
          ruleForm.value.radioOptions[key] = options[0].id
        } else {
          for (const option of options) {
            ruleForm.value.checkboxOptions.push(option.id)
          }
        }
      }

    }


    return {
      handleClose,
      title,
      selectSaleRef,
      selectSaleTypeRef,
      ruleFormRef,
      ruleForm,
      preConfig,
      submitForm,
      resetForm,
      rules,
      selectPackage,
      beforeDialogOpen,
      showOption,
      Constants,
      getPackageDescription,
      selectSaleTypeId,
    }
  },
}


</script>
<template>
  <div>


    <el-dialog v-model="showDialog" :title="title" width="50%" :before-close="handleClose" :fullscreen="false" :closeOnClickModal="false" @opened="beforeDialogOpen">
      <div class="elForm">
        <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>

          <el-form-item label="订车用户">
            {{ order.username }} &nbsp;&nbsp; {{ order.phone }} &nbsp;&nbsp; {{ order.idCard }}
          </el-form-item>

          <el-form-item label="车型">
            {{ selectSaleRef.model.seriesModel }}&nbsp;&nbsp;&nbsp;&nbsp;
            <el-select v-if="selectSaleRef && selectSaleRef.configTypes" v-model="ruleForm.preSaleTypeId" prop="preSaleTypeId" placeholder="请选择" clearable filterable @change="selectSaleTypeId($event)" class="custom-input">
              <el-option v-for="configType in selectSaleRef.configTypes" :value="configType.id" :label="configType.type.modeltype"/>
            </el-select>
          </el-form-item>

          <el-form-item :label="name" v-for="(options , name) in selectSaleRef.model.optionsMap" v-if="selectSaleTypeRef">
            <el-radio-group v-model="ruleForm.radioOptions[name]">
              <div v-for="option in options">
                <el-radio v-if="option.selectType === 1  && showOption(option)" :label="option.id">{{ getPackageDescription(option) }}
                  <text v-if="option.price <= 0"></text>
                  <text v-else-if="option.include === 1" style=" color: #AAAAAA">
                    <text style="text-decoration: line-through; text-decoration-color: #AAAAAA;">{{ '（+￥' + option.price + '）' }}</text>
                    限时免费
                  </text>
                  <text v-else-if="option.include !== 1" style="color: #AAAAAA" >{{ '（+￥' + option.price + '）' }}</text>
                  &nbsp;&nbsp;&nbsp;&nbsp;
                </el-radio>
              </div>
            </el-radio-group>
            <el-checkbox-group v-model="ruleForm.checkboxOptions">
              <div v-for="option in options">
                <el-checkbox v-if="option.selectType === 2 && showOption(option)" :label="option.id" :disabled="option.include === 1">
                  {{ getPackageDescription(option) }}
                  <text v-if="option.price <= 0"></text>
                  <text v-else-if="option.include === 1" style=" color: #AAAAAA">
                    <text style="text-decoration: line-through; text-decoration-color: #AAAAAA;">{{ '（+￥' + option.price + '）' }}</text>
                    限时免费
                  </text>
                  <text v-else-if="option.include !== 1" style="color: #AAAAAA">{{ '（+￥' + option.price + '）' }}</text>
                  &nbsp;&nbsp;&nbsp;&nbsp;
                </el-checkbox>
              </div>
            </el-checkbox-group>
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
