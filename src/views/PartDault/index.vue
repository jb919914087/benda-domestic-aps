<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {pageQueryPartDault, updatePartDault, importPartDaultTemplate, importPartDault} from "@/api/partDault.js";
import PartDaultDialog from "./PartDaultDialog.vue"
import {exportExcel} from "@/utils/index.js";

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({
  partNumber: '',
  partName: '',
  faultDescription: '',
  status: null,
})
const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
const showDialogCreatePartDault = ref(false)
const dialogCreatePartDault = ref({})
const statuss = ref([
  {id: null, name: "全部"},
  {id: 0, name: "停用"},
  {id: 1, name: "启用"},
])
const showExpandSearch = ref(true)

const initData = async () => {
  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  const {curPage, pageSize} = paging
  // 组装搜索关键字（向后端兼容）
  if (params.partNumber || params.partName || params.faultDescription) {
    params.searchKey = [params.partNumber, params.partName, params.faultDescription].filter(s => s).join(' ')
  }
  const {data} = await pageQueryPartDault({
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
  searchForm.partNumber = ''
  searchForm.partName = ''
  searchForm.faultDescription = ''
  searchForm.status = null
  searchRef.value.resetFields()
  search()
}

// 多选
const selectionChange = (val) => {
  multipleSelection.value = val
}

const createPartDault = () => {
  dialogCreatePartDault.value.initData({})
  showDialogCreatePartDault.value = true
}
const editPartDault = (m) => {
  dialogCreatePartDault.value.initData(JSON.parse(JSON.stringify(m)))
  showDialogCreatePartDault.value = true
}
const stopPartDault = async (m) => {
  m.status = !m.status
  await changeVisible(m)
}
const delPartDault = async (m) => {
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
    await updatePartDault(m)
    await getList()
  }).catch(() => {
  })
}
const changeVisible = async (m) => {
  await updatePartDault(m)
}

// 批量操作
const batchEnable = async () => {
  if (multipleSelection.value.length === 0) {
    ElMessage.warning('请先选择要启用的数据')
    return
  }
  for (const item of multipleSelection.value) {
    item.status = true
    await updatePartDault(item)
  }
  ElMessage.success('批量启用成功')
  await getList()
}

const batchDisable = async () => {
  if (multipleSelection.value.length === 0) {
    ElMessage.warning('请先选择要停用的数据')
    return
  }
  for (const item of multipleSelection.value) {
    item.status = false
    await updatePartDault(item)
  }
  ElMessage.success('批量停用成功')
  await getList()
}

const batchDelete = async () => {
  if (multipleSelection.value.length === 0) {
    ElMessage.warning('请先选择要删除的数据')
    return
  }
  ElMessageBox.confirm(
      `确定要删除选中的 ${multipleSelection.value.length} 条记录吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    for (const item of multipleSelection.value) {
      item.deleted = true
      await updatePartDault(item)
    }
    ElMessage.success('批量删除成功')
    await getList()
  }).catch(() => {
  })
}

// 下载导入模板
const downloadTemplate = async () => {
  const res = await importPartDaultTemplate()
  const url = window.URL.createObjectURL(new Blob([res]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', '配件故障导入模板.xlsx')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

// 导入处理
async function importPartDaultHandler(params) {
  const formData = new FormData();
  formData.append('file', params.file);
  await importPartDault(formData)
  ElMessage.success('导入成功')
  getList();
}

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="配件编号" prop="partNumber">
        <el-input v-model="searchForm.partNumber" placeholder="" style="width: 150px;"/>
      </el-form-item>
      <el-form-item label="配件名称" prop="partName">
        <el-input v-model="searchForm.partName" placeholder="" style="width: 200px;"/>
      </el-form-item>
      <el-form-item v-show="showExpandSearch" label="原因名称" prop="faultDescription">
        <el-input v-model="searchForm.faultDescription" placeholder="" style="width: 200px;"/>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="searchForm.status" placeholder="全部" clearable filterable style="width: 100px;">
          <el-option v-for="item in statuss" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="reset">重置</el-button>
        <el-button type="primary" @click="search">查询</el-button>
        <span class="expand-btn" @click="showExpandSearch = !showExpandSearch">{{ showExpandSearch ? '收起' : '展开' }}
          <el-icon><component :is="showExpandSearch ? 'ArrowUp' : 'ArrowDown'"/></el-icon>
        </span>
      </el-form-item>
    </el-form>
  </div>

  <!-- 工具栏 -->
  <div class="toolbar">
    <el-button type="primary" @click="createPartDault" v-if="has(p.updatePartDault)">+ 新增</el-button>
    <el-upload
        class="upload-demo"
        action="action"
        accept=".xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
        :limit="1"
        :auto-upload="true"
        :http-request="importPartDaultHandler"
        :show-file-list="false"
    >
      <el-button type="primary" icon="Upload">批量导入</el-button>
    </el-upload>
    <el-button type="primary" icon="Download" @click="downloadTemplate">下载导入模板</el-button>
    <el-button type="primary" @click="batchEnable" v-if="has(p.updatePartDault)">批量启用</el-button>
    <el-button type="primary" @click="batchDisable" v-if="has(p.updatePartDault)">批量停用</el-button>
    <el-button type="danger" @click="batchDelete" v-if="has(p.updatePartDault)">批量删除</el-button>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
      <el-table-column type="selection" width="50" align="center"/>
      <el-table-column label="配件编号" prop="partNumber"/>
      <el-table-column label="配件名称" prop="partName"/>
      <el-table-column label="原因名称" prop="faultDescription"/>
      <el-table-column label="状态" width="100" align="center">
        <template #default="scope">
          <span :style="{color: scope.row.status ? '#13ce66': '#999'}">
            {{ scope.row.status ? '● 启用' : '○ 停用' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="排序" prop="sortOrder" width="80" align="center"/>
      <el-table-column label="操作" width="180" align="center">
        <template #default="scope" v-if="has(p.updatePartDault)">
          <el-link type="primary" @click="editPartDault(scope.row)" style="margin-right: 12px;">编辑</el-link>
          <el-link type="primary" @click="stopPartDault(scope.row)" style="margin-right: 12px;">{{ scope.row.status ? '停用' : '启用' }}</el-link>
          <el-link type="danger" @click="delPartDault(scope.row)">删除</el-link>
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

  <PartDaultDialog ref="dialogCreatePartDault" v-model:showDialog="showDialogCreatePartDault" @refresh="getList"/>
</template>
<style lang="less" scoped>
.toolbar {
  padding: 8px 0;
  display: flex;
  gap: 8px;

  .el-button {
    margin-left: 0;
  }

  .upload-demo {
    display: inline-block;
  }
}

.expand-btn {
  cursor: pointer;
  color: #409eff;
  font-size: 13px;
  margin-left: 10px;
  user-select: none;
}
</style>
