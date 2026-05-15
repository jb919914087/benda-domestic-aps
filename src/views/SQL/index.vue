<template>
  <div class="app-container">
    <div class="searchbar">
      <el-form ref="searchRef">
        <el-form-item label="SQL" prop="">
          <el-input type="textarea" v-model="text" :rows="5" style="font-size: large"/>
        </el-form-item>
        <el-form-item label="行数" prop="">
          <el-input type="number" :step="10" v-model="size"/>
        </el-form-item>
        <el-form-item label="" prop="">
          <el-button type="primary" @click="query()">查询</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 原文本框替换为表格 -->
    <div class="tablebar" v-if="Array.isArray(result)">
      <el-table :data="result">
        <el-table-column
            v-for="(key, index) in Object.keys(result[0] || {})"
            :key="index"
            :prop="key"
            :label="key"
        />
      </el-table>
    </div>

    <!-- 当 result 不是数组时显示原始 JSON 数据 -->
    <el-input type="textarea" v-model="result" :rows="5" :autosize="true" v-else/>
  </div>
</template>

<script setup name="SQL">
import {useRoute} from "vue-router";
import {querySql} from "@/api/sql.js";
import {ref,  nextTick} from 'vue';

const route = useRoute()
const text = ref()
const size = ref(10)
const result = ref()

nextTick(async () => {
  let asql = route.query && route.query.sql && route.query.sql.trim().toLowerCase();
  if (!asql) {
    text.value = "参数为空"
  }
  asql = decodeURIComponent(asql)
  if (asql.indexOf('select ') > -1) {
    text.value = asql.trim().substring(asql.indexOf('select '))
  } else {
    text.value = asql.trim()
  }
  //格式化sql语句
  {
    text.value = text.value.replace("from ", "\n\tfrom ")
    text.value = text.value.replace("where ", "\n\twhere ")
    text.value = text.value.replace("group ", "\n\tgroup ")
    text.value = text.value.replace("order by ", "\n\torder by ")
    text.value = text.value.replace("limit ", "\n\tlimit ")
  }
})

async function query() {
  let asql = text.value.toLowerCase().trim();
  if (asql.indexOf('limit') > -1) {
    asql = asql.substring(0, asql.indexOf('limit')) + 'limit ' + size.value
  } else {
    asql = asql + ' limit ' + size.value
  }

  let {data} = (await querySql(asql));
  if (Array.isArray(data)) {
    result.value = data
  } else {
    result.value = JSON.stringify(data, null, 2)
  }
}

</script>