<script setup>
import Header from './Components/Header.vue'
import Aside from './Components/Aside.vue'
import Main from './Components/Main.vue'
</script>
<template>
    <el-container>
        <Aside />
        <el-container direction="vertical">
            <Header />
            <Main />
        </el-container>
    </el-container>
</template>
<style scoped>

</style>