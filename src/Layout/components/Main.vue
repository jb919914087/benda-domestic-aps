<template>
  <el-main class="aps-main">
    <router-view v-slot="{ Component, route }">
      <!-- 过渡类名与时长在 styles/motion.less（.page-*）：不等待旧页离场（不用 out-in），
           新页立即进场 220ms；旧页绝对定位不占位，90ms 淡出 -->
      <transition name="page">
        <div :key="route.path">
          <component :is="Component"/>
        </div>
      </transition>
    </router-view>
  </el-main>
</template>
<script setup>
</script>