<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {reactive, ref} from 'vue';
import {pageQueryPart, pageQueryPartCategory} from "@/api/part";
import {useRouter} from "vue-router";
import {listMcSeriesModels, listPartTypes} from "@/api/dict";

const router = useRouter()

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

const mcSeriesModels = ref([])
const mcSeriesModelMap = {}

const partCategorys = ref([])
const partCategoryMap = {}

const partTypes = ref([])
const partTypeMap = {}

const props = defineProps(['mcSeriesModelId', 'categoryId']);
const emits = defineEmits(['confirmAdd']);

const initData = async () => {
  showDialog.value = true

  partTypes.value = (await listPartTypes()).data
  for (const o of partTypes.value) {
    partTypeMap[o.id] = o
  }

  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true,"filterOnline": false})).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
  }

  searchForm.mcSeriesModelId = props.mcSeriesModelId
  searchForm.categoryId = props.categoryId

  search()
}

// 暴露出去
defineExpose({
  initData
})

const confirm = async () => {
  emits('confirmAdd', JSON.parse(JSON.stringify(multipleSelection.value)));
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


async function getPartCategory(mcSeriesModelId) {
  partCategorys.value = (await pageQueryPartCategory({curPage: 0, pageSize: 100000, mcSeriesModelId: mcSeriesModelId})).data.list
  for (const o of partCategorys.value) {
    partCategoryMap[o.id] = o
  }
}

const getList = async () => {

  const params = {...searchForm, order: "created_time desc",
    excludeTypes: ["Sa", "PartLabour",  "PartPartsDto", "PartRelationDto", "PartLog", "mcSeriesModelTypeIds"].join(',')}
  // 接口请求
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
  searchRef.value.resetFields()
  search()
}


</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="选择配件" width="1200px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="配件" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" style="width: 270px;"/>
        </el-form-item>
        <el-form-item label="车型" prop="mcSeriesModelId" v-show="false">
          <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择" clearable filterable @change="getPartCategory(searchForm.mcSeriesModelId)" disabled>
            <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="分类" prop="categoryId" v-show="false">
          <el-select v-model="searchForm.categoryId" placeholder="选择" clearable filterable @change="search" disabled>
            <el-option v-for="item in partCategorys" :key="item.id" :label="item.categoryName" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status" v-show="false">
          <el-select v-model="searchForm.status" placeholder="选择" clearable filterable>
            <el-option label="启用" :value="true"/>
            <el-option label="停用" :value="false"/>
          </el-select>
        </el-form-item>
        <el-form-item label="授信额度购买" prop="creditLimit" v-if="false">
          <el-select v-model="searchForm.creditLimit" placeholder="选择" clearable filterable>
            <el-option label="支持" :value="true"/>
            <el-option label="不支持" :value="false"/>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="search" @click="search">筛选</el-button>
          <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange" @row-click="handleRowClick">
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="分类">
          <template #default="scope">
            {{ scope.row.partCategory ? scope.row.partCategory.categoryName : "" }}
          </template>
        </el-table-column>
        <el-table-column label="类型" v-if="false">
          <template #default="scope">
            {{ partTypeMap[scope.row.partTypeId] ? partTypeMap[scope.row.partTypeId].name : "" }}
          </template>
        </el-table-column>
        <el-table-column label="所属车型">
          <template #default="scope">
            {{ scope.row.mcSeriesModel ? scope.row.mcSeriesModel.seriesModel : "" }}
          </template>
        </el-table-column>
        <el-table-column label="保修期限">
          <template #default="scope">
            {{ scope.row.warrantyDurationMonths ? scope.row.warrantyDurationMonths+"月" : "" }}
            &nbsp;&nbsp;
            {{ scope.row.warrantyMileageKm ? scope.row.warrantyMileageKm+"km" : "" }}
          </template>
        </el-table-column>
                                              
        <el-table-column label="更换工时" prop="replaceLabour">  </el-table-column>
        <el-table-column label="维修工时" prop="repairLabour">  </el-table-column>
        
        <el-table-column label="单价" prop="purchasePriceCny" v-if="false"></el-table-column>
        <el-table-column label="重量" prop="weight" v-if="false"></el-table-column>
        <el-table-column label="图解序号" prop="diagramNum" v-if="false"></el-table-column>
      </el-table>
    </div>

    <div class="paging">
      <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                     :page-sizes="[10, 20, 50, 100]" layout="total,prev,pager,next"
                     :total="paging.total"
                     @current-change="getList" @size-change="getList"/>
      <el-button type="primary" icon="Check" @click="confirm">确定</el-button>
    </div>
  </el-dialog>
</template>
