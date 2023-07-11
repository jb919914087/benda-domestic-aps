<script setup>
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import {getUrlParam} from "@/utils";
import {login} from "@/api/login";
import {setToken} from "@/utils/auth";

// This starter template is using Vue 3 <script setup> SFCs
// Check out https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup

{//自动登录
  const token = getUrlParam("token")
  if (token) {
    const {data} = await login({token: token})
    setToken(data.token)
    localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
    localStorage.setItem('loginShop', JSON.stringify(data.shop))
    localStorage.setItem('advisor', JSON.stringify(data.advisor))
    localStorage.setItem('shopIds', JSON.stringify(data.shopIds))
    localStorage.setItem('permissions', JSON.stringify(data.permissions))
  }
}


</script>

<template>
  <el-config-provider :locale="zhCn">
    <router-view/>
  </el-config-provider>
</template>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  /* text-align: center; */
  color: #2c3e50;
}
</style>
