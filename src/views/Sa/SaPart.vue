<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {nextTick, onMounted, reactive, ref} from 'vue';
import {listAccTransactionType, listAccType, listEntityType, updateAccTransactionType} from "@/api/dict";
import {useRouter} from "vue-router";
import AccTransactionTypeEdit from "./AccTransactionTypeEdit.vue"

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])

const statusMap = {'-1': '冻结', '1': '正常'}
const entityTypes = ref([])
const accTypes = ref([])
const accTypeMap = {}
const showDialog = new ref(false)
const dialogRef = new ref()
const initData = async () => {
  entityTypes.value = (await listEntityType()).data
  accTypes.value = (await listAccType()).data
  for (const o of accTypes.value) {
    accTypeMap[o.id] = o
  }
  setTimeout(getList, 0)
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {data} = await listAccTransactionType({
    ...params,
  })
  tableData.value = data || []

}
const search = () => {
  getList()
}
const reset = () => {
  searchRef.value.resetFields()
  search()
}
const add = () => {
  nextTick(() => {
    dialogRef.value.initData({})
  })
}
const edit = (type) => {
  nextTick(() => {
    dialogRef.value.initData(type)
  })
}

const del = async (type) => {
  ElMessageBox.confirm(
      '确定要删除吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    type.deleted = true
    await updateAccTransactionType(type)
    await getList()
  }).catch(() => {
  })


}

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="流水类型/名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="" prop="accTypeId">
        <el-select v-model="searchForm.accTypeId" placeholder="账号类型" clearable filterable>
          <el-option v-for="item in accTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="" prop="transactionCategory">
        <el-select v-model="searchForm.transactionCategory" placeholder="收支类型" clearable filterable>
          <el-option label="收" value="1"/>
          <el-option label="支" value="-1"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        <el-button type="primary" icon="Add" @click="add"  v-if="has(p.updateAccTransactionType)">创建</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="类型Id">
        <template #default="scope">
          <div>
            <span>{{ scope.row.id }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.name }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="账号类型">
        <template #default="scope">
          <div>
            {{ accTypeMap[scope.row.accTypeId].name }}
          </div>
        </template>
      </el-table-column>

      <el-table-column label="收支类型">
        <template #default="scope">
          {{ scope.row.transactionCategory > 0 ? "收" : "支" }}
        </template>
      </el-table-column>
      <el-table-column label="备注">
        <template #default="scope">
          {{ scope.row.remarks }}
        </template>
      </el-table-column>

      <el-table-column label="操作">
        <template #default="scope">
          <el-button-group size="small" @click="edit(scope.row)" v-if="has(p.updateAccTransactionType)">编辑</el-button-group>
          <br>
          <el-button-group size="small" @click="del(scope.row)" v-if="has(p.updateAccTransactionType)">删除</el-button-group>
        </template>
      </el-table-column>
    </el-table>

  </div>

  <AccTransactionTypeEdit ref="dialogRef" @refresh="getList"></AccTransactionTypeEdit>

</template>