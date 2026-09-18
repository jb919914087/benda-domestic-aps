<script setup>
import md5 from 'md5'
import {login, sendVcode} from '@/api/login'
import {ref, reactive, nextTick} from 'vue';
import {useRouter} from 'vue-router'
import {setToken} from '@/utils/auth'
import {autologin} from "@/utils";

localStorage.removeItem("loginShop")
localStorage.removeItem("userInfo")
localStorage.removeItem("shopIds")
localStorage.removeItem("permissions")
localStorage.removeItem("indms")
localStorage.removeItem("adminToken")

const canLogin = ref(false)
const ruleFormRef = ref()
const loginForm = reactive({
  activeTab: 'accountLogin',
  username: 'admin',
  password: '123456',
})
const validatePassword = (rule, value, callback) => {
  if (value.length < 6) {
    callback(new Error('密码长度不得少于6位'))
  } else {
    callback()
  }
}
const loginRules = reactive({
  username: [{required: true, trigger: 'blur', message: '请输入用户名'}],
  password: [{required: true, trigger: 'blur', validator: validatePassword}]
})

const sendCodeTimeOut = ref()
const rulePhoneFormRef = ref()
const loginPhoneForm = reactive({
  phone: '',
  code: ''
})
const loginPhoneRules = reactive({
  phone: [{required: true, trigger: 'blur', message: '请输入手机号码'}],
  code: [{required: false, trigger: 'blur', message: '请输入验证码'}]
})

const password = ref(null)
const loading = ref(false)
let passwordType = ref('password')
const router = useRouter()


const showPwd = () => {
  if (passwordType.value === 'password') {
    passwordType.value = ''
  } else {
    passwordType.value = 'password'
  }
  nextTick(() => {
    password.value.focus()
  })
}
const handleLogin = (formEl) => {
  formEl.validate(async valid => {
    if (valid) {
      // 登录逻辑
      const {data} = await login({
        username: loginForm.username,
        password: md5(loginForm.password)
      })
      setToken(data.token)
      const store = useAppStore()
      store.setIndms(false)
      localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
      localStorage.setItem('permissions', JSON.stringify(data.permissions))
      localStorage.setItem('brand', data.brand)
      ElMessage.success('登录成功')
      setTimeout(() => {
        router.push({
          path: '/'
        })
      }, 1000)
    } else {
      return false
    }
  })
}

const handleSendCode = (formEl) => {
  if (sendCodeTimeOut.value > 0) {
    ElMessage.error('请稍后在发送')
    return
  }
  formEl.validate(async valid => {
    if (valid) {
      const {data} = await sendVcode({
        phone: loginPhoneForm.phone
      })
      ElMessage.success('发送成功')

      sendCodeTimeOut.value = 60
      const t = setInterval(function () {
        if (sendCodeTimeOut.value - 1 < 0) {
          sendCodeTimeOut.value = ''
          clearInterval(t)
        } else {
          sendCodeTimeOut.value--
        }
      }, 1000)

    } else {
      return false
    }
  })
}

const handleLoginByPhone = (formEl) => {
  if (!loginPhoneForm.code || loginPhoneForm.code.trim().length <= 1) {
    ElMessage.error('请输入验证码')
    return
  }

  formEl.validate(async valid => {
    if (valid) {
      debugger
      // 登录逻辑
      const {data} = await login({
        phone: loginPhoneForm.phone,
        code: loginPhoneForm.code,
      })
      console.log('login',data)
      setToken(data.token)
      const store = useAppStore()
      store.setIndms(false)
      localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
      localStorage.setItem('loginShop', JSON.stringify(data.shop))
      localStorage.setItem('shopIds', JSON.stringify(data.shopIds))
      localStorage.setItem('permissions', JSON.stringify(data.permissions))
      localStorage.setItem('brand', data.brand)
      ElMessage.success('登录成功')
      setTimeout(() => {
        router.push({
          path: '/'
        })
      }, 1000)
    } else {
      return false
    }
  })
}


