<template>
  <div class="app-container">
    <el-form>
      <el-form-item label="日志查询">
        <div style="display: flex;gap:10px;">
          <el-input type="text" v-model="searchKey"/>
          <el-button type="primary" @click="pasteQueryLogHandler()">粘贴</el-button>
          <el-button type="primary" @click="queryLogHandler()">查询</el-button>
        </div>
      </el-form-item>

      <el-form-item label="日志设置">
        <div style="display: flex;gap:10px;">
          <el-select v-model="className" placeholder="选择" style="width: 300px"
                     clearable filterable multiple
                     remote remote-show-suffix @remote-method="getClassNames"
          >
            <el-option v-for="item in classNames" :key="item.className" :label="item.className"
                       :value="item.className"/>
          </el-select>
          <el-select v-model="logLevel" style="width: 100px">
            <el-option label="DEBUG" value="DEBUG"></el-option>
            <el-option label="INFO" value="INFO"></el-option>
            <el-option label="WARN" value="WARN"></el-option>
            <el-option label="ERROR" value="ERROR"></el-option>
            <el-option label="FATAL" value="FATAL"></el-option>
          </el-select>
          <el-button type="primary" @click="setLogLevelHandler">设置</el-button>
          <el-button type="primary" @click="clearLogLevelHandler">清空设置</el-button>
          <el-tooltip :content="logInfo">
            <span>({{ logCount }})</span>
          </el-tooltip>
        </div>
      </el-form-item>
      <el-form-item label="日志读取">
        <div style="display: flex;gap:10px;">
          <el-input type="number" :min="500" :step="500" v-model="line" @change="changeLine"/>
          <el-button type="primary" @click="addLine(500)">增加500行</el-button>
          <el-button type="primary" @click="restLine(500)">重置</el-button>
          <el-button type="primary" @click="changeLine()">刷新</el-button>
          <a :href="url" target="_blank" style="display: block;white-space: nowrap; "> {{ url }}</a>
          <el-button type="primary" @click="clearLogHandler">清空日志</el-button>
        </div>
      </el-form-item>
    </el-form>
    <div v-html="text"></div>
  </div>
</template>

<script setup>
import {clearLog, clearLogLevel, getLogCount, listClassNames, setLogLevel} from "@/api/log.js";
import {nextTick, ref} from "vue";

//获取当前时间 小时
const date = new Date()
const hours = date.getHours() + 1
const line = ref(500)
const url = ref()
const text = ref()
const searchKey = ref()
const className = ref([])
const classNames = ref([])
const logLevel = ref("DEBUG")
const logInfo = ref()
const logCount = ref(0)

const getClassNames = async (searchKey) => {
  classNames.value = (await listClassNames(searchKey || "")).data
}

const changeLine = () => {
  url.value = ""
  nextTick(async () => {
    url.value = import.meta.env.VITE_APP_BASE_API + "/log/" + hours + "/" + line.value

    try {
      const response = await fetch(url.value)
      text.value = await response.text()
    } catch (e) {

      console.error('日志获取失败:', e)
    }
  })
}

const addLine = (count) => {
  line.value = Number.parseInt(line.value) + Number.parseInt(count)
  changeLine()
}
const restLine = (count) => {
  line.value = count
  changeLine()
}
const clearLogHandler = async () => {
  // 确认清空日志
  const confirm = window.confirm("确定清空日志？")
  if (!confirm) {
    return
  }
  await clearLog()
  changeLine()
}
const pasteQueryLogHandler = async () => {
  searchKey.value = await navigator.clipboard.readText()
  queryLogHandler()
}
const queryLogHandler = () => {
  nextTick(async () => {
    const url = import.meta.env.VITE_APP_BASE_API + "/log/query/" + searchKey.value
    try {
      const response = await fetch(encodeURI(url))
      text.value = await response.text()
    } catch (e) {
      console.error('日志获取失败:', e)
    }
  })
}

async function getLogCountHandler() {
  let value = (await getLogCount()).data;
  className.value = value
  logInfo.value = JSON.stringify(value)
  logCount.value = value.length
}

const setLogLevelHandler = async () => {
  await setLogLevel(logLevel.value, className.value)
  await getLogCountHandler();
}

const clearLogLevelHandler = async () => {
  // 确认清空设置
  const confirm = window.confirm("确定清空设置？")
  if (!confirm) {
    return
  }
  await clearLogLevel()
  await getLogCountHandler();
}

changeLine()

setTimeout(async () => {
  await getLogCountHandler();
  await getClassNames();
}, 100)

</script>