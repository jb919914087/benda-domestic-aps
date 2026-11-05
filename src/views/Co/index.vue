<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {cancel, exportCo, exportCoDetails, pageQueryCo, pageSumCo} from "@/api/co";
import {useRoute, useRouter} from "vue-router";
import {listSaTypes, listShop} from "@/api/dict";
import {exportExcel, parseTime, postDMSOpenTab, selectHandleInput} from "@/utils";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";
import {useAppStore} from "@/Stores/App";


const router = useRouter()
const route = useRoute()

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


const statusMap = {
  "-2": "已拒绝",
  "-1": "已取消",
  "0": "待旧件寄回",
  "1": "待审核",
  "2": "待返厂签收",
  "3": "已完成",
  "4": "待补充门店",
}

const pageSum = ref({"-100": 0, "-2": 0, "-1": 0, "1": 0, "2": 0, "3": 0, "4": 0})
const currentStatus = ref("-100")

const shops = ref([])
const shopMap = {}

const saTypes = ref([])
const saTypeMap = {}



const getParams = (paging) => {
  const params = {...searchForm}
  if (params.orderTime && params.orderTime.length > 1) {
    params.startTime = parseTime(params.orderTime[0])
    params.endTime = parseTime(params.orderTime[1])
    params.orderTime = undefined
  }
  if (paging) {
    params.curPage = paging.curPage
    params.pageSize = paging.pageSize
  }
  return params
}
const getList = async () => {
  const params = getParams(paging)
  const {data} = await pageQueryCo(params)
  tableData.value = data.list || []
  paging.total = +data.total || 0

}
const getSum = async () => {
  const params = getParams()
  const {data} = await pageSumCo(params)
  pageSum.value = {"-100": 0, "-2": 0, "-1": 0, "1": 0, "2": 0, "3": 0, "4": 0}
  if (data) {
    for (const m of data) {
      pageSum.value[m.status] = m.sum
      pageSum.value["-100"] += m.sum
    }
  }
}
const selectStatus = async (status) => {
  currentStatus.value = status
  searchForm.status = null
  await getSum()
  paging.curPage = 1
  if (status === "-100") {
    searchForm.status = null
  } else {
    searchForm.status = status
  }
  await getList()
}

const search = async () => {
  paging.curPage = 1
  await getList()
  searchForm.status = null
  await getSum()
}
const reset = () => {
  searchRef.value.resetFields()
  search()
}

const exportListExcel = async () => {
  const params = getParams()
  const res = await exportCo({...params,})
  exportExcel(res, "理赔数据")
}

