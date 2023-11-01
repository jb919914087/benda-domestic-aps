<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {View} from "@element-plus/icons-vue";
import {listAccType, listEntityType} from "@/api/dict";
import {queryAccList} from "@/api/acc";
import {useRoute, useRouter} from "vue-router";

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
const entityTypes = ref([])
const accTypes = ref([])
const accTypeMap = {}
const initData = async () => {
  entityTypes.value = (await listEntityType()).data
  accTypes.value = (await listAccType()).data
  for (const o of accTypes.value) {
    accTypeMap[o.id] = o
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
    path:"/account",
    query:{
      accId:accId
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
      <el-form-item label="用户" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="经销商名称/门店名称/用户手机号" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="用户类型" prop="entityTypeId">
        <el-select v-model="searchForm.entityTypeId" placeholder="请选择" clearable filterable>
          <el-option v-for="item in entityTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="账号类型" prop="accTypeId">
        <el-select v-model="searchForm.accTypeId" placeholder="请选择" clearable filterable>
          <el-option v-for="item in accTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="冻结类型" prop="status">
        <el-select v-model="searchForm.status" placeholder="请选择" clearable filterable>
          <el-option label="全部" value="0"/>
          <el-option label="冻结" value="-1"/>
          <el-option label="正常" value="1"/>
        </el-select>
      </el-form-item>
      <el-form-item label="余额" prop="balance">
        <el-select v-model="searchForm.balance" placeholder="请选择" clearable filterable>
          <el-option label="全部" value="0"/>
          <el-option label="负值" value="-1"/>
          <el-option label="正值" value="1"/>
        </el-select>
      </el-form-item>
      <el-form-item label="授信状态" prop="creditStatus">
        <el-select v-model="searchForm.creditStatus" placeholder="请选择" clearable filterable>
          <el-option label="全部" value="-1"/>
          <el-option label="未授信" value="0"/>
          <el-option label="已授信" value="1"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        <el-button type="primary" icon="search" @click="exportExcel">导出</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="账户名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.entityName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="账号类型">
        <template #default="scope">
          <div>
            {{ accTypeMap[scope.row.accTypeId].name }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="货币">
        <template #default="scope">
          <span>{{ accTypeMap[scope.row.accTypeId].currencyType }}</span>
        </template>
      </el-table-column>

      <el-table-column label="余额" prop="accountBalance"/>
      <el-table-column label="授信额" prop="creditLimit"/>
      <el-table-column label="状态">
        <template #default="scope">
          <div>{{ statusMap[scope.row.status] }}</div>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small" @click="openAccView(scope.row.id)">详情</el-button-group>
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