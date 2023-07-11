<script setup>
import {cancel, list, orderExport, shopList, waitDelivery, doDelivery, getAdvisorList, getOrderByPickupCode, sum} from '@/api/order'
import {Constants, hasPermission, PermissionConstants} from '@/api/Constants'
import {parseTime} from '@/utils'
import {onMounted, reactive, ref} from 'vue';
import noticeLock from './noticeLock.vue'
import selectConfig from './selectConfig.vue'
import selectShop from './selectShop.vue'
import detail from './detail.vue'
import createOrder from './create.vue'
import batch from './batch.vue'
import delivery from './delivery.vue'
import {isShop, isAdmin, isCustomer, shop, isAdvisor, isDealer} from '../../utils/auth'
import {View, DocumentAdd, MessageBox} from "@element-plus/icons-vue";
import {MessageBoxInputValidator} from "element-plus/es/components/message-box/src/message-box.type";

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
const searchForm = reactive({status: "-1"})
const showDialog = ref(false)
const lockRef = ref(null)

const showSelectShopDialog = ref(false)
const selectShopRef = ref(null)

const showSelectConfigDialog = ref(false)
const selectConfigRef = ref(null)

const showDetailDialog = ref(false)
const detailRef = ref(null)

const showCreateOrderDialog = ref(false)
const createOrderRef = ref(null)

const showBatchDialog = ref(false)
const createBatchRef = ref(null)

const showDeliveryDialog = ref(false)
const deliveryRef = ref(null)


const multipleTableRef = ref(null)
const tableDataOri = ref([])
const tableData = ref([])
const multipleSelection = ref([])
const currentOrder = ref(null)
const currentOrderPickupCode = ref(null)
const pageSum = ref({"-1": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0})
const currentStatus = ref("-1")

const statusMap = {
  '-1': '全部',
  '0': '待支付',
  '1': '待锁单',
  '2': '已锁单',
  '3': '已取消',
  '4': '待交付',
  '5': '已交付'
}
const payTypeMap = {
  1: '微信',
  2: '门店支付',
  3: '其他支付'
}
const payStatusMap = {
  0: '创建', 1: '支付成功', 2: '关闭', 3: '退款',
}
const shops = ref([])
const currentshops = ref([]) //根据车型过滤
const advisors = ref([])

const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})

