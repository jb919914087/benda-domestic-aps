<script setup>
import Header from './Components/Header.vue'
import Aside from './Components/Aside.vue'
import Main from './Components/Main.vue'
import {computed, ref} from "vue";
import {useAppStore} from "@/Stores/App";

const indms = ref()
indms.value = computed(() => useAppStore().indms)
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