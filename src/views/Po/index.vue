<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, onUnmounted, reactive, ref} from 'vue';
import {cancel, exportPo, exportPoDetails, pageQueryPo, pageSumPo} from "@/api/po";
import {useRoute, useRouter} from "vue-router";
import {listShop} from "@/api/dict";
import {exportExcel, parseTime, postDMSOpenTab, selectHandleInput} from "@/utils";
import {useAppStore} from "@/Stores/App";
import PartLabel from "@/components/Label/PartLabel.vue";
import {isAdmin} from "@/utils/auth";
import ErpOrder from "@/views/Po/ErpOrder.vue";
import PoDelivery2 from "@/views/Po/PoDelivery2.vue";
import {listAccType} from "@/api/acc";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";


const router = useRouter()
const route = useRoute()
const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])
const partLabelRef = ref()
const makeErpOrderRef = ref()
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})

const shops = ref([])
const shopMap = {}
const statusMap = {
  "-2": "拒绝",
  "-1": "已取消",
  "0": "待支付",
  "1": "待审核",
  "2": "待发货",
  "3": "发货中",
  "4": "已完结",
  "5": "待制单"
}
const pageSum = ref({"-100": 0, "-2": 0, "-1": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0})
const currentStatus = ref("-1")

const admin = ref(false)

const poDelivery2Ref = ref()
const accTypes = ref([])
const accTypeMap = {}
// 运费方式
const logisticsWayMap = ref({
  0: "普通到付", 1: "包邮", 2: "顺丰加急到付"
})

