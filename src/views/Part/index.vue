<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {pageQueryPart, pageQueryPartCategory, updatePart} from "@/api/part";
import {useRouter} from "vue-router";
import {listMcSeriesModels} from "@/api/dict";
import Part from "./Part.vue"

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
const showDialogCreatePart = ref(false)
const dialogCreatePart = ref({})

const mcSeriesModels = ref([])
const mcSeriesModelMap = {}

const partCategorys = ref([])
const partCategoryMap = {}
const initData = async () => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true})).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
  }

  partCategorys.value = (await pageQueryPartCategory({curPage: 0, pageSize: 100})).data.list
  for (const o of partCategorys.value) {
    partCategoryMap[o.id] = o
  }

  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQueryPart({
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

const createPart = () => {
  dialogCreatePart.value.initData({defaultRequiresFactoryReturn: true, defaultPerVehicleUsage: 1})
  showDialogCreatePart.value = true
}
const editPart = (m) => {
  dialogCreatePart.value.initData(m)
  showDialogCreatePart.value = true
}
const delPart = async (m) => {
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
    await updatePart(m)
    await getList()
  }).catch(async () => {
  })
}
const changeStatus = async (m) => {
  const {message} = await updatePart(m)
  ElMessage.success(message)
}

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="配件" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="分类" prop="categoryId">
        <el-select v-model="searchForm.categoryId" placeholder="选择" clearable filterable>
          <el-option v-for="item in partCategorys" :key="item.id" :label="item.categoryName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="车型" prop="mcSeriesModelId">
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
      <el-form-item label="授信额度购买" prop="creditLimit">
        <el-select v-model="searchForm.creditLimit" placeholder="选择" clearable filterable>
          <el-option label="支持" :value="true"/>
          <el-option label="不支持" :value="false"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        <el-button type="primary" icon="search" @click="createPart">添加配件</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="配件名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.partName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="配件名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.partNumber }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="单价">
        <template #default="scope">
          <div>
            <span>{{ scope.row.purchasePriceCny }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="分类">
        <template #default="scope">
          <div>
            {{ partCategoryMap[scope.row.categoryId].categoryName }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="所属车型">
        <template #default="scope">
          <div>
            {{ mcSeriesModelMap[partCategoryMap[scope.row.categoryId].mcSeriesModelId]?mcSeriesModelMap[partCategoryMap[scope.row.categoryId].mcSeriesModelId].seriesModel :""}}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型">
        <template #default="scope">
          <span>{{ scope.row.partType }}</span>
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
          <el-button-group size="small" @click="editPart(scope.row)">编辑</el-button-group>
          &nbsp;&nbsp;&nbsp;
          <el-button-group size="small" @click="delPart(scope.row)">删除</el-button-group>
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
  <Part ref="dialogCreatePart" v-model:showDialog="showDialogCreatePart" @refresh="getList"/>
</template>