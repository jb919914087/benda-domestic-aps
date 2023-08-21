<script>
import {ref, reactive, nextTick} from 'vue'
import {allCurrentSale, getSaleConfig, updateOrderConfig} from '@/api/order'
import {Constants} from '@/api/Constants'
import {shop} from "@/utils/auth";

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
          console.log('selectSaleTypeId', selectSaleTypeRef.value)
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
        return option.value + "（￥" + option.price + "）";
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
      //单选按钮 复制
      const optionMap = JSON.parse(order.optionPackage);
      for (const key in ruleForm.value.radioOptions) {
        ruleForm.value.radioOptions[key] = optionMap[key][0].id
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


    <el-dialog v-model="showDialog" :title="title" width="50%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
      <div class="elForm">
        <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>

          <el-form-item label="订车用户">
            {{ order.username }} &nbsp;&nbsp; {{ order.phone }} &nbsp;&nbsp; {{ order.idCard }}
          </el-form-item>

          <el-form-item label="车型">
            {{ selectSaleRef.model.seriesModel }}
            <el-select v-if="selectSaleRef.configTypes" v-model="ruleForm.preSaleTypeId" prop="preSaleTypeId" placeholder="请选择" clearable filterable @change="selectSaleTypeId($event)" class="custom-input">
              <el-option v-for="configType in selectSaleRef.configTypes" :value="configType.id" :label="configType.type.modeltype"/>
            </el-select>
          </el-form-item>

          <el-form-item :label="name" v-for="(options , name) in selectSaleRef.model.optionsMap" v-if="selectSaleTypeRef">
            <el-radio-group v-model="ruleForm.radioOptions[name]">
              <div v-for="option in options">
                <el-radio v-if="option.selectType === 1  && showOption(option)" :label="option.id">{{ getPackageDescription(option) }}&nbsp;&nbsp;&nbsp;&nbsp;</el-radio>
              </div>
            </el-radio-group>
            <el-checkbox-group v-model="ruleForm.checkboxOptions">
              <div v-for="option in options">
                <el-checkbox v-if="option.selectType === 2 && showOption(option)" :label="option.id" :disabled="option.include === 1">{{ getPackageDescription(option) }}</el-checkbox>
              </div>
            </el-checkbox-group>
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
      <div class="elForm" v-if="ruleForm.motorcycleSeries === Constants.MotorcycleSeries_NPL450">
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
