<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {pageQueryPartSupplier, updatePartSupplier} from "@/api/part.js";
import {useRouter} from "vue-router";
import PartSupplier from "./PartSupplier.vue"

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
const showDialogCreatePartSupplier = ref(false)
const dialogCreatePartSupplier = ref({})
const statuss = ref([
  {id: null, name: "全部"},
  {id: 0, name: "停用"},
  {id: 1, name: "启用"},
])

const initData = async () => {
  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQueryPartSupplier({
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

const createPartSupplier = () => {
  dialogCreatePartSupplier.value.initData({})
  showDialogCreatePartSupplier.value = true
}
const editPartSupplier = (m) => {
  dialogCreatePartSupplier.value.initData(JSON.parse(JSON.stringify(m)))
  showDialogCreatePartSupplier.value = true
}
const delPartSupplier = async (m) => {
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
    await updatePartSupplier(m)
    await getList()
  }).catch(async () => {
  })
}
const changeVisible = async (m) => {
  const {message} = await updatePartSupplier(m)
  ElMessage.success(message)
}

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="名称" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="名称/ERP编码" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="searchForm.status" placeholder="选择" clearable filterable>
          <el-option v-for="item in statuss" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        <el-button type="primary" icon="search" @click="createPartSupplier" v-if="has(p.updatePartSupplier)">添加</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="供应商名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.name }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="供应商ERP编码">
        <template #default="scope">
          <span>{{ scope.row.erpName }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态">
        <template #default="scope">
          <el-switch
              v-model="scope.row.status"
              active-color="#13ce66"
              inactive-color="#ff4949"
              @change="changeVisible(scope.row)"
              :disabled="!has(p.updatePartSupplier)"
          >
          </el-switch>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope" v-if="has(p.updatePartSupplier)">
          <el-button size="small" @click="editPartSupplier(scope.row)">编辑</el-button>
          <el-button size="small" @click="delPartSupplier(scope.row)">删除</el-button>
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
  <PartSupplier ref="dialogCreatePartSupplier" v-model:showDialog="showDialogCreatePartSupplier" @refresh="getList"/>
</template>