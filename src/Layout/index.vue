<script setup>
import Header from './components/Header.vue'
import Aside from './components/Aside.vue'
import Main from './components/Main.vue'
import {computed} from "vue";
import {useAppStore} from "@/Stores/App";

const indms = computed(() => useAppStore().indms)

</script>
<template>
  <el-container>
    <Aside v-show="!indms"/>
    <el-container direction="vertical">
      <Header v-show="!indms"/>
      <Main/>
    </el-container>
  </el-container>
</template>
<style scoped>

</style>