<script setup>
// 第一批以外页面的旧锁屏语义（等价于原 ElLoading lock 遮罩）：有需锁屏的请求在途时，整页不可操作，防止重复提交。
// - 指针：全屏层拦截点击、按下、双击、右键、滚轮与触摸滑动；
// - 键盘（审核 a3d656a P1-3）：拦截 Enter / Space 等激活键，已聚焦的按钮不能被键盘重复触发；
// - 滚动：锁定文档滚动（与原 lock: true 一致）。
// 立即生效（与原遮罩一致，不等 150ms）；第一批配件三页的请求传 apsNoShield: true，不会触发本层。
import {computed, onBeforeUnmount, watch} from 'vue'
import {useAppStore} from '@/Stores/App'
import {setGuard} from '@/components/Aps/shieldGuard'

const store = useAppStore()
const on = computed(() => store.shieldPending > 0)
// 诊断：有请求超过 timeout + 10s 仍未返回时只提示，不解锁（R-1226-14）
const stuck = computed(() => store.shieldStuck > 0)

watch(on, (v) => {
  setGuard(v)
}, {immediate: true})

onBeforeUnmount(() => {
  setGuard(false)
})
</script>

<template>
  <div v-if="on" class="aps-request-shield" aria-busy="true" aria-label="正在处理，请稍候"
       @click.stop.prevent @mousedown.stop.prevent @pointerdown.stop.prevent @dblclick.stop.prevent
       @contextmenu.stop.prevent @wheel.stop.prevent @touchmove.stop.prevent>
    <p v-if="stuck" class="aps-request-shield-note" role="status">请求长时间未返回，请勿重复操作。刷新前后请核对业务结果，刷新也不保证请求没执行。</p>
  </div>
</template>

<style lang="less" scoped>
.aps-request-shield {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(0, 0, 0, 0.05);
  cursor: progress;
}

.aps-request-shield-note {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  padding: 8px 14px;
  border-radius: 6px;
  background: var(--aps-warn-bg, #fff7ed);
  color: var(--aps-warn-text, #9a3412);
  font-size: 13px;
}
</style>

<style lang="less">
/* 锁屏期间锁定文档滚动（原 ElLoading lock: true 的等价做法） */
body.aps-shield-scroll-lock {
  overflow: hidden !important;
}
</style>