<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {pageQueryLabour, updateLabour} from "@/api/labour.js";
import {useRouter} from "vue-router";
import {listMcSeriesModels} from "@/api/dict";
import Labour from "./Labour.vue"

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
const showDialogCreateLabour = ref(false)
const dialogCreateLabour = ref({})
const mcSeriesModels = ref([])
const mcSeriesModelMap = {}
const initData = async () => {
  mcSeriesModels.value = (await listMcSeriesModels({"filterOnline": false})).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
  }
  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQueryLabour({
    ...params,
    curPage,
    pageSize
  })
  tableData.value = data.list || []
  paging.total = +data.total || 0

}
const search = () => {
  paging.curPage = 1
  getList()
}
const reset = () => {
  searchRef.value.resetFields()
  search()
}

const createLabour = () => {
  dialogCreateLabour.value.initData({defaultUndertaker: 2})
  showDialogCreateLabour.value = true
}
const editLabour = (m) => {
  dialogCreateLabour.value.initData( JSON.parse(JSON.stringify(m)))
  showDialogCreateLabour.value = true
}
const delLabour = async (m) => {
  ElMessageBox.confirm(
      '是否要删除？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    m.deleted = true
    await updateLabour({labour: m})
    await getList()
  }).catch(async () => {
  })
}
const changeVisible = async (m) => {
  const {message} = await updateLabour({labour: m})
  ElMessage.success(message)
}

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar" >
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="工时名称" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="工时名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="选择车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-select v-model="searchForm.type" placeholder="请选择">
          <el-option label="更换" :value="1"/>
          <el-option label="维修" :value="2"/>
          <el-option label="其他" :value="3"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search"  v-if="has(p.pageQueryLabour)">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset" v-if="has(p.pageQueryLabour)">重置</el-button>
        <el-button type="primary" icon="search" @click="createLabour" v-if="has(p.updateLabour)">添加工时</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar"  v-if="has(p.pageQueryLabour)">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="工时名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.name }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="标准工时单价">
        <template #default="scope">
          <span>{{ scope.row.price }}</span>
        </template>
      </el-table-column>
      <el-table-column label="类型">
        <template #default="scope">
          <span>{{ scope.row.type === 1 ? "更换" : (scope.row.type === 2 ? "维修" : (scope.row.type === 3 ? "其他" : "")) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态">
        <template #default="scope">
          <el-switch
              v-model="scope.row.status"
              active-color="#13ce66"
              inactive-color="#ff4949"
              @change="changeVisible(scope.row)"
              :disabled="!has(p.updateLabour)"
          >
          </el-switch>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope"  v-if="has(p.updateLabour)">
          <el-button size="small" @click="editLabour(scope.row)">编辑</el-button>
          <el-button size="small" @click="delLabour(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging" v-if="has(p.pageQueryLabour)">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                   :total="paging.total"
                   @current-change="getList" @size-change="getList"/>
  </div>
  <Labour ref="dialogCreateLabour" v-model:showDialog="showDialogCreateLabour" @refresh="getList"/>
</template>