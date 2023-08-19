<script>
import {ref, reactive} from 'vue'
import {getAdvisorList, createOrder, allCurrentSale, sendVcode} from '@/api/order'
import {Constants} from '@/api/Constants'
import {shop} from '../../utils/auth'

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],


  setup: function (props, {emit}) {
    const title = ref('创建订单')
    const ruleFormRef = ref(null)
    const ruleForm = ref({
      preSaleId: null,
      username: null,
      idCard: null,
      advisorId: null,
      phone: null,
      captcha: null,
      motorcycleSeries: null,
      motorcycleType: null,
      motorcycleColor: null,
      motorcycleConfig: null,
      package4: null,
      package3: null,
      package2: null,
      package1: null,
      deposit: null,
    })
    const validateMotorcycleSeries = () => {
      // 7.	校验预售状态，必须有对应车型，开启的，在预售时间范围内，有库存，允许门店创建的的预售（错误提示：该车型暂时无法创建订单）
      for (const c of configList) {
        if (c.motorcycleSeries === ruleForm.value.motorcycleSeries) {
          return (c.preSaleStatus === 1) // 后台创建字段
        }
      }
      return false
    }
    const validateIDCard = (v) => {
      // const idCardRegex = /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}([0-9Xx])$/;
      // return idCardRegex.test(ruleForm.value.idCard)
      return validateIDCardFun(ruleForm.value.idCard)
    }

    const validateIDCardFun = (idCard) => {
      // 验证长度
      if (idCard.length !== 18) {
        return false;
      }

      // 验证地区码
      var regionCode = idCard.substring(0, 6);
      // TODO: 根据实际需求添加地区码验证逻辑

      // 验证出生日期码
      var birthdayCode = idCard.substring(6, 14);
      var year = parseInt(birthdayCode.substring(0, 4));
      var month = parseInt(birthdayCode.substring(4, 6));
      var day = parseInt(birthdayCode.substring(6, 8));

      // 验证年份
      var currentYear = new Date().getFullYear();
      if (year < 1930 || year > currentYear) {
        return false;
      }

      // 验证月份
      if (month < 1 || month > 12) {
        return false;
      }

      // 验证日期
      var maxDay;
      if ([1, 3, 5, 7, 8, 10, 12].includes(month)) {
        maxDay = 31;
      } else if ([4, 6, 9, 11].includes(month)) {
        maxDay = 30;
      } else { // 处理二月份的情况
        if ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0) {
          maxDay = 29; // 闰年二月29天
        } else {
          maxDay = 28; // 平年二月28天
        }
      }
      if (day < 1 || day > maxDay) {
        return false;
      }

      // 验证顺序码
      var val = idCard
      {
        var p = /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/;
        var factor = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
        var parity = [1, 0, 'X', 9, 8, 7, 6, 5, 4, 3, 2];
        var code = val.substring(17);
        if (p.test(val)) {
          var sum = 0;
          for (var i = 0; i < 17; i++) {
            sum += val[i] * factor[i];
          }
          if (parity[sum % 11] == code.toUpperCase()) {
            return true;
          }
        }
        return false;
      }
    }


    const validateAmount = () => {
      return Number(ruleForm.value.deposit) >= 0 && Number(ruleForm.value.deposit) <= 10000
    }

    const rules = reactive({
      username: [{required: true, message: '请填写用户姓名', trigger: 'blur'}, {max: 10, message: '用户姓名至多10个字符', trigger: 'blur'}],
      phone: [{required: true, message: '请填手机号', trigger: 'blur'}, {min: 10, max: 11, message: '手机号格式错误，请校验', trigger: 'blur'}],
      deposit: [{required: false, message: '请填写金额', trigger: 'blur'}, {validator: validateAmount, message: '金额不能大于10000', trigger: 'blur'}],
      // captcha: [{required: true, message: '请输入验证码', trigger: 'blur'}, {min: 6, max: 6, message: '验证码错误', trigger: 'blur'}],
      idCard: [{required: true, message: '请填写证件号', trigger: 'blur'}, {message: '身份证格式错误，请校验', validator: validateIDCard, trigger: 'blur'}],
      motorcycleSeries: [{required: true, message: '该车型暂时无法创建订单', trigger: 'change'}, {validator: validateMotorcycleSeries, trigger: 'change'}],
      motorcycleColor: [{required: true, message: '请选择颜色', trigger: 'change'},],
    })


    const loading = ref(false)
    const sendCodeTimeOut = ref()
    const advisorList = ref([])
    const configList = ref([])
    const preConfig = ref({})
    const motorcycleSeriesList = ref([])
    const motorcycleTypeList = ref([])
    const motorcycleColorList = ref([])
    const motorcycleConfigList = ref([])

    const validate = (formEl, calback) => {
      formEl.validate(async (valid) => {
        if (!valid) return

        if (!ruleForm.value.motorcycleSeries) {
          ElMessage.error("请选择车系")
          return
        }
        if (ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
          if (!ruleForm.value.motorcycleType) {
            ElMessage.error("请选择车型")
            return
          }
          if (!ruleForm.value.motorcycleConfig) {
            ElMessage.error("请选择配置")
            return
          }
        }


        if (preConfig.value.status !== 1) {
          ElMessage.error("该车型暂时无法创建订单!")
          return
        }


        await calback()
      })
    }

    const submitForm = (formEl) => {
      if (!formEl) return
      validate(formEl, async () => {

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
          console.log("ruleForm.value.package1", ruleForm.value.package1)
          console.log("ruleForm.value.package2", ruleForm.value.package2)
          console.log("ruleForm.value.package3", ruleForm.value.package3)
          console.log("ruleForm.value.package4", ruleForm.value.package4)
        }

        ruleForm.value.preSaleId = preConfig.value.id

        const {message} = await createOrder({...ruleForm.value})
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

    const selectAdvisor = async () => {
      ruleForm.value.advisorId = null
      const {data} = await getAdvisorList({
        shopId: shop().id
      })
      advisorList.value = []
      for (const d of data) {
        if (d.employed === 1) {//过滤在职
          advisorList.value.push(d)
        }
      }
    }

    const selectConfig = async () => {
      const {data} = await allCurrentSale()
      configList.value = data
      const enableCreateOrder = (ms) => {
        for (const c of configList.value) {
          if (c.motorcycleSeries === ms) {
            return c.shopCreateOrder === 1
          }
        }
      }
      ruleForm.value.motorcycleSeries = null
      motorcycleSeriesList.value = []
      //1.0的门店只能创建金吉拉450的订单
      // 2.0的门店可以创建金吉拉450和黑旗500的订单
      // 1.0的门店创建订单页面，下拉框不让选黑旗500就行了
      if (shop().level === 1) {
        if (enableCreateOrder(Constants.MotorcycleSeries_JJL450)) {
          motorcycleSeriesList.value.push(Constants.MotorcycleSeries_JJL450)
          ruleForm.value.motorcycleSeries = Constants.MotorcycleSeries_JJL450
        }
        if (enableCreateOrder(Constants.MotorcycleSeries_NPL450)) {
          motorcycleSeriesList.value.push(Constants.MotorcycleSeries_NPL450)
          ruleForm.value.motorcycleSeries = Constants.MotorcycleSeries_NPL450
        }
      } else if (shop().level === 2) {
        if (enableCreateOrder(Constants.MotorcycleSeries_HQ500)) {
          motorcycleSeriesList.value.push(Constants.MotorcycleSeries_HQ500)
          ruleForm.value.motorcycleSeries = Constants.MotorcycleSeries_HQ500
        }
        if (enableCreateOrder(Constants.MotorcycleSeries_JJL450)) {
          motorcycleSeriesList.value.push(Constants.MotorcycleSeries_JJL450)
          ruleForm.value.motorcycleSeries = Constants.MotorcycleSeries_JJL450
        }
        if (enableCreateOrder(Constants.MotorcycleSeries_NPL450)) {
          motorcycleSeriesList.value.push(Constants.MotorcycleSeries_NPL450)
          ruleForm.value.motorcycleSeries = Constants.MotorcycleSeries_NPL450
        }
      }
      selectMotorcycleSeries()
    }

    const selectMotorcycleSeries = () => {
      motorcycleTypeList.value = null
      motorcycleColorList.value = null
      motorcycleConfigList.value = null
      ruleForm.value.motorcycleColor = null
      ruleForm.value.motorcycleType = null
      ruleForm.value.motorcycleConfig = null
      if (ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
        motorcycleTypeList.value = ["Pro", "Ultra"]
        motorcycleColorList.value = ["曜夜黑", "辰曦金", "星霁灰", "驭光蓝"]
        motorcycleConfigList.value = ["阵列式圆形排气", "一体式矩形排气"]
        ruleForm.value.motorcycleType = "Ultra"
        ruleForm.value.motorcycleColor = "曜夜黑"
        ruleForm.value.motorcycleConfig = "阵列式圆形排气"
      }

      if (ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_JJL450) {
        motorcycleColorList.value = ["玄夜黑", "月影白", "星空灰", "魂动红", "南星蓝"]
        ruleForm.value.motorcycleColor = "玄夜黑"
        ruleForm.value.motorcycleType = null
        ruleForm.value.motorcycleConfig = null
      }
      if (ruleForm.value.motorcycleSeries === Constants.MotorcycleSeries_NPL450) {
        motorcycleColorList.value = ["玄夜黑", "月影白", "星空灰", "魂动红", "南星蓝"]
        ruleForm.value.motorcycleColor = "玄夜黑"
        ruleForm.value.motorcycleType = null
        ruleForm.value.motorcycleConfig = null
      }
      selectmotorcycleType()

    }

    const selectmotorcycleType = () => {
      ruleForm.value.motorcycleConfig = "阵列式圆形排气"
      if (ruleForm.value.motorcycleType === "Pro") {
        motorcycleConfigList.value = ["阵列式圆形排气"]
      } else if (ruleForm.value.motorcycleType === "Ultra") {
        motorcycleConfigList.value = ["阵列式圆形排气", "一体式矩形排气"]
      } else {
        motorcycleConfigList.value = null
      }
      selectPackage()
    }

    const selectPackage = () => {
      ruleForm.value.package1 = false
      ruleForm.value.package2 = false
      ruleForm.value.package3 = false
      ruleForm.value.package4 = false

      for (const c of configList.value) {
        if (c.motorcycleSeries === ruleForm.value.motorcycleSeries) {
          preConfig.value = c;
          ruleForm.value.package1 = preConfig.value.package1 === 0
          ruleForm.value.package2 = preConfig.value.package2 === 0
          ruleForm.value.package3 = preConfig.value.package3 === 0
          if (ruleForm.value.motorcycleType === "Pro"){
            ruleForm.value.package3 = false
          }
          break
        }
      }
    }

    const beforeDialogOpen = async () => {
      await selectAdvisor()
      await selectConfig()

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
      selectMotorcycleSeries,
      selectmotorcycleType,
      Constants,
      loading,
      sendCodeTimeOut,
      advisorList,
      configList,
      preConfig,
      motorcycleSeriesList,
      motorcycleTypeList,
      motorcycleColorList,
      motorcycleConfigList,
    }
  },
}


