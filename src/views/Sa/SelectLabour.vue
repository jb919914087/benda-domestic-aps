<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {pageQueryLabourDetailDtos} from "@/api/sa";

export default {
  props: [],
  emits: ['confirm'],
  setup(props, {emit}) {
    const title = ref("创建")
    const showDialog = ref(false)

    const searchRef = ref(null)
    const searchForm = reactive({})
    const multipleTableRef = ref(null)
    const tableData = ref([])
    const multipleSelection = ref([])

    let paramData = {}
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const getList = async () => {
      const params = {...searchForm}
      // 接口请求
      const {data} = await pageQueryLabourDetailDtos({
        ...params,
        curPage: 0,
        pageSize: 10000,
        mcSeriesModelId: paramData.mcSeriesModelId
      })
      tableData.value = data.list || []
    }
    const search = () => {
      getList()
    }
    const confirmAdd = () => {
      emit("confirm", multipleSelection.value)
      handleClose()
    }

    const selectionChange = (val) => {
      multipleSelection.value = val
    }

    // 关闭
    const handleClose = () => {
      showDialog.value = false
      searchRef.value.resetFields()
    }

    const initData = (data) => {
      showDialog.value = true
      paramData = data
      getList()
    }

    return {
      has, p,
      showDialog,
      searchRef,
      searchForm,
      multipleTableRef,
      tableData,
      multipleSelection,
      selectionChange,
      confirmAdd,
      search,
      initData,
      handleClose,
      title
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="选择工时" width="800px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="工时名称"/>
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="searchForm.type" placeholder="请选择">
            <el-option label="更换" :value="1"/>
            <el-option label="维修" :value="2"/>
            <el-option label="其他" :value="3"/>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="search" @click="search">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="工时名称">
          <template #default="scope">
            <div>
              <span>{{ scope.row.labour.name }}   </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型">
          <template #default="scope">
            <span>{{ scope.row.labour.type === 1 ? "更换" : (scope.row.labour.type === 2 ? "维修" : (scope.row.labour.type === 3 ? "其他" : "")) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="配件位置">
          <template #default="scope">
            <div>
              <span> {{ scope.row.labourDetail.position }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="标准工时">
          <template #default="scope">
            <div>
              {{ scope.row.labourDetail.labourHours }}
            </div>
          </template>
        </el-table-column>

        <el-table-column label="工时承担方">
          <template #default="scope">
            <div>
              {{ scope.row.labour.defaultUndertaker===1?"平台":scope.row.labour.defaultUndertaker===2?"门店":"" }}
            </div>
          </template>
        </el-table-column>


      </el-table>
    </div>

    <div class="dialog-footer"  style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="confirmAdd">提交添加</el-button>
    </div>


  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}
.dialog-footer {
  display: flex;
  justify-content: center;
}

</style>