const initData = async () => {
  admin.value = isAdmin()
  shops.value = (await listShop()).data
  for (const o of shops.value) {
    shopMap[o.id] = o
  }

  accTypes.value = (await listAccType()).data
  for (const o of accTypes.value) {
    accTypeMap[o.id] = o
  }
  searchForm.brand = BRAND_OPTIONS[0].value

   getList()
   getSum()

}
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
  const {data} = await pageQueryPo(params)
  tableData.value = data.list || []
  paging.total = +data.total || 0

}
const getSum = async () => {
  const params = getParams()
  const {data} = await pageSumPo(params)
  pageSum.value = {"-100": 0, "-2": 0, "-1": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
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
const reset = () => {
  searchRef.value.resetFields()
  search()
}

const exportListExcel = async () => {
  const poIdList = []
  if (multipleSelection.value.length >0) {
    for (const po of multipleSelection.value) {
      poIdList.push(po.id)
    }
  }
  const params = getParams()
  params.poIdList = poIdList.join(",")
  const res = await exportPo({...params,})
  exportExcel(res, "采购单数据")
}

const exportDetailsExcel = async () => {
  const poIdList = []
  if (multipleSelection.value.length >0) {
    for (const po of multipleSelection.value) {
      poIdList.push(po.id)
    }
  }
  const params = getParams()
  params.poIdList = poIdList.join(",")
  const res = await exportPoDetails({...params,})
  exportExcel(res, "采购单明细数据")
}


const detailPo = (m) => {

  if (useAppStore().indms) {
    const dmsUrl = "detailPo?id=" + m.id
    const iframeUrl = "/DetailPo?id=" + m.id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({
    path: "/DetailPo",
    query: {
      id: m.id,
      token: route.query.token
    }
  })

}
const createPo = () => {

  if (useAppStore().indms) {
    const dmsUrl = "poCreate"
    const iframeUrl = "/poCreate?1=1"
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({
    path: "/poCreate",
    query: {
      token: route.query.token
    }
  })

}

const cancelPo = async (m) => {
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

const selectionChange = (val) => {
  multipleSelection.value = val
}
const handleRowClick = (row) => {
  console.log('handleRowClick', row)
  // 从已选中数据中 判断当前点击的是否被选中
  const selected = multipleSelection.value.some(item => item.id === row.id)
  if (!selected) { // 不包含
    multipleSelection.value.push(row)
    multipleTableRef.value.toggleRowSelection(row, true);
  } else {
    multipleSelection.value = multipleSelection.value.filter((item) => item.id !== row.id)
    multipleTableRef.value.toggleRowSelection(row, false);
  }
}
const printPartLabel = (po) => {
  const poIdList = []
  if (po && po.id) {
    poIdList.push(po.id)
  } else {
    if (multipleSelection.value.length === 0) {
      ElMessageBox.alert('请选择需要打印的订单？', '提示', {confirmButtonText: '确定', type: 'warning',})
      return
    }
    for (const po of multipleSelection.value) {
      poIdList.push(po.id)
    }
  }
  partLabelRef.value.initData({poIdList})
}
const makeErpOrder = (po) => {
  const poIdList = []
  if (po && po.id) {
    poIdList.push(po.id)
  } else {
    if (multipleSelection.value.length === 0) {
      ElMessageBox.alert('请选择需要制单的订单？', '提示', {confirmButtonText: '确定', type: 'warning',})
      return
    }
    for (const po of multipleSelection.value) {
      poIdList.push(po.id)
    }
  }
  makeErpOrderRef.value.initData({poIdList})
}

const openDelivery = async (row) => {
  if (!has(p.poDelivery)) return
  const poId = row.id
  poDelivery2Ref.value.initData(poId)
}

const selectShop = ref({})

onMounted(() => {
  setTimeout(initData, 1000)
})
onUnmounted(() => {

})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="采购单号" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="采购单号/配件名称/配件编号" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="订单类型：" prop="orderType">
        <el-select v-model="searchForm.orderType" placeholder="选择" style="width: 140px;">
          <el-option label="配件订单" :value="0"/>
          <el-option label="装修订单" :value="1"/>
        </el-select>
      </el-form-item>
      <el-form-item label="采购门店" prop="shopId" v-show="shops.length > 0">
        <el-select ref="selectShop" v-model="searchForm.shopId" placeholder="选择" clearable filterable @change="search" @input="selectHandleInput">
          <el-option v-for="item in shops" :key="item.id" :label="item.id +' '+ item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="品牌" prop="brand">
        <el-select v-model="searchForm.brand" placeholder="品牌" filterable @change="search">
          <el-option v-for="item in BRAND_OPTIONS" :key="item.value" :label="item.label" :value="item.value"/>
        </el-select>
      </el-form-item>
      <el-form-item label="物流方式" prop="logisticsWay" v-if="admin">
        <el-select v-model="searchForm.logisticsWay" placeholder="选择" clearable filterable @change="search" @input="selectHandleInput">
          <el-option label="普通到付" value="0"/>
          <el-option label="包邮" value="1"/>
          <el-option label="顺丰加急到付" value="2"/>
        </el-select>
      </el-form-item>
      <el-form-item label="提交时间" prop="orderTime">
        <el-date-picker
            v-model="searchForm.orderTime"
            type="datetimerange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
        />
      </el-form-item>
      
      <br>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search" v-if="has(p.pageQueryPo)">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset" v-if="has(p.pageQueryPo)">重置</el-button>
        <el-button type="primary" icon="search" @click="exportListExcel" v-if="has(p.exportPo)">导出列表</el-button>
        <el-button type="primary" icon="search" @click="exportDetailsExcel" v-if="has(p.exportPoDetails)">导出明细</el-button>
        <el-button type="primary" icon="search" @click="createPo" v-if="has(p.poCreate)">创建采购单</el-button>
        <el-button type="primary" icon="search" @click="printPartLabel" v-if="admin && has(p.printPoPart)">打印标签</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="toolbar">
    <el-form>
      <el-form-item label="" v-if="has(p.pageQueryPo)">
        <el-button-group>
          <el-button :type="currentStatus === -100?'primary':''" @click="selectStatus(-100)">全部（{{ pageSum["-100"] }}）</el-button>
          <el-button :type="currentStatus === 1?'primary':''" @click="selectStatus(1)">待审核（{{ pageSum["1"] }}）</el-button>
          <el-button :type="currentStatus === 5?'primary':''" @click="selectStatus(5)" v-if="true">待制单（{{ pageSum["5"] }}）</el-button>
          <el-button :type="currentStatus === 2?'primary':''" @click="selectStatus(2)">待发货（{{ pageSum["2"] }}）</el-button>
          <el-button :type="currentStatus === 3?'primary':''" @click="selectStatus(3)">发货中（{{ pageSum["3"] }}）</el-button>
          <el-button :type="currentStatus === 4?'primary':''" @click="selectStatus(4)">已完结（{{ pageSum["4"] }}）</el-button>
          <el-button :type="currentStatus === -1?'primary':''" @click="selectStatus(-1)" v-if="false">已取消（{{ pageSum["-1"] }}）</el-button>
          <el-button :type="currentStatus === -2?'primary':''" @click="selectStatus(-2)" v-if="false">已拒绝（{{ pageSum["-2"] }}）</el-button>
        </el-button-group>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar" v-if="has(p.pageQueryPo)">
    <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange" @row-click="handleRowClick">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="采购单号" prop="orderNumber"></el-table-column>
      <el-table-column label="订单类型" prop="orderType">
        <template #default="scope">
          {{ scope.row.orderType === 0 ? "配件类型" : (scope.row.orderType === 1 ? "装修订单" : "其他") }}
        </template>
      </el-table-column>
      <el-table-column label="采购门店">
        <template #default="scope">{{ scope.row.storeId }} {{ scope.row.storeName }}</template>
      </el-table-column>
      <el-table-column label="品牌">
        <template #default="scope">
          <span>{{ getBrandLabel(scope.row.brand) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="采购金额" prop="orderAmount"></el-table-column>
      <el-table-column label="扣款账户">
        <template #default="scope">
          {{ accTypeMap[scope.row.accTypeId] ? accTypeMap[scope.row.accTypeId].name : "" }}
        </template>
      </el-table-column>
      <el-table-column label="发货进度">
        <template #default="scope">
          数量：{{ scope.row.shippedQuantity }} / {{ scope.row.quantity }}
          <br>
          样数：{{ scope.row.shippedTypeQuantity }} / {{ scope.row.typeQuantity }}
        </template>
      </el-table-column>
      <el-table-column label="提交时间" prop="orderTime">
        <template #default="scope">{{ scope.row.orderTime.replaceAll("T", " ") }}</template>
      </el-table-column>
      <el-table-column label="状态" prop="status">
        <template #default="scope">
          <span style="color: red" v-if="[2,3].includes(scope.row.status)">{{ statusMap[scope.row.status] }}</span>
          <span style="" v-else>{{ statusMap[scope.row.status] }}</span>
        </template>
      </el-table-column>
      <el-table-column label="物流方式" prop="status">
        <template #default="scope">
          <span>{{ logisticsWayMap[scope.row.logisticsWay] }}</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remarks" v-if="false"></el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <div style="display: flex;flex-direction: column; justify-content: center;align-items: center;">
            <el-button style="margin: 2px" size="small" @click="makeErpOrder(scope.row)" v-if="scope.row.status === 5 && has(p.poAudit)">制单</el-button>
            <el-button style="margin: 2px" size="small" @click="detailPo(scope.row)" v-if="has(p.getPoDto)">详情</el-button>
            <el-button style="margin: 2px" size="small" @click="openDelivery(scope.row)" v-if="(scope.row.status === 2 || scope.row.status === 3) && has(p.poDelivery)">发货</el-button>
            <el-button style="margin: 2px" size="small" @click="cancelPo(scope.row)" v-show="scope.row.status === 1 || scope.row.status === 2 || scope.row.status === 5" v-if="has(p.poCancel)">取消</el-button>
            <el-button style="margin: 2px" size="small" @click="printPartLabel(scope.row)" v-if="admin && has(p.printPoPart)">打印标签</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging" v-if="has(p.pageQueryPo)">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                   :total="paging.total"
                   @current-change="getList" @size-change="getList"/>
  </div>

  <PartLabel ref="partLabelRef"></PartLabel>
  <ErpOrder ref="makeErpOrderRef" @refresh="search"></ErpOrder>
  <PoDelivery2 ref="poDelivery2Ref" @refresh="search"></PoDelivery2>
</template>
