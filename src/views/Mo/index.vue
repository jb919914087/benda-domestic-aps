<script setup>

import {reactive, ref} from "vue";
import {listShop} from "@/api/dict";
import {exportExcel, parseTime, postDMSOpenTab} from "@/utils";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";
import {exportMoDetails, pageQueryMo, pageSumMo} from "@/api/mo";
import {useRoute, useRouter} from "vue-router";
import {useAppStore} from "@/Stores/App";
import {cancel} from "@/api/mo";
import {hasPermission, PermissionConstants} from "@/api/Constants";

const has = (c) => hasPermission(c)
const p = PermissionConstants
const router = useRouter()
const route = useRoute()

const searchForm = reactive({})
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
const tableData = ref([])
const pageSum = ref({"-100": 0, "-1": 0, "0": 0, "1": 0})
const currentStatus = ref("-100")
const shops = ref([])
const initData = async () => {
  shops.value = (await listShop()).data
}
initData();


const getParams = (paging) => {
  const params = {...searchForm}
  if (params.orderTime && params.orderTime.length > 1) {
    params.beginReserveTime = parseTime(params.orderTime[0])
    params.endReserveTime = parseTime(params.orderTime[1])
    params.orderTime = undefined
  }
  if (paging) {
    params.curPage = paging.curPage
    params.pageSize = paging.pageSize
  }
  return params
}

const getSum = async () => {
  const params = getParams()
  params.status = null
  const {data} = await pageSumMo(params)
  pageSum.value = {"-100": 0, "-1": 0, "0": 0, "1": 0}
  if (data) {
    for (const m of data) {
      if (isNaN(m.sum)) continue
      pageSum.value[m.status] = m.sum
      pageSum.value["-100"] += m.sum
    }
  }
}

const getList = async () => {
  const params = getParams(paging)
  const {data} = await pageQueryMo(params)
  tableData.value = data.list || []
  paging.total = +data.total || 0

}

const selectStatus = async (status) => {
  currentStatus.value = status
  await getSum()
  paging.curPage = 1
  if (status === -100) {
    searchForm.status = null
  } else {
    searchForm.status = status
  }
  await getList()
}

const search = async () => {
  paging.curPage = 1
  await getList()
  await getSum()
}
search()

const exportListExcel = async () => {
  const params = getParams()
  const res = await exportMoDetails({...params,})
  exportExcel(res, "维保数据")
}

