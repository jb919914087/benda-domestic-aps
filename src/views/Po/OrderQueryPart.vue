<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {reactive, ref} from 'vue';
import {pageQueryPart, pageQueryPartCategory} from "@/api/part";
import {useRouter} from "vue-router";
import {listMcSeriesModels, listPartTypes} from "@/api/dict";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants

const showDialog = ref(false)
const searchRef = ref(null)
const searchForm = reactive({brand: null, mcSeriesModelId: null, mcSeriesModelTypeId: null, categoryId: null, status: null})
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

const mcSeriesModelTypes = ref([])
const mcSeriesModelTypeMap = {}

const partCategorys = ref([])
const partCategoryMap = {}

const partTypes = ref([])
const partTypeMap = {}


const initData = async () => {
  showDialog.value = true

  partTypes.value = (await listPartTypes()).data
  for (const o of partTypes.value) {
    partTypeMap[o.id] = o
  }

  await loadMcSeriesModels()

}
const loadMcSeriesModels = async (brand) => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false, brand: brand || undefined})).data
  mcSeriesModelMap = {}
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
  }
}

// 暴露出去
defineExpose({
  initData
})

const emits = defineEmits(['confirmAdd']);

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


async function changeMcSeriesModelId(mcSeriesModelId) {
  searchForm.mcSeriesModelTypeId = null
  searchForm.categoryId = null
  mcSeriesModelTypes.value = mcSeriesModelId ? (mcSeriesModelMap[mcSeriesModelId]?.subList || []) : []

  partCategorys.value = (await pageQueryPartCategory({
    curPage: 0,
    pageSize: 100000,
    brand: searchForm.brand,
    mcSeriesModelId: mcSeriesModelId,
    mcSeriesModelTypeId: null,
    includeExt: false
  })).data.list
  for (const o of partCategorys.value) {
    partCategoryMap[o.id] = o
  }
}

async function changeMcSeriesModelTypeId(mcSeriesModelTypeId) {
  searchForm.categoryId = null
  partCategorys.value = (await pageQueryPartCategory({
    curPage: 0,
    pageSize: 100000,
    brand: searchForm.brand,
    mcSeriesModelId: searchForm.mcSeriesModelId,
    mcSeriesModelTypeId: mcSeriesModelTypeId,
    includeExt: false
  })).data.list
  for (const o of partCategorys.value) {
    partCategoryMap[o.id] = o
  }
}
const changeBrand = async (brand) => {
  searchForm.mcSeriesModelId = null
  searchForm.mcSeriesModelTypeId = null
  searchForm.categoryId = null
  mcSeriesModelTypes.value = []
  partCategorys.value = []
  await loadMcSeriesModels(brand || undefined)
}

const getList = async () => {
  const params = {
    ...searchForm,
    order: "created_time desc",
    excludeTypes: ["Sa", "PartLabour", "PartCategory", "McSeriesModel", "PartPartsDto", "PartRelationDto", "PartLog", "mcSeriesModelTypeIds"].join(',')
  }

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
const clearList = () => {
  tableData.value = []
  paging.total = 0
}


</script>
<template>
  <el-dialog :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="选择配件" width="1200px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="searchbar">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="配件" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" style=" "/>
        </el-form-item>
        <el-form-item label="品牌" prop="brand">
          <el-select v-model="searchForm.brand" placeholder="品牌" style="width: 100px"
                     @change="changeBrand(searchForm.brand);clearList()">
            <el-option v-for="item in BRAND_OPTIONS" :key="item.value" :label="item.label" :value="item.value"/>
          </el-select>
        </el-form-item>
        <el-form-item label="车型" prop="mcSeriesModelId">
          <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择" clearable filterable
                     @change="changeMcSeriesModelId(searchForm.mcSeriesModelId);clearList()">
            <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="车款" prop="mcSeriesModelTypeId">
          <el-select v-model="searchForm.mcSeriesModelTypeId" placeholder="选择" clearable filterable
                     @change="changeMcSeriesModelTypeId(searchForm.mcSeriesModelTypeId);clearList()">
            <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="searchForm.categoryId" placeholder="选择" clearable filterable @change="clearList">
            <el-option v-for="item in partCategorys" :key="item.id" :label="item.categoryName" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status" v-if="false">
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
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange"
                @row-click="handleRowClick">
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="品牌">
          <template #default="scope">
            <span>{{ getBrandLabel(scope.row.brand) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="分类" v-if="false">
          <template #default="scope">
            {{ scope.row.partCategory ? scope.row.partCategory.categoryName : "" }}
          </template>
        </el-table-column>
        <el-table-column label="类型">
          <template #default="scope">
            {{ partTypeMap[scope.row.partTypeId] ? partTypeMap[scope.row.partTypeId].name : "" }}
          </template>
        </el-table-column>
        <el-table-column label="所属车型">
          <template #default="scope">
            {{ scope.row.mcSeriesModel ? scope.row.mcSeriesModel.seriesModel : "" }}
          </template>
        </el-table-column>
        <el-table-column label="单价" prop="purchasePriceCny"></el-table-column>
        <el-table-column label="重量" prop="weight"></el-table-column>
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