autologin()

const keypassword = "37373939"
let input = ""
let timer = 0
const handleWatchEnter = (e) => {
  console.log('e', e)
  var key = window.event ? e.keyCode : e.which;

  if (key === 27) {
    canLogin.value = false
    input = ""
    clearTimeout(timer)
    return
  }

  if (key !== 37 && key !== 39) {
    return
  }
  if (canLogin.value) {
    return
  }
  console.log("pipei")

  input += "" + key
  if (input === keypassword) {
    canLogin.value = true
  }
  clearTimeout(timer)
  timer = setTimeout(() => {
    input = ""
  }, 3 * 1000)
}

import {onMounted} from 'vue'
import {useAppStore} from "@/Stores/App";

onMounted(() => {
  //document.addEventListener('keydown', handleWatchEnter);
})

</script>
<template>
  <div class="login-backgroud" style="background-image: url('bg.jpg')">
    <div style="position: absolute;top:0;left: 0;" @click="canLogin=!canLogin">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
    <div class="login-container" v-if="canLogin">
      <div class="title-container"><h3 class="title">奔达摩托 车辆售后管理系统</h3></div>
      <el-tabs class="login-tabs" v-model="loginForm.activeTab">

        <el-tab-pane label="门店登录" name="phoneLogin">
          <el-form ref="rulePhoneFormRef" :model="loginPhoneForm" :rules="loginPhoneRules" class="login-form" auto-complete="on" label-position="left">

            <el-form-item prop="phone" style="display: flex;padding-right: 5px">
              <span class="svg-container"><el-icon><User/></el-icon></span>
              <el-input ref="phone" v-model="loginPhoneForm.phone" placeholder="手机号" name="Phone" type="text" tabindex="1" auto-complete="on" style="width: 66%"/>
              <el-button :loading="loading" type="primary" @click.prevent="handleSendCode(rulePhoneFormRef)">{{ sendCodeTimeOut > 0 ? `等待 ${sendCodeTimeOut} 秒` : '发送验证码' }}</el-button>
            </el-form-item>
            <el-form-item prop="code">
              <span class="svg-container"><el-icon><Lock/></el-icon></span>
              <el-input ref="phone" v-model="loginPhoneForm.code" placeholder="验证码" name="code" type="text" tabindex="1" auto-complete="on" @keyup.enter="handleLoginByPhone(rulePhoneFormRef)"/>
            </el-form-item>
            <el-button :loading="loading" type="primary" style="width:100%;margin-bottom:30px;" @click.prevent="handleLoginByPhone(rulePhoneFormRef)">登&nbsp;&nbsp;录
            </el-button>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="奔达员工登录" name="accountLogin" class="accountLogin">
          <el-form ref="ruleFormRef" :model="loginForm" :rules="loginRules" class="login-form" auto-complete="on" label-position="left">
            <el-form-item prop="username">
              <span class="svg-container"><el-icon><User/></el-icon></span>
              <el-input ref="username" v-model="loginForm.username" placeholder="账号" name="username" type="text" tabindex="1" auto-complete="on"/>
            </el-form-item>
            <el-form-item prop="password">
              <span class="svg-container"><el-icon><Lock/></el-icon></span>
              <el-input :key="passwordType" ref="password" v-model="loginForm.password" :type="passwordType" placeholder="密码" name="password" tabindex="2" auto-complete="on" @keyup.enter="handleLogin(ruleFormRef)"/>
              <span class="show-pwd" @click="showPwd"><el-icon><Hide v-if="passwordType === 'password'"/><View v-else/></el-icon></span>
            </el-form-item>
            <el-button :loading="loading" type="primary" style="width:100%;margin-bottom:30px;" @click.prevent="handleLogin(ruleFormRef)">登&nbsp;&nbsp;录</el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>

    <div class="visit" v-if="!canLogin">
      <div class="content">
        <div class="title">尊敬的奔达摩托经销商</div>
        <div class="tip">登录入口已迁移至奔达摩托DMS，请点击下方链接打开</div>
        <div class="links">
          <a id="dms" href="http://dms.bendamotor.cn" target="_blank">http://dms.bendamotor.cn</a>
          <el-button type="primary" onclick="document.getElementById('dms').click()">立即访问</el-button>
        </div>
      </div>
    </div>
  </div>
