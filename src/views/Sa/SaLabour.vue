<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {nextTick, onMounted, reactive, ref} from 'vue';
import {useRouter} from "vue-router";
import SelectLabour from "./SelectLabour.vue"

const router = useRouter()

const props = defineProps({
  mcSeriesModelId: Number
})

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableData = ref([])

const showDialog = new ref(false)
const dialogRef = new ref()

const getList = async () => {
  // const params = {...searchForm}
  // 接口请求
  // const {data} = await listAccTransactionType({
  //   ...params,
  // })
  // tableData.value = data || []
}
const search = () => {
  getList()
}
const reset = () => {
  searchRef.value.resetFields()
  search()
}
const add = () => {
  nextTick(() => {
    dialogRef.value.initData({mcSeriesModelId: props.mcSeriesModelId})
  })
}
const confirmAddLabour = (dtos) => {
  for (const dto of dtos) {
    let newAdd = true
    for (const row of tableData.value) {
      if (row.labourDetail.id === dto.labourDetail.id) {
        newAdd = false
      }
    }
    if (newAdd) {
      dto.undertaker = dto.labour.defaultUndertaker || 2
      dto.labourId = dto.labour.id
      dto.labourDetailId = dto.labourDetail.id
      tableData.value.push(dto)
    }
  }
}


const del = async (data) => {
  ElMessageBox.confirm(
      '确定要删除吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    data.deleted = true
  }).catch(() => {
  })
}

const restoreDel = async (data) => {
  data.deleted = false
}

const setTableData = (data) => {
  for (const d of data) {
    tableData.value.push(d)
  }
}


const initData = async () => {

}
defineExpose({
  tableData, setTableData
});
onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey" v-if="false">
        <el-input v-model="searchForm.searchKey" placeholder="工时名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item v-if="false">
        <el-button type="primary" icon="search" @click="search">搜索</el-button>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Plus" @click="add">添加</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>

      <el-table-column label="工时名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.labour.name }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型">
        <template #default="scope">
          <span>{{ scope.row.labour.type === 1 ? "更换" : (scope.row.labour.type === 2 ? "维修" : (scope.row.labour.type === 3 ? "其他" : "")) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="标准工时">
        <template #default="scope">
          <div>
            {{ scope.row.labourDetail.labourHours }}
          </div>
        </template>
      </el-table-column>

      <el-table-column label="工时承担方">
        <template #default="scope">
          <el-select v-model="scope.row.undertaker" placeholder="" clearable filterable :disabled="scope.row.deleted">
            <el-option label="平台" :value="1"/>
            <el-option label="门店" :value="2"/>
          </el-select>
        </template>
      </el-table-column>

      <el-table-column label="操作">
        <template #default="scope">
          <el-button size="small" @click="del(scope.row)" v-if="!scope.row.deleted">删除</el-button>
          <el-button size="small" @click="restoreDel(scope.row)" v-else>恢复（已删除）</el-button>
        </template>
      </el-table-column>

    </el-table>
  </div>

  <SelectLabour ref="dialogRef" @confirm="confirmAddLabour"></SelectLabour>

</template>