</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="850px" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="130px" status-icon>
        <el-form-item label="车型">
          <el-select v-model="ruleForm.motorcycleSeries" prop="motorcycleSeries" placeholder="请选择" clearable filterable @change="selectMotorcycleSeries" class="custom-input">
            <el-option v-for="item in motorcycleSeriesList" :label="item" :value="item"/>
          </el-select>
          <el-select v-if="motorcycleTypeList" v-model="ruleForm.motorcycleType" prop="motorcycleType" placeholder="请选择" clearable filterable @change="selectmotorcycleType" class="custom-input">
            <el-option v-for="item in motorcycleTypeList" :label="item" :value="item"/>
          </el-select>
          <el-select v-if="motorcycleConfigList" v-model="ruleForm.motorcycleConfig" prop="motorcycleConfig" placeholder="请选择" clearable filterable class="custom-input">
            <el-option v-for="item in motorcycleConfigList" :label="item" :value="item"/>
          </el-select>
        </el-form-item>
        <el-form-item v-if="motorcycleColorList" label="颜色" prop="motorcycleColor">
          <el-select v-model="ruleForm.motorcycleColor" prop="motorcycleColor" placeholder="请选择" clearable filterable class="custom-input">
            <el-option v-for="item in motorcycleColorList" :label="item" :value="item"/>
          </el-select>
        </el-form-item>
        <el-form-item label="选装包" v-if="ruleForm.motorcycleSeries === Constants.MotorcycleSeries_HQ500">

          <el-checkbox v-if="preConfig.package1 > 0" v-model="ruleForm.package1" prop="package1">Brembo品牌前制动系统（+￥{{ preConfig.package1 }}）</el-checkbox>
          <el-checkbox v-if="preConfig.package1 === 0" v-model="ruleForm.package1" prop="package1" disabled>Brembo品牌前制动系统</el-checkbox>

          <el-checkbox v-if="ruleForm.motorcycleType === 'Ultra' && preConfig.package3 > 0" v-model="ruleForm.package3" prop="package3">自适应电子可调悬挂系统（+￥{{ preConfig.package3 }}）</el-checkbox>
          <el-checkbox v-if="ruleForm.motorcycleType === 'Ultra' && preConfig.package3 === 0" v-model="ruleForm.package3" prop="package3" disabled>自适应电子可调悬挂系统）</el-checkbox>

          <el-checkbox v-if="preConfig.package2 > 0" v-model="ruleForm.package2" prop="package2">定速巡航系统（+￥{{ preConfig.package2 }}）</el-checkbox>
          <el-checkbox v-if="preConfig.package2 === 0" v-model="ruleForm.package2" prop="package2" disabled>定速巡航系统</el-checkbox>

        </el-form-item>
        <el-form-item label="已收意向金" prop="deposit">
          <el-input v-model="ruleForm.deposit" class="custom-input"></el-input>
        </el-form-item>
        <el-form-item label="服务顾问" prop="advisorId">
          <el-select v-model="ruleForm.advisorId" placeholder="请选择" clearable filterable class="custom-input">
            <el-option v-for="item in advisorList" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="订车用户姓名" prop="username">
          <el-input v-model="ruleForm.username" class="custom-input"></el-input>
        </el-form-item>
        <el-form-item label="用户身份证" prop="idCard">
          <el-input v-model="ruleForm.idCard" class="custom-input"></el-input>
        </el-form-item>
        <el-form-item label="用户手机号" prop="phone">
          <el-input v-model="ruleForm.phone" class="custom-input"></el-input>
        </el-form-item>
        <el-form-item v-if="false" label="验证码" prop="captcha">
          <el-input v-model="ruleForm.captcha" class="custom-input"></el-input>
        </el-form-item>
        <div style="color: red;line-height: 2em">*请填写订车用户微信绑定的手机号，订单创建后，请联系客户登录【奔达摩托微信小程序】，确认配置并锁单。<br>
          若用户未登录微信小程序查看订单，则订单无效，亦不会自动锁单。
        </div>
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
