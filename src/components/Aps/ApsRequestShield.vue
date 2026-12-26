<script setup>
// 第一批以外页面的旧锁屏语义（等价于原 ElLoading lock 遮罩）：有需锁屏的请求在途时，整页不可点击，防止重复提交。
// 立即生效（与原遮罩一致，不等 150ms）；第一批配件三页的请求传 apsNoShield: true，不会触发本层。
import {computed} from 'vue'
import {useAppStore} from '@/Stores/App'

const store = useAppStore()
const on = computed(() => store.shieldPending > 0)
</script>

<template>
  <div v-if="on" class="aps-request-shield" aria-busy="true" aria-label="正在处理，请稍候"
       @click.stop.prevent @mousedown.stop.prevent @pointerdown.stop.prevent @dblclick.stop.prevent
       @contextmenu.stop.prevent></div>
</template>

<style lang="less" scoped>
.aps-request-shield {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(0, 0, 0, 0.05);
  cursor: progress;
}
</style>