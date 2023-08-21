<script setup>
import {list as protocolList} from '@/api/protocol'
import {list, del} from '@/api/manage'
import edit from './edit.vue'
import decorate from './decorate.vue'
import compare from './compare.vue'
import {ref, reactive, onMounted} from 'vue'

const searchRef = ref(null)
const searchForm = reactive({})

const multipleTableRef = ref(null)
const tableData = ref([])
const lockProtocolList = ref([])
const preSaleProtocolList = ref([])
const multipleSelection = ref([])

const editRef = ref(null)
const decorateRef = ref(null)
const compareRef = ref(null)

const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})

const showDialog = ref(false)
const showDecorateDialog = ref(false)
const showCompareDialog = ref(false)

// 列表请求
const getList = async () => {
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await list({
    ...searchForm,
    curPage,
    pageSize
  })
  tableData.value = data.list || []
  paging.total = +data.total || 0
}

// 列表请求
const getProtocolList = async () => {
  // 接口请求
  const {data} = await protocolList({})
  const data2 = []
  const data3 = []
  for (const p of data) {
    // 0: '用户隐私协议',
    // 1: '锁单协议',
    // 2: '预售协议'
    if (p.type === 0) {

    } else if (p.type === 1) {
      p.name = p.name || "锁单协议"
      data2.push(p)
    } else if (p.type === 2) {
      p.name = p.name || "预售协议"
      data3.push(p)
    }
  }
  lockProtocolList.value = data2 || []
  preSaleProtocolList.value = data3 || []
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

const operDel = (id) => {
  ElMessageBox.confirm(
      '确定要执行删除吗？此操作将不可恢复',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    const ids = id || multipleSelection.value.map(m => m.id).join(',')
    const {message} = await del(ids)
    ElMessage.success(message)
    multipleSelection.value = []
    getList()
  }).catch(() => {
  })
}

const operCompare = (row) => {
  compareRef.value.getDetail(row)
}
const operDecorate = (row) => {
  decorateRef.value.getDetail(row)
}

const operEdit = (row) => {
  editRef.value.getDetail(row)
}

const handleCommand = (command) => {
  if (multipleSelection.value.length === 0) {
    ElMessage.warning('请选择分类')
    return
  }
  if (command === 'del') {
    // 批量删除
    operDel()
  } else if (command === 'export') {
    // 执行导出
  }
}

onMounted(() => {
  getList()
  getProtocolList()
})
</script>
<template>
  <div class="toolbar">
    <el-button type="primary" icon="plus"
               @click="showDialog = true">新增
    </el-button>
  </div>
  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="预售编号">
        <template #default="scope">
          {{ scope.row.id }} （dms id:{{ scope.row.model.id }}）<br>
        </template>
      </el-table-column>
      <el-table-column label="预售车型" prop="model.seriesModel"/>
      <el-table-column label="开始时间" prop="startTime"/>
      <el-table-column label="锁单方式">
        <template #default="scope">
          {{ scope.row.lockType ===  0  ? '方式A' : ( scope.row.lockType === 1 ? '方式B' : '方式N' )}}<br>
          {{ scope.row.lockType ===  1  ? `T + ${scope.row.lockTime} hour` : '' }}
          {{ scope.row.lockType ===  0  ? `${scope.row.lockStartTime}  ` : '' }}<br>
          {{ scope.row.lockType ===  0  ? `  ${scope.row.lockEndTime} ` : '' }}
        </template>
      </el-table-column>
      <el-table-column label="订金" prop="deposit"/>
      <el-table-column label="数量" prop="quantity"/>
      <el-table-column label="销量" prop="sold"/>
      <el-table-column label="状态">
        <template #default="scope">
          {{ scope.row.status === 1 ? '开启' : '关闭' }}
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small" style="display: flex;flex-direction: column; width: 50%">
            <el-button type="primary" icon="Setting" @click="operCompare(scope.row)">差异</el-button>
            <el-button type="primary" icon="Setting" @click="operDecorate(scope.row)">装修</el-button>
            <el-button type="primary" icon="Edit" @click="operEdit(scope.row)">编辑</el-button>
            <el-button type="danger" icon="Delete" @click="operDel(scope.row.id)">删除</el-button>
          </el-button-group>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="paging.total"
                   @current-change="currentChange" @size-change="sizeChange"/>
  </div>

  <edit ref="editRef" v-model:showDialog="showDialog" v-model:lockProtocolList="lockProtocolList" v-model:preSaleProtocolList="preSaleProtocolList" @refresh="getList"/>
  <decorate ref="decorateRef" v-model:showDialog="showDecorateDialog" @refresh="getList"/>
  <compare ref="compareRef" v-model:showDialog="showCompareDialog" @refresh="getList"/>
</template>
<style lang="less" scoped>
.el-button {
  margin-bottom: 5px;
}
</style>
