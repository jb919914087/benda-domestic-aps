<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {queryAccList} from "@/api/acc";
import {useRouter} from "vue-router";
import {listMcSeriesModels} from "@/api/dict";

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
const statusMap = {'-1': '冻结', '1': '正常'}

const mcSeriesModels = ref([])
const mcSeriesModelMap = {}
const initData = async () => {
  mcSeriesModels.value = (await listMcSeriesModels()).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
  }
  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await queryAccList({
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
const exportExcel = () => {
  searchRef.value.resetFields()
  search()
}
const openAccView = (accId) => {
  router.push({
    path: "/account",
    query: {
      accId: accId
    }
  })
}
onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="分类名称" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="分类名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="选择车型" prop="entityTypeId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        <el-button type="primary" icon="search" @click="exportExcel">添加分类</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="分类名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.categoryName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="所属车型">
        <template #default="scope">
          <div>
            {{ mcSeriesModelMap[scope.row.mcSeriesModelId].name }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="排序">
        <template #default="scope">
          <span>{{ scope.row.sortOrder }}</span>
        </template>
      </el-table-column>
      <el-table-column label="前端显示">
        <template #default="scope">
          <el-switch
              v-model="scope.row.visible"
              active-color="#13ce66"
              inactive-color="#ff4949">
          </el-switch>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small" @click="openAccView(scope.row.id)">编辑</el-button-group>
          <br>
          <el-button-group size="small" @click="openAccView(scope.row.id)">删除</el-button-group>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                   :total="paging.total"
                   @current-change="getList" @size-change="getList"/>
  </div>

</template>