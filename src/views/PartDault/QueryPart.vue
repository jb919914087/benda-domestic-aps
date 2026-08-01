<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {reactive, ref} from 'vue';
import {pageQueryPart} from "@/api/part";

const has = (c) => hasPermission(c)
const p = PermissionConstants

const showDialog = ref(false)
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

const emits = defineEmits(['confirmAdd']);

const initData = async () => {
  showDialog.value = true
  multipleSelection.value = []
  search()
}

defineExpose({initData})

const confirm = () => {
  if (multipleSelection.value.length === 0) {
    ElMessage.warning('请选择配件')
    return
  }
  // 单选，取第一个
  const selected = JSON.parse(JSON.stringify(multipleSelection.value[0]))
  emits('confirmAdd', selected)
  handleClose()
}

const handleClose = () => {
  showDialog.value = false
  tableData.value = []
}

const selectionChange = (val) => {
  multipleSelection.value = val
}
const handleRowClick = (row) => {
  multipleTableRef.value.clearSelection()
  multipleTableRef.value.toggleRowSelection(row, true)
  multipleSelection.value = [row]
}

const getList = async () => {
  const params = {...searchForm, order: "created_time desc",
    excludeTypes: ["Sa", "PartLabour",   "McSeriesModel", "PartPartsDto", "PartRelationDto", "PartLog", "mcSeriesModelTypeIds"].join(',')}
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
  searchRef.value?.resetFields()
  search()
}
</script>
<template>
  <el-dialog v-model="showDialog" title="选择配件" width="1000px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="配件" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" style="width: 270px;"/>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="searchForm.status" placeholder="选择" clearable filterable>
            <el-option label="启用" :value="true"/>
            <el-option label="停用" :value="false"/>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="search">筛选</el-button>
          <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border highlight-current-row
                @selection-change="selectionChange" @row-click="handleRowClick">
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="分类">
          <template #default="scope">
            {{ scope.row.partCategory ? scope.row.partCategory.categoryName : "" }}
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="paging">
      <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                     :page-sizes="[10, 20, 50]" layout="total,prev,pager,next"
                     :total="paging.total"
                     @current-change="getList" @size-change="getList"/>
      <el-button type="primary" icon="Check" @click="confirm">确定</el-button>
    </div>
  </el-dialog>
</template>
<style lang="less" scoped>
.searchbar {
  border-top: #cccccc solid 1px;
  padding-top: 10px;
}
.tablebar {
  margin-top: 10px;
}
.paging {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 15px;
}
</style>
