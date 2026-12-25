<script setup>
// 顶部不确定进度线：请求挂起超过 150ms 才显示，计数归零后消失。不遮挡、不锁屏。
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {useAppStore} from '@/Stores/App'

const SHOW_DELAY = 150
const store = useAppStore()
const pending = computed(() => store.pending)
const visible = ref(false)
let timer = null

watch(pending, (n) => {
  if (n > 0) {
    if (!visible.value && timer === null) {
      timer = setTimeout(() => {
        timer = null
        if (store.pending > 0) visible.value = true
      }, SHOW_DELAY)
    }
  } else {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    visible.value = false
  }
}, {immediate: true})

onBeforeUnmount(() => {
  if (timer !== null) clearTimeout(timer)
})
</script>

<template>
  <div class="aps-top-progress" :class="{'is-on': visible}" role="progressbar" aria-label="加载中"
       :aria-hidden="visible ? 'false' : 'true'"></div>
</template>

<style lang="less" scoped>
@keyframes aps-progress-run {
  0% { transform: translateX(-100%) scaleX(0.3); }
  50% { transform: translateX(10%) scaleX(0.6); }
  100% { transform: translateX(100%) scaleX(0.3); }
}

.aps-top-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  z-index: 3000;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--aps-dur-fast) var(--aps-ease-out);

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--aps-primary);
    transform: translateX(-100%);
  }

  &.is-on {
    opacity: 1;

    &::after {
      animation: aps-progress-run 1.1s var(--aps-ease-inout) infinite;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .aps-top-progress.is-on::after {
    animation: none;
    transform: none;
  }
}
</style>