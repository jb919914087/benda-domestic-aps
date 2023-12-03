<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {nextTick, onMounted, reactive, ref} from 'vue';
import {useRouter} from "vue-router";
import SelectPart from "./SelectPart.vue"

const router = useRouter()

const props = defineProps({
  mcSeriesModelId: Number
})

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableData = ref([])

const showDialog = new ref(false)
const dialogRef = new ref()

const getList = async () => {
  // const params = {...searchForm}
  // 接口请求
  // const {data} = await listAccTransactionType({
  //   ...params,
  // })
  // tableData.value = data || []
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
    dialogRef.value.initData({mcSeriesModelId: props.mcSeriesModelId})
  })
}
const addCommon = () => {
  nextTick(() => {
    dialogRef.value.initData({mcSeriesModelId: 9000})
  })
}
const confirmAddPart = (dtos) => {
  for (const dto of dtos) {
    let newAdd = true
    for (const row of tableData.value) {
      if (row.part.id === dto.part.id) {
        newAdd = false
      }
    }
    if (newAdd) {
      dto.perVehicleUsage = dto.part.defaultPerVehicleUsage || 1
      dto.requiresFactoryReturn = dto.part.defaultRequiresFactoryReturn
      dto.partId = dto.part.id
      tableData.value.push(dto)
    }
  }
}


const del = async (data) => {
  ElMessageBox.confirm(
      '确定要删除吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    data.deleted = true
  }).catch(() => {
  })
}
const restoreDel = async (data) => {
  data.deleted = false
}

const setTableData = (data) => {
  for (const d of data) {
    tableData.value.push(d)
  }
}

const initData = async () => {

}

defineExpose({
  tableData, setTableData
});

onMounted(() => {
  initData()
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey" v-if="false">
        <el-input v-model="searchForm.searchKey" placeholder="配件名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item v-if="false">
        <el-button type="primary" icon="search" @click="search">搜索</el-button>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Plus" @click="add">添加车型配件</el-button>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Plus" @click="addCommon">添加通用配件</el-button>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar">
    <el-table-v2 ref="multipleTableRef" :data="tableData" border>

      <el-table-column label="配件编号">
        <template #default="scope">
          <div>
            <span>{{ scope.row.part.partNumber }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="配件名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.part.partName }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="单车用量">
        <template #default="scope">
          <el-input v-model="scope.row.perVehicleUsage" placeholder="请输入数量"/>
        </template>
      </el-table-column>

      <el-table-column label="原配件返厂">
        <template #default="scope">
          <el-select v-model="scope.row.requiresFactoryReturn" placeholder=""
                     :disabled="scope.row.deleted">
            <el-option label="需要" :value="true"/>
            <el-option label="不需要" :value="false"/>
          </el-select>
        </template>
      </el-table-column>

      <el-table-column label="操作">
        <template #default="scope">
          <el-button size="small" @click="del(scope.row)" v-if="!scope.row.deleted">删除</el-button>
          <el-button size="small" @click="restoreDel(scope.row)" v-else>恢复（已删除）</el-button>
        </template>
      </el-table-column>

    </el-table-v2>
  </div>

  <SelectPart ref="dialogRef" @confirm="confirmAddPart"></SelectPart>

</template>
<style lang="less" scoped>
.tablebar {
   height: 600px;
   overflow: scroll;
}

</style>