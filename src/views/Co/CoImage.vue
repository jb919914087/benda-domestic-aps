<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";


const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const tableData = ref([])

const setTableData = (data) => {
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
}

const show = (url) => {
  window.open(url, '_blank')
}


defineExpose({
  setTableData
});

</script>
<template>
  <el-row >
    <el-col
        v-for="(o,index) in tableData"
        :key="o"
        :span="4"
        :offset="index > 0 ? 1 : 0"
    >
      <el-card>
        <img :src="o.url" class="image" :body-style="{ padding: '0px'}" @click="show(o.url)"/>
        <div style="padding: 14px">{{ o.name }}</div>
      </el-card>
    </el-col>
  </el-row>
</template>
<style>


.image {
  width: 100%;
  display: block;
}
</style>