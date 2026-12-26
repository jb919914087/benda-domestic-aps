<script setup>
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import ApsTopProgress from '@/components/Aps/ApsTopProgress.vue'
import ApsRequestShield from '@/components/Aps/ApsRequestShield.vue'
</script>

<template>
  <el-config-provider :locale="zhCn">
    <ApsTopProgress/>
    <ApsRequestShield/>
    <router-view></router-view>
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
.el-button[size="small"]{
  margin-right: 15px;
}
</style>
