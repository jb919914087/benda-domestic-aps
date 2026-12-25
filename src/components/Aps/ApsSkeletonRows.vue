<script setup>
// 表格骨架行：行高与真实行一致（默认 48px），避免数据到位时塌陷/回弹。
defineProps({
  rows: {type: Number, default: 8},
  rowHeight: {type: Number, default: 48},
  widths: {type: Array, default: () => ['34%', '22%', '14%', '10%']}
})
</script>

<template>
  <div class="aps-skeleton-rows" aria-hidden="true">
    <div v-for="r in rows" :key="r" class="aps-skeleton-row" :style="{height: rowHeight + 'px'}">
      <span v-for="(w, i) in widths" :key="i" class="aps-skeleton-bar" :style="{width: w}"></span>
    </div>
  </div>
</template>

<style lang="less" scoped>
.aps-skeleton-rows {
  width: 100%;
}

.aps-skeleton-row {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 16px;
  border-bottom: 1px solid var(--aps-border);
}
</style>