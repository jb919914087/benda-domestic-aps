<template>
  <div class="app-container">
    <el-form>
      <el-form-item label="日志查询">
        <div style="display: flex;gap:10px;">
          <el-switch v-model="selectDebugLog" active-text="调试日志" @change="changeLogType"/>
          <el-input type="text" v-model="searchKey" style="width: 500px"/>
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
          <el-button type="primary" @click="clearLogLevelHandler">清空</el-button>
          <el-tooltip :content="logInfo">
            <span>({{ logCount }})</span>
          </el-tooltip>
        </div>
      </el-form-item>
      <el-form-item label="日志读取">
        <div style="display: flex;gap:10px;">
          <el-input type="number" :min="500" :step="500" v-model="line" @change="changeLine"/>
          <el-button type="primary" @click="addLine(500)">增加</el-button>
          <el-button type="primary" @click="changeLine()">获取</el-button>
          <a :href="url" target="_blank" style="display: block;white-space: nowrap; "> {{ url }}</a>
          <el-button type="primary" @click="clearLogHandler">清空</el-button>
        </div>
      </el-form-item>
    </el-form> 
    <text-plus :text="text" @line-click="handleLineClick" :line-text="searchKey"/>
  </div>
</template>

<script setup>
import TextPlus from '@/components/TextPlus/index.vue'
import {clearLog, clearLogLevel, getLogCount, listClassNames, setLogLevel} from "@/api/log.js";
import {nextTick, ref} from "vue";
import {useRoute, useRouter} from "vue-router";

const router = useRouter()
const route = useRoute()
//获取当前时间 小时
const date = new Date()
const hours = date.getHours() + 1
const line = ref(500)
const url = ref()
const text = ref()
const selectDebugLog = ref(false)
const debugId = ref()
const searchKey = ref()
const className = ref([])
const classNames = ref([])
const logLevel = ref("DEBUG")
const logInfo = ref()
const logCount = ref(0)
const lastActionType = ref(0) // 0:获取日志  1: 查询日志

const getClassNames = async (searchKey) => {
  classNames.value = (await listClassNames(searchKey || "")).data
}

const changeLine = () => {
  url.value = ""
  nextTick(async () => {
    url.value = import.meta.env.VITE_APP_BASE_API + "/log/" + hours + "/" + line.value
    if (selectDebugLog.value) {
      url.value = url.value + "/" + debugId.value
    }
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
  if (selectDebugLog.value) {
    await clearLog(debugId.value)
  } else {
    await clearLog('')
  }
  changeLine()
}
const pasteQueryLogHandler = async () => {
  searchKey.value = await navigator.clipboard.readText()
  queryLogHandler()
}
const queryLogHandler = () => {
  nextTick(async () => {
    url.value = import.meta.env.VITE_APP_BASE_API + "/logQuery?searchKey=" + (searchKey.value ? searchKey.value : "")
    if (selectDebugLog.value) {
      url.value = url.value + "&did=" + debugId.value
    }
    try {
      const response = await fetch(encodeURI(url.value))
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

const changeLogType = () => {

  let id = localStorage.getItem("DebugId")
  if (id == null || id === "") {
    id = Math.floor(Math.random() * 10000)
  }
  debugId.value = Math.abs(Number.parseInt(id))

  if (selectDebugLog.value) {
    localStorage.setItem("DebugId", Math.abs(Number.parseInt(id)))
  } else {
    localStorage.setItem("DebugId", -Math.abs(Number.parseInt(id)))
  }

  if (lastActionType.value === 1) {
    queryLogHandler()
  } else {
    changeLine()
  }

}

const handleLineClick = (text) => {
  text = text.trim()
  let letmatchType = -1
  if (letmatchType < 0) {
    // 匹配类名 at sun.nio.fs.WindowsException.translateToIOException(WindowsException.java:79)
    // 用一个正则表达式 匹配 at开头 .java:79)结尾
    const regex = /at\s+((?:[\w$]+\.)*[\w$]+)[.$]?[\w<>$]*\([\w$]+\.java:(\d+)/;
    const match = regex.exec(text);
    if (match) {
      letmatchType = 1
    }
  }
  if (letmatchType < 0) {
    //匹配类名 com.ruoyi.system.controller.SysDictDataController#queryDictData(String, String, String, String)
    // 用一个正则表达式 匹配 com.ruoyi.system.controller.SysDictDataController#queryDictData(String, String, String, String)
    const regex = /([\w$]+\.[\w$]+)#([\w$]+)\((.*)\)/;
    const match = regex.exec(text);
    if (match) {
      letmatchType = 1
    }
  }

  if (letmatchType < 0) {
    //匹配SQL SELECT count(0) FROM t_mc_vehicle WHERE del_flag = '0'
    const regex = /(SELECT|select).*(FROM|from)/;
    const match = regex.exec(text);
    if (match) {
      letmatchType = 2
    }
  }


  if (letmatchType < 0) {
    //匹配SQL SELECT count(0) FROM t_mc_vehicle WHERE del_flag = '0'
    const regex = /(\{).*(\})/;
    const match = regex.exec(text);
    if (match) {
      letmatchType = 3
    }
  }


  if (letmatchType < 0) {
    return
  }

  if (letmatchType === 1) {
    return
    router.push({
      path: "/tool/class/index",
      query: {
        class: encodeURIComponent(text),
      }
    })
  }

  if (letmatchType === 2) {
    router.push({
      path: "/sql",
      query: {
        sql: encodeURIComponent(text),
      }
    })
  }

  if (letmatchType === 3) {
    router.push({
      path: "/json",
      query: {
        json: encodeURIComponent(text),
      }
    })
  }

}

setTimeout(async () => {
  if (route.query.keyword) {
    lastActionType.value = 1
    selectDebugLog.value = true
    searchKey.value = decodeURIComponent(route.query.keyword)
    searchKey.value = searchKey.value.replaceAll(" /", "")
  }

  {
    let id = localStorage.getItem("DebugId")
    if (id == null || id === "") {
      id = -100
    }
    if (Number.parseInt(id) > 0) {
      selectDebugLog.value = true
    }
  }
  changeLogType()
  await getLogCountHandler();
  await getClassNames();
  changeLine()
}, 100)


</script>