// 列表请求
const getList = async () => {
  tableDataOri.value = []
  tableData.value = []
  const params = {...searchForm}
  if (params.payTime && params.payTime.length > 1) {
    params.payStartTime = parseTime(params.payTime[0])
    params.payEndTime = parseTime(params.payTime[1])
    params.payTime = undefined
  }
  /*if (params.lockTime && params.lockTime.length > 1) {
    params.lockStartTime = parseTime(params.lockTime[0])
    params.lockEndTime = parseTime(params.lockTime[1])
    params.lockTime = undefined
  }
*/
  if (params.lockTime && params.lockTime.length > 1) {
    params.startLockTime = parseTime(params.lockTime[0])
    params.endLockTime = parseTime(params.lockTime[1])
    params.lockTime = undefined
  }
  if (params.createTime && params.createTime.length > 1) {
    params.startCreateTime = parseTime(params.createTime[0])
    params.endCreateTime = parseTime(params.createTime[1])
    params.createTime = undefined
  }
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

const getSum = async () => {
  const params = {...searchForm}
  params.status = -1
  if (params.payTime && params.payTime.length > 1) {
    params.payStartTime = parseTime(params.payTime[0])
    params.payEndTime = parseTime(params.payTime[1])
    params.payTime = undefined
  }
/*  if (params.lockTime && params.lockTime.length > 1) {
    params.lockStartTime = parseTime(params.lockTime[0])
    params.lockEndTime = parseTime(params.lockTime[1])
    params.lockTime = undefined
  }*/
  if (params.lockTime && params.lockTime.length > 1) {
    params.startLockTime = parseTime(params.lockTime[0])
    params.endLockTime = parseTime(params.lockTime[1])
    params.lockTime = undefined
  }
  if (params.createTime && params.createTime.length > 1) {
    params.startCreateTime = parseTime(params.createTime[0])
    params.endCreateTime = parseTime(params.createTime[1])
    params.createTime = undefined
  }
  // 接口请求
  const {data} = await sum({...params})
  pageSum.value = {"-1": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
  if (data) {
    for (const m of data) {
      pageSum.value[m.status] = m.sum
      pageSum.value["-1"] += m.sum
    }
  }
}
const refresh = () => {
  getList()
  getSum()
}

const search = () => {
  paging.curPage = 1
  currentStatus.value = searchForm.status
  getList()
  getSum()
}
const reset = () => {
  searchRef.value.resetFields()
  // 无法把空间中的第一时间置空 ，需要高改控件
  // searchRef.value.createTime = null
  // searchRef.value.lockTime = null
  // searchRef.value.payTime = null


  search()
}
const selectStatus = (status) => {
  currentStatus.value = status
  searchForm.status = status
  paging.curPage = 1
  getList()
  getSum()
}

const getShop = async () => {
  const {data} = await shopList()
  shops.value = data
}

const getAdvisor = async () => {
  if (!shopShow.value) {
    return
  }
  const {data} = await getAdvisorList({shopId: shop().id})
  advisors.value = data
}


const selectionChange = (val) => {
  multipleSelection.value = val
}

// 当前页变化
const currentChange = () => {
  getList()
}

// 每页显示条数变化
const sizeChange = () => {
  getList()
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

const operExport = async () => {
  const params = {...searchForm}
  if (params.payTime && params.payTime.length > 1) {
    params.payStartTime = parseTime(params.payTime[0])
    params.payEndTime = parseTime(params.payTime[1])
    params.payTime = undefined
  }
/*  if (params.lockTime && params.lockTime.length > 1) {
    params.lockStartTime = parseTime(params.lockTime[0])
    params.lockEndTime = parseTime(params.lockTime[1])
    params.lockTime = undefined
  }*/

  if (params.lockTime && params.lockTime.length > 1) {
    params.startLockTime = parseTime(params.lockTime[0])
    params.endLockTime = parseTime(params.lockTime[1])
    params.lockTime = undefined
  }
  if (params.createTime && params.createTime.length > 1) {
    params.startCreateTime = parseTime(params.createTime[0])
    params.endCreateTime = parseTime(params.createTime[1])
    params.createTime = undefined
  }

  const res = await orderExport(params)
  const link = document.createElement('a')
  //定义文件名
  const fileName = "订单数据.xlsx";  //后面必须加.xlsx，否则文件导出打开会提示文损坏之类的....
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

const setLockOrder = () => {
  showDialog.value = true
}

const showSelectShop = (order) => {
  //过滤门店
  currentshops.value = []
  for (const s of shops.value) {
    if (order.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
      if (s.level === 2) {
        currentshops.value.push(s)
      }
    }
    if (order.motorcycleSeries === Constants.MotorcycleSeries_JJL450) {
      if (s.level === 1 || s.level === 2) {
        currentshops.value.push(s)
      }
    }
  }
  currentOrder.value = order
  showSelectShopDialog.value = true
}

const showSelectConfig = (order) => {
  currentOrder.value = order
  showSelectConfigDialog.value = true
}

const showDetail = (order) => {
  currentOrder.value = order
  showDetailDialog.value = true
}

const showBatch = () => {
  showBatchDialog.value = true
}

const showCreateOrder = () => {
  showCreateOrderDialog.value = true
}

// const handleCommand = (command) => {
//   if (multipleSelection.value.length === 0) {
//     ElMessage.warning('请选择订单')
//     return
//   }
//   if (command === 'export') {
//     // 执行导出
//     operExport()
//   }
// }
const getMessage = (row) => {
  let v = ""
  if (row.motorcycleSeries === Constants.MotorcycleSeries_HQ500) {
    v = row.motorcycleSeries + row.motorcycleType + " - " + row.motorcycleColor + "-" + row.motorcycleConfig
  }
  if (row.motorcycleSeries === Constants.MotorcycleSeries_JJL450) {
    v = row.motorcycleSeries + " - " + row.motorcycleColor
  }
  const s = row.province + "-" + row.city + "-" + row.district + " " + row.shopName
  const u = row.username + row.phone
  let message = `
        订单: ${row.orderNum}<br>
        车型: ${v}<br>
        交付门店: ${s}<br>
        订车人: ${u}<br>
        `
  message = message.replaceAll("-null", "")
  message = message.replaceAll("null", "")
  return message
}
const operWaitDelivery = (row) => {
  ElMessageBox.confirm(
      getMessage(row) + "设置为出厂待交付状态",
      '出厂',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        dangerouslyUseHTMLString: true,
      }
  ).then(async () => {
    const {message} = await waitDelivery({id: row.id})
    ElMessage.success(message)
    getList()
  }).catch(() => {
  })
}

const validatorPickUpCode = (code) => {
  return code && code.length === 4
}

const operDoDelivery = (row) => {
  currentOrder.value = row
  currentOrderPickupCode.value = null
  showDeliveryDialog.value = true
}

const operGetOrderByPickupCode = () => {

  ElMessageBox.prompt(
      "",
      '交付',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputType: 'text',
        inputPlaceholder: '请输入提车码',
        dangerouslyUseHTMLString: true,
      }
  ).then(async ({value}) => {
    if (!validatorPickUpCode(value)) {
      ElMessage.error("请输入四位提车码")
      operGetOrderByPickupCode()
      return
    }
    const {data} = await getOrderByPickupCode({pickupCode: value})
    if (!data) {
      ElMessage.error("没有找到对应的订单")
      operGetOrderByPickupCode()
      return
    }
    currentOrder.value = data
    currentOrderPickupCode.value = value
    showDeliveryDialog.value = true

  }).catch(() => {
  })
}
const shopCanShow = (order) => {
  // 由当前门店创建的订单
  // 待锁单状态
  // 订单上无user_id
  const shopId = shop() ? shop().id : null
  if ((order.userId === undefined || order.userId === null || order.userId === 0)
      && order.status === 1
      && order.shopId === shopId) {
    return true
  }
  return false
}

onMounted(() => {
  search()
  getShop()
  getAdvisor()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="搜索" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="订单编号/用户姓名/手机号/身份证号" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="交付门店" prop="shopId" v-if="showAll || dealerShow">
        <el-select v-model="searchForm.shopId" placeholder="请选择" clearable filterable>
          <el-option v-for="item in shops" :key="item.id" :label="item.shopName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="服务顾问" prop="advisorId" v-if="shopShow">
        <el-select v-model="searchForm.advisorId" placeholder="请选择" clearable filterable>
          <el-option label="选择" value="-1"/>
          <el-option v-for="item in advisors" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="预售编号" prop="code" v-if="showAll">
        <el-input v-model="searchForm.code" placeholder="请输入"/>
        <!-- <el-select v-model="searchForm.code" placeholder="请选择" clearable filterable></el-select> -->
      </el-form-item>
      <el-form-item label="车系" prop="status" v-if="showAll || shopShow || advisorShow || dealerShow">
        <el-select v-model="searchForm.motorcycleSeries" placeholder="请选择" clearable filterable>
          <el-option label="全部" value=""/>
          <el-option :label="Constants.MotorcycleSeries_HQ500" :value="Constants.MotorcycleSeries_HQ500"/>
          <el-option :label="Constants.MotorcycleSeries_JJL450" :value="Constants.MotorcycleSeries_JJL450"/>

        </el-select>
      </el-form-item>

      <!--
            <el-form-item label="状态" prop="status" v-if="showAll || shopShow" >
              <el-select v-model="searchForm.status" placeholder="请选择" clearable filterable>
                <el-option label="全部" value="-1"/>
                <el-option label="待锁单" value="1"/>
                <el-option label="已锁单" value="2"/>
                <el-option label="已退款" value="3"/>
                <el-option label="待交付" value="4"/>
                <el-option label="已交付" value="5"/>
              </el-select>
            </el-form-item>
      -->

      <el-form-item label="可否锁单" prop="lock" v-if="showAll">
        <el-select v-model="searchForm.lock" placeholder="请选择" clearable filterable>
          <el-option label="全部" value="-1"/>
          <el-option label="是" value="1"/>
          <el-option label="否" value="0"/>
        </el-select>
      </el-form-item>
      <el-form-item label="openid" prop="openid" v-if="showAll">
        <el-select v-model="searchForm.openid" placeholder="请选择" clearable filterable>
          <el-option label="全部" value="-1"/>
          <el-option label="已绑定" value="1"/>
          <el-option label="未绑定" value="0"/>
        </el-select>
      </el-form-item>
      <el-form-item label="支付时间" prop="payTime" v-if="showAll">
        <el-date-picker
            v-model="searchForm.payTime"
            type="datetimerange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
        />
      </el-form-item>
      <!--      <el-form-item label="锁单开始" prop="lockTime" v-if="showAll">
              <el-date-picker
                  v-model="searchForm.lockTime"
                  type="datetimerange"
                  range-separator="-"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
              />
            </el-form-item>-->


      <el-form-item label="锁单时间" prop="lockTime">
        <el-date-picker
            v-model="searchForm.lockTime"
            type="datetimerange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
        />
      </el-form-item>


      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
            v-model="searchForm.createTime"
            type="datetimerange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
        />
      </el-form-item>


    </el-form>
  </div>

  <div class="toolbar">
    <el-button type="primary" icon="search" @click="search">筛选</el-button>
    <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
    <el-button v-if="has(p.OrderLockNotify)" type="primary" icon="Lock" @click="setLockOrder">通知锁单</el-button>
    <el-button v-if="has(p.OrderBatchExfactory)" type="primary" icon="search" @click="showBatch">批量出厂</el-button>
    <el-button v-if="has(p.OrderCreate)" type="primary" icon="DocumentAdd" @click="showCreateOrder">创建订单</el-button>
    <el-button v-if="has(p.OrderDelivery)" type="primary" icon="DocumentAdd" @click="operGetOrderByPickupCode">交付</el-button>
    <el-button v-if="has(p.OrderExport)" type="primary" icon="Top" @click="operExport">导出</el-button>
    <!-- <el-dropdown @command="handleCommand">
        <el-button>
            批量操作<el-icon class="el-icon--right"><arrow-down /></el-icon>
        </el-button>
        <template #dropdown>
            <el-dropdown-menu>
                <el-dropdown-item command="export">导出</el-dropdown-item>
            </el-dropdown-menu>
        </template>
    </el-dropdown> -->
  </div>
  <div class="toolbar">
    <el-form>
      <el-form-item label="">
        <el-button-group>
          <el-button :type="currentStatus === '-1'?'primary':''" @click="selectStatus('-1')">全部（{{ pageSum["-1"] }}）</el-button>
          <el-button :type="currentStatus === '1'?'primary':''" @click="selectStatus('1')">待锁单（{{ pageSum["1"] }}）</el-button>
          <el-button :type="currentStatus === '2'?'primary':''" @click="selectStatus('2')">已锁单（{{ pageSum["2"] }}）</el-button>
          <el-button :type="currentStatus === '4'?'primary':''" @click="selectStatus('4')">待交付（{{ pageSum["4"] }}）</el-button>
          <el-button :type="currentStatus === '5'?'primary':''" @click="selectStatus('5')">已交付（{{ pageSum["5"] }}）</el-button>
          <el-button :type="currentStatus === '3'?'primary':''" @click="selectStatus('3')" v-if="false">已取消（{{ pageSum["3"] }}）</el-button>
        </el-button-group>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="订单编号">
        <template #default="scope">
          <a @click="showDetail(scope.row)" href="javascript:return" style="color: blue">{{ scope.row.orderNum }}</a>
        </template>
      </el-table-column>
      <el-table-column label="用户">
        <template #default="scope">
          <div>
            <span>{{ scope.row.username }}</span>
            <span>{{ scope.row.phone }}</span>
          </div>
          <div>
            {{ scope.row.idCard }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="配置">
        <template #default="scope">
          <span>{{ scope.row.motorcycleSeries }}</span>
          <span>{{ scope.row.motorcycleSeries === Constants.MotorcycleSeries_HQ500 ? "-" : "" }}</span>
          <span>{{ scope.row.motorcycleSeries === Constants.MotorcycleSeries_HQ500 ? scope.row.motorcycleType : "" }}</span>
          <span>-</span>
          <span>{{ scope.row.motorcycleColor }}</span>
          <span>{{ scope.row.motorcycleSeries === Constants.MotorcycleSeries_HQ500 ? "-" : "" }}</span>
          <span>{{ scope.row.motorcycleSeries === Constants.MotorcycleSeries_HQ500 ? scope.row.motorcycleConfig : "" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="交付门店">
        <template #default="scope">
          <div>{{ scope.row.province }}-{{ scope.row.city }}-{{ scope.row.district }}</div>
          <div>
            {{ scope.row.shopName }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="支付信息">
        <template #default="scope">
          <div>{{ scope.row.payTime }}</div>
          <div>{{ payTypeMap[scope.row.payType] }} {{ !scope.row.payAmount ? "" : scope.row.payAmount + "元" }}</div>
          <div>{{ scope.row.payNo }}</div>
        </template>
      </el-table-column>
      <el-table-column label="锁单期">
        <template #default="scope">
          <div>{{ scope.row.lockStartTime }}</div>
          <div>{{ scope.row.lockEndTime }}</div>
          <div>{{ scope.row.lockType === 1 ? "B锁" : "A锁" }}</div>
        </template>
      </el-table-column>
      <el-table-column label="锁单时间" prop="lockTime"/>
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
          <view style="display: flex;flex-flow: wrap;">
            <el-button class="el-button-c" v-if="( has(p.OrderCancel) || shopCanShow(scope.row)) && (scope.row.status !== 3)" type="primary" plain @click="operCancel(scope.row.id)">取消
            </el-button>
            <el-button class="el-button-c" v-if="( has(p.OrderExfactory) ) && scope.row.status === 2" type="primary" plain @click="operWaitDelivery(scope.row)">出厂</el-button>
            <el-button class="el-button-c" v-if="(has(p.OrderDelivery) ) && (scope.row.status === 4)" type="primary" plain @click="operDoDelivery(scope.row)">交付</el-button>
            <el-button class="el-button-c" v-if="( has(p.OrderUpdateConfig)||  shopCanShow(scope.row)) && (scope.row.status !== 3)" type="primary" plain @click="showSelectConfig(scope.row)">修改配置</el-button>
            <el-button class="el-button-c" v-if="(has(p.OrderUpdateShop) ) && (scope.row.status !== 3)" type="primary" plain @click="showSelectShop(scope.row)">修改门店</el-button>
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

  <noticeLock ref="lockRef" v-model:showDialog="showDialog" :multipleSelection="multipleSelection" @refresh="refresh"/>
  <selectShop ref="selectShopRef" v-model:showDialog="showSelectShopDialog" :order="currentOrder" :shoplist="currentshops" @refresh="refresh"/>
  <selectConfig ref="selectConfigRef" v-model:showDialog="showSelectConfigDialog" :order="currentOrder" @refresh="refresh"/>
  <detail ref="detailRef" v-model:showDialog="showDetailDialog" :order="currentOrder" @refresh="refresh"/>
  <createOrder ref="createOrderRef" v-model:showDialog="showCreateOrderDialog" @refresh="refresh"/>
  <batch ref="createBatchRef" v-model:showDialog="showBatchDialog" @refresh="refresh" @showDetail="showDetail"/>
  <delivery ref="deliveryRef" v-model:showDialog="showDeliveryDialog" @refresh="refresh" :order="currentOrder" :pickupCode="currentOrderPickupCode"/>
</template>