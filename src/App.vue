<script setup>
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import ApsTopProgress from '@/components/Aps/ApsTopProgress.vue'
</script>

<template>
  <el-config-provider :locale="zhCn">
    <ApsTopProgress/>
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
