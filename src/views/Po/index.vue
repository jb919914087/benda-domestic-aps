<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {cancel, exportPo, exportPoDetails, pageQueryPo, pageSumPo} from "@/api/po";
import {useRoute, useRouter} from "vue-router";
import {listShop} from "@/api/dict";
import {parseTime, postDMSOpenTab} from "@/utils";
import {useAppStore} from "@/Stores/App";
import PartLabel from "@/components/Label/PartLabel.vue";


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
  "4": "已完结"
}
const pageSum = ref({"-100": 0, "-2": 0, "-1": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0})
const currentStatus = ref("-1")

const initData = async () => {

  shops.value = (await listShop()).data
  for (const o of shops.value) {
    shopMap[o.id] = o
  }

  setTimeout(getList, 0)
  setTimeout(getSum, 0)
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
  searchForm.status = null
  await getSum()
}
const reset = () => {
  searchRef.value.resetFields()
  search()
}

const exportExcel = async () => {
  const params = getParams()
  // 接口请求
  const res = await exportPo({...params,})
  const link = document.createElement('a')
  //定义文件名
  const fileName = "采购单数据.xlsx";  //后面必须加.xlsx，否则文件导出打开会提示文损坏之类的....
  // const fileName = '自定义命名的表格名' + new Date().getTime()+'.xlsx';  //返回时间戳
  //  blob(size,type) Blob构造函数，接受两个参数。第一个参数是一个包含实际数据的数组，第二个参数是数据的类型(注：有的需要res.data看后台返回的实际数据参数了)
  let blob = new Blob([res], {type: 'application/vnd.ms-excel'})
  //如果您设置 display:none，将隐藏整个元素，如果您设置 visibility:hidden，元素的内容将不可见，但元素保持原来的位置和大小。
  link.style.display = 'none'
  //URL.createObjectURL() 静态方法会创建一个 DOMString，其中包含一个表示参数中给出的对象的URL。这个 URL 的生命周期和创建它的窗口中的 document 绑定。这个新的URL 对象表示指定的 File 对象或 Blob 对象。该URL可用于指定源 object(blob)的内容。
  link.href = URL.createObjectURL(blob)
  //download="filename" 属性规定被下载的超链接目标。filename规定作为文件名来使用的文本。
  link.download = fileName //下载的文件名
  //link(a)是一个dom元素（一个标签），向body中插入了一个dom(a)元素。
  document.body.appendChild(link)
  //创建一个a链接 使用a.click()模拟点击
  link.click()
  //removeChild() 方法指定元素的某个指定的子节点。以 Node 对象返回被删除的节点，如果节点不存在则返回 null。
  document.body.removeChild(link)
}

const exportDetailsExcel = async () => {
  const params = getParams()
  // 接口请求
  const res = await exportPoDetails({...params,})
  const link = document.createElement('a')
  //定义文件名
  const fileName = "采购单明细数据.xlsx";  //后面必须加.xlsx，否则文件导出打开会提示文损坏之类的....
  // const fileName = '自定义命名的表格名' + new Date().getTime()+'.xlsx';  //返回时间戳
  //  blob(size,type) Blob构造函数，接受两个参数。第一个参数是一个包含实际数据的数组，第二个参数是数据的类型(注：有的需要res.data看后台返回的实际数据参数了)
  let blob = new Blob([res], {type: 'application/vnd.ms-excel'})
  //如果您设置 display:none，将隐藏整个元素，如果您设置 visibility:hidden，元素的内容将不可见，但元素保持原来的位置和大小。
  link.style.display = 'none'
  //URL.createObjectURL() 静态方法会创建一个 DOMString，其中包含一个表示参数中给出的对象的URL。这个 URL 的生命周期和创建它的窗口中的 document 绑定。这个新的URL 对象表示指定的 File 对象或 Blob 对象。该URL可用于指定源 object(blob)的内容。
  link.href = URL.createObjectURL(blob)
  //download="filename" 属性规定被下载的超链接目标。filename规定作为文件名来使用的文本。
  link.download = fileName //下载的文件名
  //link(a)是一个dom元素（一个标签），向body中插入了一个dom(a)元素。
  document.body.appendChild(link)
  //创建一个a链接 使用a.click()模拟点击
  link.click()
  //removeChild() 方法指定元素的某个指定的子节点。以 Node 对象返回被删除的节点，如果节点不存在则返回 null。
  document.body.removeChild(link)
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


onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="采购单号" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="采购单号/配件名称/配件编号" style="width: 270px;"/>
      </el-form-item>

      <el-form-item label="采购门店" prop="shopId">
        <el-select v-model="searchForm.shopId" placeholder="选择" clearable filterable @change="search">
          <el-option v-for="item in shops" :key="item.id" :label="item.id +' '+ item.shopName" :value="item.id"/>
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
        <el-button type="primary" icon="search" @click="exportExcel" v-if="has(p.exportPo)">导出列表</el-button>
        <el-button type="primary" icon="search" @click="exportDetailsExcel" v-if="has(p.exportPoDetails)">导出明细</el-button>
        <el-button type="primary" icon="search" @click="createPo" v-if="has(p.poCreate)">创建采购单</el-button>
        <el-button type="primary" icon="search" @click="printPartLabel" v-if="has(p.printPoPart)">打印标签</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="toolbar">
    <el-form>
      <el-form-item label="" v-if="has(p.pageQueryPo)">
        <el-button-group>
          <el-button :type="currentStatus === -100?'primary':''" @click="selectStatus(-100)">全部（{{ pageSum["-100"] }}）</el-button>
          <el-button :type="currentStatus === 1?'primary':''" @click="selectStatus(1)">待审核（{{ pageSum["1"] }}）</el-button>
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
      <el-table-column label="采购门店">
        <template #default="scope">{{ scope.row.storeId }} {{ scope.row.storeName }}</template>
      </el-table-column>
      <el-table-column label="采购金额" prop="orderAmount"></el-table-column>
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
      <el-table-column label="备注" prop="remarks"></el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <div style="display: flex;flex-direction: column; justify-content: center;align-items: center;">
          <el-button style="margin: 2px" size="small" @click="detailPo(scope.row)" v-if="has(p.getPoDto)">详情</el-button>
          <el-button style="margin: 2px" size="small" @click="cancelPo(scope.row)" v-show="scope.row.status === 1 || scope.row.status === 2" v-if="has(p.poCancel)">取消</el-button>
          <el-button style="margin: 2px" size="small" @click="printPartLabel(scope.row)" v-if="has(p.printPoPart)">打印标签</el-button>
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
</template>