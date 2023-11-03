<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {pageQuerySa, updateSa} from "@/api/sa";
import {useRouter} from "vue-router";
import {listMcSeriesModels, listSaTypes} from "@/api/dict";
import Sa from "./Sa.vue"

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
const showDialogCreateSa = ref(false)
const dialogCreateSa = ref({})
const mcSeriesModels = ref([])
const mcSeriesModelMap = {}

const saTypes = ref([])
const saTypeMap = {}

const initData = async () => {
  mcSeriesModels.value = (await listMcSeriesModels()).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
  }

  saTypes.value = (await listSaTypes()).data
  for (const o of saTypes.value) {
    saTypeMap[o.id] = o
  }

  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQuerySa({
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

const createSa = () => {
  dialogCreateSa.value.initData({})
  showDialogCreateSa.value = true
}
const editSa = (m) => {
  dialogCreateSa.value.initData(m)
  showDialogCreateSa.value = true
}
const delSa = async (m) => {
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
    await updateSa(m)
    await getList()
  }).catch(async () => {
  })
}
const changeStatus = async (m) => {
  const {message} = await updateSa(m)
  ElMessage.success(message)
}

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="服务名称" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="服务名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="服务类型" prop="saTypeId">
        <el-select v-model="searchForm.saTypeId" placeholder="选择" clearable filterable>
          <el-option v-for="item in saTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="选择车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="searchForm.status" placeholder="选择" clearable filterable>
          <el-option label="启用" :value="true"/>
          <el-option label="停用" :value="false"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        <el-button type="primary" icon="search" @click="createSa">创建活动</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="服务名称">
        <template #default="scope">
          <div>
            <span>{{ mcSeriesModelMap[scope.row.mcSeriesModelId].seriesModel }} - {{ scope.row.activityName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="服务类型">
        <template #default="scope">
          <div>
            {{ saTypeMap[scope.row.saTypeId].name }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="有效期限">
        <template #default="scope">
          <span>{{ scope.row.startDate }} - {{ scope.row.endDate }}</span>
        </template>
      </el-table-column>
      <el-table-column label="创建时间">
        <template #default="scope">
          <span>{{ scope.row.createdTime }} </span>
        </template>
      </el-table-column>
      <el-table-column label="状态">
        <template #default="scope">
          <el-switch
              v-model="scope.row.status"
              active-color="#13ce66"
              inactive-color="#ff4949"
              @change="changeStatus(scope.row)"
          >
          </el-switch>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small" @click="editSa(scope.row)">编辑</el-button-group>
          &nbsp;&nbsp;&nbsp;
          <el-button-group size="small" @click="delSa(scope.row)">删除</el-button-group>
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
  <Sa ref="dialogCreateSa" v-model:showDialog="showDialogCreateSa" @refresh="getList"/>
</template>