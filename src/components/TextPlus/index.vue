<template>
  <div
      style="position: relative;"
      ref="textContainer"
  >
    <div
        v-for="(item, index) in lines"
        :key="index"
        :class="['text-line', { 'text-line-selected': item.selected }]"
        @mouseenter="onMouseEnter"
        @mouseleave="onMouseLeave"
        @click="onLineClick(item.text)"
    >{{ item.text }}</div>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'

const emit = defineEmits(['line-click']) // 新增事件发射

const props = defineProps({
  text: {
    type: String,
    default: ''
  },
  lineText: {
    type: String,
    default: ''
  }
})

const textContainer = ref(null)

const lines = computed(() => {
  const source = typeof props.text === 'string' ? props.text : ''
  const searchLineText = props.lineText
  return source.split('\n').map(line => ({
    text: line,
    selected: Boolean(searchLineText && searchLineText.length > 4 && line.indexOf(searchLineText) > -1)
  }))
})

const onMouseEnter = (event) => {
  event.currentTarget.classList.add('hover-line')
}

const onMouseLeave = (event) => {
  event.currentTarget.classList.remove('hover-line')
}

const onLineClick = (lineText) => {
  emit('line-click', lineText)
}
</script>

<style scoped>
.text-line {
  padding: 2px 4px;
  transition: background-color 0.2s;
  font-family: monospace !important;
  white-space: pre-wrap;
  min-height: 1em;
}

.hover-line {
  background: #b1eec2;
  cursor: pointer; /* 新增小手光标 */
}

.text-line-selected {
  background: rgba(234, 178, 255, 0.63);
}
</style>