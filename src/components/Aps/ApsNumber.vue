<script setup>
// 数字换字：140ms 透明度 + 2px 微位移，等宽数字防抖动；不做滚轮。
// 减少动态时由 motion.less 把时长/位移置零，值直接切换。
defineProps({
  value: {type: [Number, String], default: 0}
})
</script>

<template>
  <span :key="value" class="aps-number">{{ value }}</span>
</template>

<style lang="less" scoped>
.aps-number {
  display: inline-block;
  font-variant-numeric: tabular-nums;
  animation: aps-num-in var(--aps-dur-fast) var(--aps-ease-out);
}
</style>