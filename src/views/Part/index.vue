<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {pageQueryPart, pageQueryPartCategory, updatePart} from "@/api/part";
import {useRouter} from "vue-router";
import {listMcSeriesModels, listPartTypes} from "@/api/dict";
import Part from "@/views/Part/Part.vue"
import PartLabours from "@/views/Part/PartLabours.vue"
import PartParts from "@/views/Part/PartParts.vue"
import PartLabel from "@/components/Label/PartLabel.vue";
import {uploadFile2} from "@/api/file";
import {uploadPartLabel} from "@/api/label";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";
import PartRelation from "@/views/Part/PartRelation.vue";
import PartLog from "@/views/Part/PartLog.vue";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])
const partLabelRef = ref()
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
const showDialogCreatePart = ref(false)
const dialogCreatePart = ref({})

const showDialogCreatePartLabours = ref(false)
const dialogCreatePartLabours = ref({})

const showDialogCreatePartParts = ref(false)
const dialogCreatePartParts = ref({})

const showDialogCreatePartRelation = ref(false)
const dialogCreatePartRelation = ref({})

const showDialogCreatePartLog = ref(false)
const dialogCreatePartLog = ref({})

const mcSeriesModels = ref([])
const mcSeriesModelMap = {}
const mcSeriesModelTypes = ref([])
const mcSeriesModelTypeMap = {}

const partCategorys = ref([])
const partCategoryMap = {}

const partTypes = ref([])
const partTypeMap = {}

const mainImageList = ref([])
const mainImageRef = ref({});
const mainImageUpload = async (params) => {
  await uploadFile2(params, "PartLabelExcelTemplate", mainImageList)
}

const changeBrand = async (brand) => {
  searchForm.mcSeriesModelId = undefined
  searchForm.mcSeriesModelTypeId = undefined
  searchForm.categoryId = undefined
  mcSeriesModelTypes.value = []
  partCategorys.value = []
  await loadMcSeriesModels(brand === '' || brand === null || brand === undefined ? undefined : brand)
}

const loadMcSeriesModels = async (brand) => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false, brand})).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
    for (const t of (o.subList || [])) {
      mcSeriesModelTypeMap[t.id] = t
    }
  }
}

async function getPartCategory(mcSeriesModelId) {
  partCategorys.value = (await pageQueryPartCategory({
    curPage: 0,
    pageSize: 1000000,
    brand: searchForm.brand,
    mcSeriesModelId: mcSeriesModelId
  })).data.list
  for (const o of partCategorys.value) {
    partCategoryMap[o.id] = o
  }
}

const changeMcSeriesModelId = (mcSeriesModelId) => {
  searchForm.mcSeriesModelTypeId = undefined
  searchForm.categoryId = undefined
  mcSeriesModelTypes.value = mcSeriesModelId ? (mcSeriesModelMap[mcSeriesModelId]?.subList || []) : []
}
const handleMcSeriesModelChange = (mcSeriesModelId) => {
  getPartCategory(mcSeriesModelId)
  changeMcSeriesModelId(mcSeriesModelId)
}

const mcSeriesModelTypeNames = (ids) => {
  if (!ids || !ids.length) return ''
  return ids.map(id => mcSeriesModelTypeMap[id] ? mcSeriesModelTypeMap[id].name : '').filter(Boolean).join('、')
}

