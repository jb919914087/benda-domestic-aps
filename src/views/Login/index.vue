<script setup>
import md5 from 'md5'
import {login} from '@/api/login'
import {ref, reactive, nextTick} from 'vue';
import {useRouter} from 'vue-router'
import {setToken} from '@/utils/auth'

const ruleFormRef = ref()
const password = ref(null)
const loginForm = reactive({
  username: '',
  password: ''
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
      console.log('登录结果', data)
      setToken(data.token)
      localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
      ElMessage.success('登录成功')
      setTimeout(() => {
        router.push({
          path: '/'
        })
      }, 1000)
    } else {
      console.log('error submit!!')
      return false
    }
  })
}
</script>
<template>
  <div class="login-container">
    <el-tabs >
      <el-tab-pane label="账号登录" name="accountLogin">
        <el-form ref="ruleFormRef" :model="loginForm" :rules="loginRules" class="login-form" auto-complete="on"
                 label-position="left">

          <div class="title-container">
            <h3 class="title">后台管理系统</h3>
          </div>

          <el-form-item prop="username">
                <span class="svg-container">
                    <el-icon><User/></el-icon>
                </span>
            <el-input ref="username" v-model="loginForm.username" placeholder="Username" name="username" type="text"
                      tabindex="1" auto-complete="on"/>
          </el-form-item>

          <el-form-item prop="password">
                <span class="svg-container">
                    <el-icon><Lock/></el-icon>
                </span>
            <el-input :key="passwordType" ref="password" v-model="loginForm.password" :type="passwordType"
                      placeholder="Password" name="password" tabindex="2" auto-complete="on"
                      @keyup.enter="handleLogin(ruleFormRef)"/>
            <span class="show-pwd" @click="showPwd">
                    <el-icon>
                        <Hide v-if="passwordType === 'password'"/>
                        <View v-else/>
                    </el-icon>
                </span>
          </el-form-item>

          <el-button :loading="loading" type="primary" style="width:100%;margin-bottom:30px;"
                     @click.prevent="handleLogin(ruleFormRef)">登&nbsp;&nbsp;录
          </el-button>
        </el-form>
      </el-tab-pane>
      <el-tab-pane label="手机登录" name="phoneLogin">
        <el-form ref="ruleFormRef" :model="loginForm" :rules="loginRules" class="login-form" auto-complete="on"
                 label-position="left">

          <div class="title-container">
            <h3 class="title">后台管理系统</h3>
          </div>

          <el-form-item prop="username">
                <span class="svg-container">
                    <el-icon><User/></el-icon>
                </span>
            <el-input ref="username" v-model="loginForm.username" placeholder="Username" name="username" type="text"
                      tabindex="1" auto-complete="on"/>
          </el-form-item>

          <el-form-item prop="password">
                <span class="svg-container">
                    <el-icon><Lock/></el-icon>
                </span>
            <el-input :key="passwordType" ref="password" v-model="loginForm.password" :type="passwordType"
                      placeholder="Password" name="password" tabindex="2" auto-complete="on"
                      @keyup.enter="handleLogin(ruleFormRef)"/>
            <span class="show-pwd" @click="showPwd">
                    <el-icon>
                        <Hide v-if="passwordType === 'password'"/>
                        <View v-else/>
                    </el-icon>
                </span>
          </el-form-item>

          <el-button :loading="loading" type="primary" style="width:100%;margin-bottom:30px;"
                     @click.prevent="handleLogin(ruleFormRef)">登&nbsp;&nbsp;录
          </el-button>
        </el-form>
      </el-tab-pane>
    </el-tabs>

  </div>
</template>
<style lang="less">

@bg: #283443;
@light_gray: #fff;
@cursor: #fff;

@supports (-webkit-mask: none) and (not (cater-color: @cursor)) {
  .login-container .el-input input {
    color: @cursor;
  }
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
  background-color: @bg;
  overflow: hidden;

  .login-form {
    position: relative;
    width: 520px;
    max-width: 100%;
    padding: 160px 35px 0;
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