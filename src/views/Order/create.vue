<script>
import {nextTick, reactive, ref} from 'vue'
import {allCurrentSale, createOrder, getAdvisorList} from '@/api/order'
import {Constants} from '@/api/Constants'
import {shop} from '../../utils/auth'
import {View} from "@element-plus/icons-vue";


export default {
  components: {View},
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],


  setup: function (props, {emit}) {
    const title = ref('创建订单')
    const allSaleRef = ref(null)
    const selectSaleRef = ref({model: {}})
    const selectSaleTypeRef = ref(null)
    const ruleFormRef = ref(null)
    const ruleForm = ref({
      username: null,
      idCard: null,
      advisorId: null,
      phone: null,
      captcha: null,
      deposit: null,
      checkboxOptions: [],
      radioOptions: {},
    })
    const validateMotorcycleSeries = () => {
      return selectSaleRef.value.preSaleStatus === 1 // 后台创建字段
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
      return Number(ruleForm.value.deposit) >= 1 && Number(ruleForm.value.deposit) <= 10000
    }

    const rules = reactive({
      username: [{required: true, message: '请填写用户姓名', trigger: 'blur'}, {max: 10, message: '用户姓名至多10个字符', trigger: 'blur'}],
      phone: [{required: true, message: '请填手机号', trigger: 'blur'}, {min: 10, max: 11, message: '手机号格式错误，请校验', trigger: 'blur'}],
      deposit: [{required: true, message: '请填写金额', trigger: 'blur'}, {validator: validateAmount, message: '金额最小1元，最大10000元', trigger: 'blur'}],
      // captcha: [{required: true, message: '请输入验证码', trigger: 'blur'}, {min: 6, max: 6, message: '验证码错误', trigger: 'blur'}],
      idCard: [{required: true, message: '请填写证件号', trigger: 'blur'}, {message: '身份证格式错误，请校验', validator: validateIDCard, trigger: 'blur'}],
      preSaleId: [{required: true, message: '该车型暂时无法创建订单', trigger: 'change'}, {validator: validateMotorcycleSeries, trigger: 'change'}],
    })

    const loading = ref(false)
    const sendCodeTimeOut = ref()
    const advisorList = ref([])

    const validate = (formEl, calback) => {
      formEl.validate(async (valid) => {
        if (!valid) return

        if (!ruleForm.value.preSaleId) {
          ElMessage.error("请选择车系")
          return
        }

        if (!ruleForm.value.preSaleTypeId) {
          ElMessage.error("请选择车型")
          return
        }

        if (selectSaleRef.value.status !== 1) {
          ElMessage.error("该车型暂时无法创建订单!")
          return
        }

        await calback()
      })
    }

    const submitForm = (formEl) => {
      if (selectSaleRef.value.shopCreateOrder !== 1) {
        ElMessage.error("暂不允许创建该车型的预售订单")
        setTimeout(() => {
          selectSaleRef.value = {}
        }, 1000)
      }

      if (!formEl) return
      validate(formEl, async () => {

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

    const beforeDialogOpen = async () => {
      await selectAdvisor()
    }

    const selectSaleId = (id) => {
      for (const model of allSaleRef.value) {
        if (model.id === id) {
          selectSaleRef.value = model
          selectSaleTypeRef.value = null
          ruleForm.value.preSaleTypeId = null
          break;
        }
      }
      ruleForm.value.checkboxOptions = []
      ruleForm.value.radioOptions = {}

      if (selectSaleRef.value.shopCreateOrder !== 1) {
        ElMessage.error("预售不允许门店创建订单")
        setTimeout(() => {
          selectSaleRef.value = {}
        }, 1000)
      }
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
        return option.value;
        //return option.value + "（￥" + option.price + "）";
      }
    }

    const showOption = (option) => {
      if (!selectSaleTypeRef.value) {
        return false;
      }
      const typeIds = JSON.parse(option.mcSeriesModelTypeIds)
      return typeIds.includes(selectSaleTypeRef.value.mcSeriesModelTypeId + "")
    }

    {//获取所有的 model
      nextTick(async () => {
        const {data} = await allCurrentSale();
        console.log("allCurrentSale", data)
        allSaleRef.value = data
      })
    }

    return {
      handleClose,
      title,
      allSaleRef,
      selectSaleRef,
      selectSaleTypeRef,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      beforeDialogOpen,
      selectAdvisor,
      getPackageDescription,
      showOption,
      Constants,
      loading,
      sendCodeTimeOut,
      advisorList,
      selectSaleId,
      selectSaleTypeId,
    }
  },
}


</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="850px" :before-close="handleClose" :fullscreen="false" :closeOnClickModal="false" @opened="beforeDialogOpen">
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" label-width="130px" status-icon>

        <el-form-item label="车型">
          <el-select v-model="ruleForm.preSaleId" prop="preSaleId" placeholder="请选择" @change="selectSaleId($event)" class="custom-input">
            <view v-for="sale in allSaleRef">
              <el-option :value="sale.id" :label="sale.model.seriesModel" v-if="sale.shopCreateOrder === 1"/>
            </view>
          </el-select>
          <el-select v-if="selectSaleRef.configTypes" v-model="ruleForm.preSaleTypeId" prop="preSaleTypeId" placeholder="请选择" clearable filterable @change="selectSaleTypeId($event)" class="custom-input">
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
                <text v-else-if="option.include !== 1" style="color: #AAAAAA">{{ '（+￥' + option.price + '）' }}</text>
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
  margin-left: 10px;
  margin-right: 5px;
  margin-bottom: 5px;
}

</style>
