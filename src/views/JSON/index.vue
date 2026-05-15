<template>
  <div class="app-container">
    <!-- 添加带语法高亮的JSON显示区域 -->
    <pre v-if="formattedJson" v-html="highlightJson(formattedJson)" class="json-highlight"></pre> 
  </div>
</template>

<script setup name="ToolJSON">
import {useRoute} from "vue-router";
import {ref, nextTick, onMounted} from 'vue';
const route = useRoute()
const text = ref('')
const formattedJson = ref(null)

// JSON语法高亮函数
const highlightJson = (jsonStr) => {
  // 将JSON字符串转换为带颜色的HTML
  return jsonStr
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
        let cls = 'number';
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = 'key'; // 字段名
          } else {
            cls = 'string'; // 字符串值
          }
        } else if (/true|false/.test(match)) {
          cls = 'boolean'; // 布尔值
        } else if (/null/.test(match)) {
          cls = 'null'; // null值
        }
        return `<span class="${cls}">${match}</span>`;
      });
};

// 格式化JSON的函数
const formatJSON = () => {
  try {
    let aText = text.value ? text.value.trim() : '';
    if (!aText) {
      return;
    }

    // 提取并解析JSON部分
    const startIndex = aText.indexOf('{');
    const endIndex = aText.lastIndexOf('}') + 1;

    if (startIndex !== -1 && endIndex > startIndex) {
      const prefix = aText.substring(0, startIndex);
      const jsonPart = aText.substring(startIndex, endIndex);
      const suffix = aText.substring(endIndex);

      // 解析并格式化JSON
      const jsonObj = JSON.parse(jsonPart);
      formattedJson.value = (prefix ? prefix + "\n" : '') +
          JSON.stringify(jsonObj, null, 4) +
          (suffix ? "\n" + suffix : '');
    } else {
      // 尝试将整个文本作为JSON处理
      const jsonObj = JSON.parse(aText);
      formattedJson.value = JSON.stringify(jsonObj, null, 4);
    }
  } catch (e) {
    // 如果解析失败，显示错误信息
    formattedJson.value = "JSON格式错误: " + e.message;
  }
};

onMounted(async () => {
  let aText = route.query && route.query.json ? route.query.json.trim() : '';
  if (aText) {
    aText = decodeURIComponent(aText);
    text.value = aText;
    await nextTick();
    formatJSON();
  }
})
</script>

<style  >
.json-highlight {
  font-size: large;
  padding: 15px;
  background-color: #f5f5f5;
  border-radius: 4px;
  overflow: auto;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace;
  text-align: left;
}

/* JSON语法高亮样式 */
.json-highlight .key {
  color: #922c2c; /* 字段名颜色 */
  font-weight: bold;
}

.json-highlight .string {
  color: #2b5581; /* 字符串值颜色 */
}

.json-highlight .number {
  color: #1a6b15; /* 数字值颜色 */
}

.json-highlight .boolean {
  color: #bf54c6; /* 布尔值颜色 */
}

.json-highlight .null {
  color: #bf54c6; /* null值颜色 */
}
</style>