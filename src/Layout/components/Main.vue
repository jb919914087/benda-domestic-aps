<template>
  <el-main>
    <router-view v-slot="{ Component, route }">
      <!-- 过渡类名与时长在 styles/motion.less（.page-*）；旧页离场 ≤90ms，新页进场 220ms -->
      <transition name="page" mode="out-in">
        <div :key="route.path">
          <component :is="Component"/>
        </div>
      </transition>
    </router-view>
  </el-main>
</template>
<script setup>
</script>