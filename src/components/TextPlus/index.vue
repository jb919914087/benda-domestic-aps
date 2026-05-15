<template>
  <div
      v-html="processedText"
      style="position: relative;"
      ref="textContainer"
  ></div>
</template>

<script setup>
import {defineEmits, nextTick, onMounted, ref, watch} from 'vue'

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
const processedText = ref('')

// 统一更新事件处理
const updateLineEvents = () => {
  nextTick(() => {
    const lines = textContainer.value?.querySelectorAll('.text-line')
    lines?.forEach(line => {
      line.onmouseenter = () => line.classList.add('hover-line')
      line.onmouseleave = () => line.classList.remove('hover-line')
      // 新增点击事件
      line.onclick = () => {
        emit('line-click', line.textContent)
      }
    })
  })
}

// 文本变化时自动处理

watch(() => props.text, (newVal) => {
  const textLineSelectedClass = "text-line text-line-selected"
  const searchLineText = props.lineText
  processedText.value = newVal.split('\n').map(line => {
        let cssCLass = "text-line"
        if (searchLineText && searchLineText.length > 4 && line.indexOf(searchLineText) > -1) {
          cssCLass = textLineSelectedClass
        }
        if(line){

        }
        return `<div class="${cssCLass}">${line}</div>`
      }
  ).join('')
  updateLineEvents()
})

onMounted(updateLineEvents)
</script>

<style scoped>
::v-deep .text-line {
  padding: 2px 4px;
  transition: background-color 0.2s;
  font-family: monospace !important;
  white-space: pre-wrap;
  min-height: 1em;
}

::v-deep .hover-line {
  background: #b1eec2;
  cursor: pointer; /* 新增小手光标 */
}

::v-deep .text-line-selected {
  background: rgba(234, 178, 255, 0.63);
}
</style>