const exportDetailsExcel = async () => {
  const params = getParams()
  const res = await exportCoDetails({...params,})
  exportExcel(res, "理赔明细数据")
}
const detailCo = (m) => {
  if (useAppStore().indms) {
    const dmsUrl = "detailCo?id=" + m.id
    const iframeUrl = "/DetailCo?id=" + m.id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({
    path: "/DetailCo",
    query: {
      id: m.id,
      token: route.query.token
    }
  })
}

const cancelCo = async (m) => {
  ElMessageBox.prompt(
      '输入取消原因',
      '确定要取消吗？',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async (res) => {
    await cancel({poId: m.id, remarks: res.value})
    await getList()
    await getSum()
  }).catch(async () => {
  })
}

const initData = async () => {

  shops.value = (await listShop()).data
  for (const o of shops.value) {
    shopMap[o.id] = o
  }

  saTypes.value = (await listSaTypes()).data
  for (const o of saTypes.value) {
    saTypeMap[o.id] = o
  }
  searchForm.brand = BRAND_OPTIONS[0].id
  getList()
  getSum()
}
onMounted(() => {
  setTimeout(initData,1000)
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">

      <el-form-item label="索赔单号" prop="claimNumber">
        <el-input v-model="searchForm.claimNumber" placeholder="" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="品牌" prop="brand">
        <el-select v-model="searchForm.brand" placeholder="品牌"   filterable @change="search">
          <el-option v-for="item in BRAND_OPTIONS" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="索赔门店" prop="shopId" v-if="shops.length > 0">
        <el-select v-model="searchForm.shopId" placeholder="选择" clearable filterable  @change="search"  @input="selectHandleInput">
          <el-option v-for="item in shops" :key="item.id" :label="item.id +' '+ item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item label="车架号" prop="vin">
        <el-input v-model="searchForm.vin" placeholder="" style="width: 270px;"/>
      </el-form-item>

      <el-form-item label="服务类型" prop="saTypeId">
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
        <el-select v-model="searchForm.saTypeId" placeholder="" clearable style="width: 200px;">
          <el-option v-for="item in saTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="申请时间" prop="orderTime">
        <el-date-picker
            v-model="searchForm.orderTime"
            type="datetimerange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
        />
      </el-form-item>
      <el-form-item label="配件" prop="vin">
        <el-input v-model="searchForm.partSearchKey" placeholder="编号，名称" style="width: 270px;"/>
      </el-form-item>

      <br>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search" v-if="has(p.pageQueryCo)">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset" v-if="has(p.pageQueryCo)">重置</el-button>
        <el-button type="primary" icon="search" @click="exportListExcel" v-if="has(p.exportCo)">导出列表</el-button>
        <el-button type="primary" icon="search" @click="exportDetailsExcel" v-if="has(p.exportCoDetails)">导出明细</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="toolbar" v-if="has(p.pageQueryCo)">
    <el-form>
      <el-form-item label="">
        <el-button-group>
          <el-button :type="currentStatus === '-100'?'primary':''" @click="selectStatus('-100')">全部（{{ pageSum["-100"] }}）</el-button>
          <el-button :type="currentStatus === '4'?'primary':''" @click="selectStatus('4')" v-if="false">待补充门店（{{ pageSum["4"] }}）</el-button>
          <el-button :type="currentStatus === '1'?'primary':''" @click="selectStatus('1')">待审核（{{ pageSum["1"] }}）</el-button>
          <el-button :type="currentStatus === '0'?'primary':''" @click="selectStatus('0')">待旧件寄回（{{ pageSum["0"] }}）</el-button>
          <el-button :type="currentStatus === '2'?'primary':''" @click="selectStatus('2')">待返厂签收（{{ pageSum["2"] }}）</el-button>
          <el-button :type="currentStatus === '3'?'primary':''" @click="selectStatus('3')">已完结（{{ pageSum["3"] }}）</el-button>
          <el-button :type="currentStatus === '-1'?'primary':''" @click="selectStatus('-1')" v-if="false">已取消（{{ pageSum["-1"] }}）</el-button>
          <el-button :type="currentStatus === '-2'?'primary':''" @click="selectStatus('-2')" v-if="false">已拒绝（{{ pageSum["-2"] }}）</el-button>
        </el-button-group>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar" v-if="has(p.pageQueryCo)">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="索赔单号" prop="claimNumber"></el-table-column>
      <el-table-column label="车架号">
        <template #default="scope"> {{ scope.row.vin }} <br> {{ scope.row.motorName }}</template>
      </el-table-column>
      <el-table-column label="服务活动" prop="saName"></el-table-column>
      <el-table-column label="品牌">
        <template #default="scope">
          <span>{{ getBrandLabel(scope.row.brand) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="索赔金额" prop="claimAmount"></el-table-column>
      <el-table-column label="申请人">
        <template #default="scope"> {{ scope.row.applicantName }} <br> {{ scope.row.applyingStoreName }}</template>
      </el-table-column>
      <el-table-column label="申请时间" prop="applicationTime">
        <template #default="scope">{{ scope.row.applicationTime.replaceAll("T", " ") }}</template>
      </el-table-column>
      <el-table-column label="状态">
        <template #default="scope">{{ statusMap[scope.row.status] }}</template>
      </el-table-column>
      <el-table-column label="备注" prop="remarks" v-if="false"></el-table-column>
      <el-table-column label="操作">
        <template #default="scope" v-if="has(p.getCoDto)">
          <el-button size="small" @click="detailCo(scope.row)">详情</el-button>
        </template>
      </el-table-column>

    </el-table>
  </div>

  <div class="paging" v-if="has(p.pageQueryCo)">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                   :total="paging.total"
                   @current-change="getList" @size-change="getList"/>
  </div>

</template>