const getList = async () => {
  const params = {
    ...searchForm,
    order: "created_time desc",
    excludeTypes: ["Sa", "PartLabour", "PartPartsDto", "PartRelationDto", "PartLog"].join(',')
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

const getByPartId = async (id, type, type2, type3, type4) => {
  const params = {
    //...searchForm,
    //order: "created_time desc",
    excludeTypes:
        ["Sa", "PartLabour", "PartCategory", "McSeriesModel", "PartPartsDto", "PartRelationDto", "PartLog", "mcSeriesModelTypeIds"]
            .join(',')
            .replaceAll(type, "ignore")
            .replaceAll(type2, "ignore")
            .replaceAll(type3, "ignore")
            .replaceAll(type4, "ignore")
  }
  params.includeIds = [id].join(",")
  const {data} = await pageQueryPart({...params, curPage: 1, pageSize: 1})
  console.log(data)
  return data.list[0]
}

const search = () => {
  paging.curPage = 1
  getList()
}
const reset = () => {
  searchRef.value.resetFields()
  searchForm.mcSeriesModelTypeId = undefined
  searchForm.categoryId = undefined
  mcSeriesModelTypes.value = []
  partCategorys.value = []
  search()
}

const createPart = () => {
  dialogCreatePart.value.initData({defaultRequiresFactoryReturn: true, defaultPerVehicleUsage: 1})
  showDialogCreatePart.value = true
}
const editPart = (m) => {
  dialogCreatePart.value.initData(JSON.parse(JSON.stringify(m)))
  showDialogCreatePart.value = true
}
const editPartLabours = async (m) => {
  let part = await getByPartId(m.id, "PartLabour", "PartCategory", "McSeriesModel");
  dialogCreatePartLabours.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartLabours.value = true
}
const editPartParts = async (m) => {
  let part = await getByPartId(m.id, "PartPartsDto");
  dialogCreatePartParts.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartParts.value = true
}
const editPartRelation = async (m) => {
  let part = await getByPartId(m.id, "PartRelationDto");
  dialogCreatePartRelation.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartRelation.value = true
}
const openPartLog = async (m) => {
  let part = await getByPartId(m.id, "PartLog");
  dialogCreatePartLog.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartLog.value = true
}
const delPart = async (m) => {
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
    await updatePart(m)
    await getList()
  }).catch(async () => {
  })
}
const changeStatus = async (m) => {
  const {message} = await updatePart(m)
  ElMessage.success(message)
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
const printPartLabel = (part) => {
  const partIdList = []
  if (part && part.id) {
    partIdList.push(part.id)
  } else {
    if (multipleSelection.value.length === 0) {
      ElMessageBox.alert('请选择需要打印的配件？', '提示', {confirmButtonText: '确定', type: 'warning',})
      return
    }
    for (const po of multipleSelection.value) {
      partIdList.push(po.id)
    }
  }
  partLabelRef.value.initData({partIdList})
}
const downloadPrintPartLabelTemplate = () => {
  window.open('https://benda-motor-resource.oss-cn-hangzhou.aliyuncs.com/servicetest/PartLabelExcelTemplate/2024-03-15/5a39c8575cbb4a709be4cea5f60e5999PartLabelTemplate.xlsx', '_blank');
}
const batchPrintPartLabel = async (params) => {
  const formData = new FormData();
  formData.append('file', params.file);
  const {data} = await uploadPartLabel(formData);
  if (data.length === 0) return
  partLabelRef.value.initData({partLabelList: data})
}

const initData = async () => {
  partTypes.value = (await listPartTypes()).data
  for (const o of partTypes.value) {
    partTypeMap[o.id] = o
  }
  searchForm.brand = BRAND_OPTIONS[0].id
  await loadMcSeriesModels(BRAND_OPTIONS[0].id)
  getList()
}

onMounted(() => {
  setTimeout(initData, 1000)
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="配件" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="品牌" prop="brand">
        <el-select v-model="searchForm.brand" placeholder="品牌" style="width: 270px;"
                   @change="changeBrand">
          <el-option v-for="item in BRAND_OPTIONS" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item label="车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择" clearable filterable
                   @change="handleMcSeriesModelChange(searchForm.mcSeriesModelId)">
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="车款" prop="mcSeriesModelTypeId">
        <el-select v-model="searchForm.mcSeriesModelTypeId" placeholder="选择" clearable filterable>
          <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="分类" prop="categoryId">
        <el-select v-model="searchForm.categoryId" placeholder="选择" clearable filterable>
          <el-option v-for="item in partCategorys" :key="item.id" :label="item.categoryName" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="searchForm.status" placeholder="选择" clearable filterable>
          <el-option label="启用" :value="true"/>
          <el-option label="停用" :value="false"/>
        </el-select>
      </el-form-item>
      <el-form-item label="授信额度购买" prop="creditLimit">
        <el-select v-model="searchForm.creditLimit" placeholder="选择" clearable filterable>
          <el-option label="支持" :value="true"/>
          <el-option label="不支持" :value="false"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" @click="search" v-if="has(p.pageQueryPart)">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset" v-if="has(p.pageQueryPart)">重置</el-button>
        <el-button type="primary" icon="Plus" @click="createPart" v-if="has(p.updatePart)">添加配件</el-button>
        <el-button type="primary" icon="Printer" @click="printPartLabel" v-if="has(p.printPart)">打印标签</el-button>
        <el-upload
            class="upload-demo"
            action="action"
            ref="mainImageRef"
            accept=".xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            :limit="1"
            :auto-upload="true"
            :http-request="batchPrintPartLabel"
            :show-file-list="false"
        >
          <el-button style="margin-left: 10px; margin-right: 10px;" slot="trigger" type="primary" icon="Printer"
                     @click="batchPrintPartLabel" v-if="has(p.printPart)">批量打印标签
          </el-button>
        </el-upload>
        <el-button type="primary" icon="Download" @click="downloadPrintPartLabelTemplate" v-if="has(p.printPart)">
          下载模版
        </el-button>

      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar" v-if="has(p.pageQueryPart)">
    <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange"
              @row-click="handleRowClick">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="配件Id" prop="id"/>
      <el-table-column label="配件名称" prop="partName"></el-table-column>
      <el-table-column label="配件编号" prop="partNumber"></el-table-column>
      <el-table-column label="单价" prop="purchasePriceCny"></el-table-column>
      <el-table-column label="品牌">
        <template #default="scope">
          <span>{{ getBrandLabel(scope.row.brand) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="分类">
        <template #default="scope">
          {{ scope.row.partCategory ? scope.row.partCategory.categoryName : "" }}
        </template>
      </el-table-column>
      <el-table-column label="所属车型">
        <template #default="scope">
          {{ scope.row.mcSeriesModel ? scope.row.mcSeriesModel.seriesModel : "" }}
        </template>
      </el-table-column>
      <el-table-column label="所属车款">
        <template #default="scope">
          {{ mcSeriesModelTypeNames(scope.row.mcSeriesModelTypeIds) }}
        </template>
      </el-table-column>
      <el-table-column label="类型">
        <template #default="scope">
          {{ partTypeMap[scope.row.partTypeId] ? partTypeMap[scope.row.partTypeId].name : "" }}
        </template>
      </el-table-column>
      <el-table-column label="图解序号" prop="diagramNum"></el-table-column>
      <el-table-column label="状态">
        <template #default="scope">
          <el-switch
              v-model="scope.row.status"
              active-color="#13ce66"
              inactive-color="#ff4949"
              @change="changeStatus(scope.row)"
              :disabled="!has(p.updatePart)"
          >
          </el-switch>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope" v-if="has(p.updatePart)">
          <div style="display: flex;flex-direction: column; justify-content: center;align-items: center;">
            <el-button size="small" style="margin: 2px;" @click="editPart(scope.row)">编辑</el-button>
            <el-button size="small" style="margin: 2px;" @click="editPartLabours(scope.row)" v-if="false">绑定工时
            </el-button>
            <el-button size="small" style="margin: 2px;" @click="editPartParts(scope.row)">配置总成</el-button>
            <el-button size="small" style="margin: 2px;" @click="editPartRelation(scope.row)">关联配件</el-button>
            <el-button size="small" style="margin: 2px;" @click="printPartLabel(scope.row)" v-if="has(p.printPart)">
              打印标签
            </el-button>
            <el-button size="small" style="margin: 2px;" @click="delPart(scope.row)">删除</el-button>
            <el-button size="small" style="margin: 2px;" @click="openPartLog(scope.row)">日志</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging" v-if="has(p.pageQueryPart)">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                   :total="paging.total"
                   @current-change="getList" @size-change="getList"/>
  </div>
  <Part ref="dialogCreatePart" v-model:showDialog="showDialogCreatePart" @refresh="getList"/>
  <PartLabours ref="dialogCreatePartLabours" v-model:showDialog="showDialogCreatePartLabours" @refresh="getList"/>
  <PartParts ref="dialogCreatePartParts" v-model:showDialog="showDialogCreatePartParts" @refresh="getList"/>
  <PartRelation ref="dialogCreatePartRelation" v-model:showDialog="showDialogCreatePartRelation" @refresh="getList"/>
  <PartLog ref="dialogCreatePartLog" v-model:showDialog="showDialogCreatePartLog"></PartLog>
  <PartLabel ref="partLabelRef"></PartLabel>
</template>
