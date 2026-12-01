<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {pageQueryPartDtos} from "@/api/sa";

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
    const paging = reactive({
      curPage: 1,
      pageSize: 10,
      total: 0
    })

    let paramData = {}
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const getList = async () => {
      const params = {...searchForm}
      // 接口请求
      const {curPage, pageSize} = paging
      const {data} = await pageQueryPartDtos({
        ...params,
        curPage,
        pageSize,
        mcSeriesModelId: paramData.mcSeriesModelId
      })
      tableData.value = data.list || []
      paging.total = +data.total || 0
    }
    const search = () => {
      paging.curPage = 1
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
      multipleTableRef.value?.clearSelection()
      multipleSelection.value = []
    }

    const getRowKey = (row) => row.part?.id

    const initData = (data) => {
      showDialog.value = true
      paramData = data
      paging.curPage = 1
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
      paging,
      getList,
      getRowKey,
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
             @update:modelValue="$emit('update:showDialog', $event)" title="选择配件" width="600px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称"/>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="search" @click="search">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" :row-key="getRowKey" border @selection-change="selectionChange">
        <el-table-column type="selection" width="55" align="center" reserve-selection/>

        <el-table-column label="配件代码">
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

        <el-table-column label="默认单车用量">
          <template #default="scope">
            <div>
              <span>{{ scope.row.part.defaultPerVehicleUsage }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="默认原配件返厂">
          <template #default="scope">
            <div>
              <span>{{ scope.row.part.defaultRequiresFactoryReturn ? "需要" : "不需要" }}</span>
            </div>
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