const detailMo = (m) => {

  if (useAppStore().indms) {
    const dmsUrl = "detailMo?id=" + m.id
    const iframeUrl = "/detailMo?id=" + m.id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({path: "/detailMo", query: {id: m.id}})
}

const editMo = (m) => {

  if (useAppStore().indms) {
    const dmsUrl = "moCreate?action=edit&id=" + m.id
    const iframeUrl = "/moCreate?action=edit&id=" + m.id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({path: "/moCreate", query: {action: "edit",id: m.id}})
}

const createMo = () => {

  if (useAppStore().indms) {
    const dmsUrl = "moCreate?action=new"
    const iframeUrl = "/moCreate?action=new"
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({path: "/moCreate", query: {action: "new"}})
}

const cancelMo = (m, fource) => {
  ElMessageBox.prompt(
      '输入取消原因',
      '确定要取消吗？',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async (res) => {
    if (!res.value) {
      cancelMo(m, fource)
      return;
    }
    await cancel([{id: m.id, remarks: res.value, fource}])
    await getList()
    await getSum()
  }).catch(async () => {
  })
}


</script>
<template>
  <div class="searchbar">
    <el-form :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="服务单号/车架号/用户手机号 "/>
      </el-form-item>
      <el-form-item label="项目">
        <el-select v-model="searchForm.orderType" placeholder="" clearable filterable>
          <el-option label="保养" value="by"/>
          <el-option label="维修" value="wx"/>
        </el-select>
      </el-form-item>
      <el-form-item label="服务门店">
        <el-select v-model="searchForm.storeId" placeholder="" clearable filterable>
          <el-option v-for="item in shops" :key="item.id" :label="item.id +' '+ item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="品牌">
        <el-select v-model="searchForm.brand" placeholder="" clearable filterable @change="search">
          <el-option v-for="item in BRAND_OPTIONS" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="来源">
        <el-select v-model="searchForm.orderSource" placeholder="" clearable filterable>
          <el-option label="APP" value="app"/>
          <el-option label="线下门店" value="store"/>
        </el-select>
      </el-form-item>
      <el-form-item label="评价">
        <el-select v-model="searchForm.commentScore" placeholder="" clearable filterable>
          <el-option label="未评论" value="-1"/>
          <el-option label="已评论" value="0"/>
        </el-select>
      </el-form-item>

      <el-form-item label="预约时间">
        <el-date-picker
            v-model="searchForm.orderTime"
            type="datetimerange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
        />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" @click="search">搜索</el-button>
        <el-button type="primary" @click="exportListExcel">导出</el-button>
        <el-button type="primary" @click="createMo">创建</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="toolbar">
    <el-form>
      <el-form-item label="">
        <el-button-group>
          <el-button :type="currentStatus === '-100'?'primary':''" @click="selectStatus(-100)">
            全部（{{ pageSum["-100"] }}）
          </el-button>
          <el-button :type="currentStatus === '0'?'primary':''" @click="selectStatus(0)">
            待服务（{{ pageSum["0"] }}）
          </el-button>
          <el-button :type="currentStatus === '1'?'primary':''" @click="selectStatus(1)">
            已完成（{{ pageSum["1"] }}）
          </el-button>
          <el-button :type="currentStatus === '-1'?'primary':''" @click="selectStatus(-1)">
            已取消（{{ pageSum["-1"] }}）
          </el-button>
        </el-button-group>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar">

    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="服务单号" width="200">
        <template #default="scope">
          <div>
            <span>{{ scope.row.orderNumber }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="项目" width="100px">
        <template #default="scope">
          <div>
            <span>{{ scope.row.orderType == 'by' ? "保养" : (scope.row.orderType == 'dj' ? "点检" : "维修") }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预约时间">
        <template #default="scope">
          <div>
            <span>{{ scope.row.scheduleUseName ?  scope.row.scheduleUseName: (scope.row.reserveTime ? scope.row.reserveTime.replaceAll("T", " ") : "") }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="用户">
        <template #default="scope">
          <div>
            <span>{{ scope.row.userName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="车型">
        <template #default="scope">
          {{ scope.row.mcSeriesModelName }}
        </template>
      </el-table-column>
      <el-table-column label="车辆">
        <template #default="scope">
          <div>
            <span>{{ scope.row.vin }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="里程KM">
        <template #default="scope">
          <div>
            <span>{{ scope.row.storeMileage }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="服务门店">
        <template #default="scope">
          <div>
            <span>{{ scope.row.storeId }}{{ scope.row.storeName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="品牌">
        <template #default="scope">
          <span>{{ getBrandLabel(scope.row.brand) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="来源" width="100px">
        <template #default="scope">
          <div>
            <span>{{ scope.row.orderSource == "app" ? "APP" : "线下门店" }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="评价" width="100px">
        <template #default="scope">
          <div>
            <span>{{ !scope.row.commentScore || scope.row.commentScore == -1 ? "未评价" : "已评价" }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100px">
        <template #default="scope">
          <div>
            <span>{{
                scope.row.status == -1 ? "已取消" : scope.row.status == 0 ? "待服务" : scope.row.status == 1 ? "已完成" : ""
              }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="100px">
        <template #default="scope">
          {{ scope.row.createdTime ? scope.row.createdTime.replaceAll("T", " ") : "" }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="250px">
        <template #default="scope">         
          <el-button style="margin: 2px" size="small" @click="detailMo(scope.row)">详情</el-button>
          <el-button style="margin: 2px" size="small" @click="editMo(scope.row)" 
                     v-if="scope.row.status === 0">编辑</el-button>
          <el-button style="margin: 2px" size="small" @click="cancelMo(scope.row,false)" 
                     v-if="scope.row.status === 0">取消</el-button>
          <el-button style="margin: 2px" size="small" @click="cancelMo(scope.row,true)" 
                     v-if="scope.row.status === 1 && has(p.updateFourceMo)">强制取消</el-button>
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
<style lang="less" scoped>
.footdialog {
  display: flex;
  justify-content: center;
}
</style>
