<script>
import {ref, reactive} from 'vue'
import {allCurrentSale, getSaleConfig, updateOrderConfig} from '@/api/order'
import {Constants} from '@/api/Constants'
import {shop} from "@/utils/auth";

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

          if (
              ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_JJL450 ||
              ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_NPL450
          ) {
            ruleForm.value.package1 = -1
            ruleForm.value.package2 = -1
            ruleForm.value.package3 = -1
            ruleForm.value.package4 = -1
            ruleForm.value.motorcycleType = null
            ruleForm.value.motorcycleConfig = null
          }

          if (ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
            ruleForm.value.package1 = ruleForm.value.package1 === true ? preConfig.value.package1 : -1
            ruleForm.value.package2 = ruleForm.value.package2 === true ? preConfig.value.package2 : -1
            ruleForm.value.package3 = ruleForm.value.package3 === true ? preConfig.value.package3 : -1
            ruleForm.value.package4 = ruleForm.value.motorcycleColor === "驭光蓝" ? preConfig.value.package4 : -1
          }

          const {message} = await updateOrderConfig({
            id: props.order.id,
            motorcycleType: ruleForm.value.motorcycleType,
            motorcycleColor: ruleForm.value.motorcycleColor,
            motorcycleConfig: ruleForm.value.motorcycleConfig,
            package1: ruleForm.value.package1,
            package2: ruleForm.value.package2,
            package3: ruleForm.value.package3,
            package4: ruleForm.value.package4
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
    const beforeDialogOpen = async () => {
      const order = props.order
      title.value = "修改配置 " + order.motorcycleSeries
      ruleForm.value.motorcycleColor = order.motorcycleColor
      ruleForm.value.motorcycleConfig = order.motorcycleConfig
      ruleForm.value.motorcycleSeries = order.motorcycleSeries
      ruleForm.value.motorcycleType = order.motorcycleType

      const {data} = await getSaleConfig({id:order.preSaleId})
      preConfig.value = data
      // configList.value = data
      // for (const c of configList.value) {
      //   if (c.motorcycleSeries === ruleForm.value.motorcycleSeries) {
      //     preConfig.value = c;
      //     break
      //   }
      // }
      ruleForm.value.package1 = order.package1 >= 0
      ruleForm.value.package2 = order.package2 >= 0
      ruleForm.value.package3 = order.package3 >= 0
      ruleForm.value.package4 = order.package4 >= 0

    }
    return {
      handleClose,
      title,
      ruleFormRef,
      ruleForm,
      preConfig,
      submitForm,
      resetForm,
      rules,
      selectPackage,
      beforeDialogOpen,
      Constants
    }
  },
}


</script>
<template>
  <div>


    <el-dialog v-model="showDialog" :title="title" width="50%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
      <div class="elForm" v-if="ruleForm.motorcycleSeries === Constants.MotorcycleSeries_HQ500">
        <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="80px" status-icon>
          <el-form-item label="版本" prop="motorcycleType">
            <el-radio-group v-model="ruleForm.motorcycleType" @change="selectPackage">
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
          <el-form-item label="选装包">

            <el-checkbox v-if="preConfig.package1 > 0" v-model="ruleForm.package1" prop="package1">Brembo品牌前制动系统（+￥{{ preConfig.package1 }}）</el-checkbox>
            <el-checkbox v-if="preConfig.package1 === 0" v-model="ruleForm.package1" prop="package1" disabled>Brembo品牌前制动系统</el-checkbox>

            <el-checkbox v-if="ruleForm.motorcycleType === 'Ultra' && preConfig.package3 > 0" v-model="ruleForm.package3" prop="package3">自适应电子可调悬挂系统（+￥{{ preConfig.package3 }}）</el-checkbox>
            <el-checkbox v-if="ruleForm.motorcycleType === 'Ultra' && preConfig.package3 === 0" v-model="ruleForm.package3" prop="package3" disabled>自适应电子可调悬挂系统）</el-checkbox>

            <el-checkbox v-if="preConfig.package2 > 0" v-model="ruleForm.package2" prop="package2">定速巡航系统（+￥{{ preConfig.package2 }}）</el-checkbox>
            <el-checkbox v-if="preConfig.package2 === 0" v-model="ruleForm.package2" prop="package2" disabled>定速巡航系统</el-checkbox>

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
