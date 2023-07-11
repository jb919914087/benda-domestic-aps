<script setup>
import {shopList} from '@/api/order'
import {list, drive, cancel, view} from '@/api/drive'
import {Constants, desc, hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {isAdmin, isAdvisor, isCustomer, isDealer, isShop} from "@/utils/auth";
import {View} from "@element-plus/icons-vue";

const showAll = ref()
showAll.value = isAdmin()

const kfShow = ref()
kfShow.value = isCustomer()

const shopShow = ref()
shopShow.value = isShop()

const advisorShow = ref()
advisorShow.value = isAdvisor()


const dealerShow = ref()
dealerShow.value = isDealer()


const has =(c)=> hasPermission(c)
const p = PermissionConstants




const searchRef = ref(null)
const searchForm = reactive({})
const showDialog = ref(false)
const lockRef = ref(null)

const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])
const statusMap = {
  '-1': '全部',
  '0': '待处理',
  '1': '已处理',
  '2': '已取消',
}

const shops = ref([])

const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})

// 列表请求
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await list({
    ...params,
    curPage,
    pageSize
  })
  tableData.value = data.list || []
  paging.total = +data.total || 0
}

const getShop = async () => {
  const {data} = await shopList()
  shops.value = data
}

const search = () => {
  paging.curPage = 1
  // 发起搜索
  getList()
}
const reset = () => {
  // 重置表单
  searchRef.value.resetFields()
  search()
}

// 当前页变化
const currentChange = () => {
  getList()
}

// 每页显示条数变化
const sizeChange = () => {
  getList()
}

const operView = (id) => {
  ElMessageBox.confirm(
      '确定要查看手机号吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    const ids = id || multipleSelection.value.map(m => m.id).join(',')
    const {message} = await view(ids)
    ElMessage.success(message)
    multipleSelection.value = []
    getList()
  }).catch(() => {
  })
}

const operDrive = (id) => {
  ElMessageBox.confirm(
      '确定要完成试驾订单吗？此操作将不可恢复',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    const ids = id || multipleSelection.value.map(m => m.id).join(',')
    const {message} = await drive(ids)
    ElMessage.success(message)
    multipleSelection.value = []
    getList()
  }).catch(() => {
  })
}

const operCancel = (id) => {
  ElMessageBox.confirm(
      '确定要取消该订单吗？此操作将不可恢复',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    const ids = id || multipleSelection.value.map(m => m.id).join(',')
    const {message} = await cancel(ids)
    ElMessage.success(message)
    multipleSelection.value = []
    getList()
  }).catch(() => {
  })
}

onMounted(() => {
  getList()
  getShop()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="用户" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="用户姓名/手机号" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="searchForm.status" placeholder="请选择" clearable filterable>
          <el-option label="全部" value="-1"/>
          <el-option label="待处理" value="0"/>
          <el-option label="已处理" value="1"/>
          <el-option label="已取消" value="2"/>
        </el-select>
      </el-form-item>
      <el-form-item v-if="showAll || dealerShow " label="门店名称" prop="shopId">
        <el-select v-model="searchForm.shopId" placeholder="请选择" clearable filterable>
          <el-option v-for="item in shops" :key="item.id" :label="item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="用户">
        <template #default="scope">
          <div>
            <span>{{ scope.row.username }}{{ " " }}{{ scope.row.phone }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="试驾门店">
        <template #default="scope">
          <div>{{ scope.row.province }}-{{ scope.row.city }}-{{ scope.row.district }}</div>
          <div>
            {{ scope.row.shopName }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="试驾车辆">
        <template #default="scope">
          <span>{{desc(scope.row)}}</span>
        </template>
      </el-table-column>

      <el-table-column label="实际驾驶时间" prop="driveTime"/>
      <el-table-column label="申请时间" prop="applyTime"/>
      <el-table-column label="更新时间" prop="updateTime"/>
      <el-table-column label="状态">
        <template #default="scope">
          <div>{{ statusMap[scope.row.status] }}</div>
          <div>{{ scope.row.updateTime }}</div>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small">
          </el-button-group>
          <view  style="display: flex;flex-flow: wrap;">
            <el-button class="el-button-c" v-if="has(p.DrivePhone) && scope.row.status === 0" type="primary" plain @click="operView(scope.row.id)">查看手机号</el-button>
            <!--
            <el-button class="el-button-c" v-if="scope.row.status === 0" type="primary" plain @click="operDrive(scope.row.id)">完成驾驶</el-button>
            <el-button class="el-button-c" v-if="scope.row.status === 0" type="primary" plain @click="operCancel(scope.row.id)">取消驾驶</el-button>
            -->
          </view>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="paging.total"
                   @current-change="currentChange" @size-change="sizeChange"/>
  </div>

</template>