</template>


<style lang="less">


@bg: #283443;
@light_gray: #fff;
@cursor: #fff;

.login-backgroud {
  height: 100%;
  width: 100%;
  background-repeat: no-repeat;
  background-position: center center;
  background-size: cover;
}

@supports (-webkit-mask: none) and (not (cater-color: @cursor)) {
  .login-container .el-input input {
    color: @cursor;
  }
}

#tab-phoneLogin {
  color: white;
}

#tab-accountLogin {
  color: white;
}

/* reset element-ui css */
.login-container {
  .el-input {
    display: inline-block;
    height: 47px;
    width: 85%;

    input {
      background: transparent;
      border: 0px;
      -webkit-appearance: none;
      border-radius: 0px;
      padding: 12px 5px 12px 15px;
      color: @light_gray;
      height: 47px;
      caret-color: @cursor;

      &:-webkit-autofill {
        box-shadow: 0 0 0px 1000px @bg inset !important;
        -webkit-text-fill-color: @cursor !important;
      }
    }
  }

  .el-form-item {
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(0, 0, 0, 0.1);
    border-radius: 5px;
    color: #454545;
  }
}
</style>

<style lang="less" scoped>
@bg: #2d3a4b;
@dark_gray: #889aa4;
@light_gray: #eee;

.login-container {


  min-height: 100%;
  width: 100%;
  //background-color: @bg;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  .login-tabs {
    width: 500px;
    background: rgba(0, 0, 0, 0.6);
    padding: 30px;

    .accountLogin {
      .el-tabsitem {
        .istop {
          .is-focus {
            color: red;
          }
        }
      }
    }

  }

  .login-form {
    position: relative;
    max-width: 100%;
    padding: 60px 0;
    margin: 0 auto;
    overflow: hidden;
  }

  .tips {
    font-size: 14px;
    color: #fff;
    margin-bottom: 10px;

    span {
      &:first-of-type {
        margin-right: 16px;
      }
    }
  }

  .svg-container {
    padding: 6px 5px 6px 15px;
    color: @dark_gray;
    vertical-align: middle;
    width: 30px;
    display: inline-block;
  }

  .title-container {
    position: relative;
    width: 500px;
    background: rgba(0, 0, 0, 0.6);
    padding-top: 30px;

    .title {
      font-size: 26px;
      color: @light_gray;
      margin: 0px auto 40px auto;
      text-align: center;
      font-weight: bold;
    }
  }

  .show-pwd {
    position: absolute;
    right: 10px;
    top: 7px;
    font-size: 16px;
    color: @dark_gray;
    cursor: pointer;
    user-select: none;
  }
}
</style>

<style lang="less">
.visit {
  box-sizing: border-box;
  min-height: 100%;
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  .content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    box-sizing: border-box;
    background-color: rgba(0, 0, 0, 0.6);
    padding: 50px;
    color: white;

    .title {
      box-sizing: border-box;
      font-size: 30px;
      padding: 20px;
    }

    .tip {
      box-sizing: border-box;
      font-size: 16px;
      padding: 20px;
    }

    .links {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;

      #dms {
        box-sizing: border-box;
        color: #4c8fd9;
        padding: 20px;
        font-size: 18px;
      }

      el-button {
        box-sizing: border-box;
        background-color: #66b1ff;
        padding: 10px 30px;
        border-radius: 5px;
        border: 0;
      }
    }
  }
}
</style>
