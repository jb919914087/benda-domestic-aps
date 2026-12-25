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

// 已应用筛选 chips（只读展示，数据来自当前 searchForm）
const appliedFilters = ref([])
const refreshAppliedFilters = () => {
  const f = searchForm
  const chips = []
  if (f.searchKey) chips.push({key: 'searchKey', text: '配件：' + f.searchKey})
  if (f.brand !== undefined && f.brand !== null && f.brand !== '') chips.push({key: 'brand', text: '品牌：' + getBrandLabel(f.brand)})
  if (f.mcSeriesModelId) chips.push({key: 'model', text: '车型：' + (mcSeriesModelMap[f.mcSeriesModelId]?.seriesModel || f.mcSeriesModelId)})
  if (f.mcSeriesModelTypeId) chips.push({key: 'type', text: '车款：' + (mcSeriesModelTypeMap[f.mcSeriesModelTypeId]?.name || f.mcSeriesModelTypeId)})
  if (f.categoryId) chips.push({key: 'category', text: '分类：' + (partCategoryMap[f.categoryId]?.categoryName || f.categoryId)})
  if (f.status !== undefined && f.status !== null && f.status !== '') chips.push({key: 'status', text: '状态：' + (f.status ? '启用' : '停用')})
  if (f.creditLimit !== undefined && f.creditLimit !== null && f.creditLimit !== '') chips.push({key: 'credit', text: '授信额度购买：' + (f.creditLimit ? '支持' : '不支持')})
  appliedFilters.value = chips
}

const getList = async () => {
  refreshAppliedFilters()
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
// 行点击不再切换选中（B1：仅复选框列选中，避免误触）
const moreCommand = (command, row) => {
  if (command === 'parts') editPartParts(row)
  else if (command === 'relation') editPartRelation(row)
  else if (command === 'log') openPartLog(row)
  else if (command === 'delete') delPart(row)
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
  <div class="aps-part-page">
    <section class="aps-card aps-filter">
      <el-form ref="searchRef" :inline="true" :model="searchForm" class="aps-filter-form">
        <el-form-item label="配件" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" clearable/>
        </el-form-item>
        <el-form-item label="品牌" prop="brand">
          <el-select v-model="searchForm.brand" placeholder="品牌" @change="changeBrand">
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
          <el-select v-model="searchForm.mcSeriesModelTypeId" :placeholder="searchForm.mcSeriesModelId ? '选择' : '请先选车型'"
                     clearable filterable :disabled="!searchForm.mcSeriesModelId">
            <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="searchForm.categoryId" :placeholder="searchForm.mcSeriesModelId ? '选择' : '请先选车型'"
                     clearable filterable :disabled="!searchForm.mcSeriesModelId">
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

        <el-form-item class="aps-filter-actions">
          <el-button type="primary" icon="search" @click="search" v-if="has(p.pageQueryPart)">筛选</el-button>
          <el-button icon="RefreshRight" @click="reset" v-if="has(p.pageQueryPart)">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="aps-applied" v-if="appliedFilters.length">
        <span class="aps-applied-title">已应用筛选</span>
        <span class="aps-chip" v-for="chip in appliedFilters" :key="chip.key">{{ chip.text }}</span>
      </div>
    </section>

    <section class="aps-card aps-toolbar">
      <div class="aps-toolbar-main">
        <el-button type="primary" icon="Plus" @click="createPart" v-if="has(p.updatePart)">添加配件</el-button>
        <el-button icon="Printer" @click="printPartLabel" v-if="has(p.printPart)">打印标签</el-button>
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
          <el-button slot="trigger" icon="Printer"
                     @click="batchPrintPartLabel" v-if="has(p.printPart)">批量打印标签
          </el-button>
        </el-upload>
        <el-button icon="Download" @click="downloadPrintPartLabelTemplate" v-if="has(p.printPart)">
          下载模版
        </el-button>
      </div>
      <span class="aps-selected" v-if="multipleSelection.length">已选 {{ multipleSelection.length }} 项</span>
    </section>

    <section class="aps-card aps-table" v-if="has(p.pageQueryPart)">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange"
                header-cell-class-name="aps-th">
        <template #empty>
          <div class="aps-empty">
            <div class="aps-empty-title">{{ appliedFilters.length > 1 ? '没有符合条件的配件' : '暂无配件数据' }}</div>
            <el-button v-if="appliedFilters.length > 1" size="small" @click="reset">清空筛选</el-button>
          </div>
        </template>
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="配件Id" prop="id" min-width="80" class-name="aps-num"/>
        <el-table-column label="配件名称" prop="partName" min-width="140" show-overflow-tooltip></el-table-column>
        <el-table-column label="配件编号" prop="partNumber" min-width="130" show-overflow-tooltip
                         class-name="aps-num"></el-table-column>
        <el-table-column label="单价" prop="purchasePriceCny" min-width="90" align="right"
                         class-name="aps-num"></el-table-column>
        <el-table-column label="品牌" min-width="90">
          <template #default="scope">
            <span>{{ getBrandLabel(scope.row.brand) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="分类" min-width="110" show-overflow-tooltip>
          <template #default="scope">
            {{ scope.row.partCategory ? scope.row.partCategory.categoryName : "" }}
          </template>
        </el-table-column>
        <el-table-column label="所属车型" min-width="110" show-overflow-tooltip>
          <template #default="scope">
            {{ scope.row.mcSeriesModel ? scope.row.mcSeriesModel.seriesModel : "" }}
          </template>
        </el-table-column>
        <el-table-column label="所属车款" min-width="140" show-overflow-tooltip>
          <template #default="scope">
            {{ mcSeriesModelTypeNames(scope.row.mcSeriesModelTypeIds) }}
          </template>
        </el-table-column>
        <el-table-column label="类型" min-width="90" show-overflow-tooltip>
          <template #default="scope">
            {{ partTypeMap[scope.row.partTypeId] ? partTypeMap[scope.row.partTypeId].name : "" }}
          </template>
        </el-table-column>
        <el-table-column label="图解序号" prop="diagramNum" min-width="90" class-name="aps-num"></el-table-column>
        <el-table-column label="状态" width="80" align="center">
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
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="scope" v-if="has(p.updatePart)">
            <div class="aps-row-actions">
              <el-button size="small" type="primary" link @click="editPart(scope.row)">编辑</el-button>
              <el-button size="small" type="primary" link @click="printPartLabel(scope.row)" v-if="has(p.printPart)">
                打印
              </el-button>
              <el-dropdown trigger="click" @command="(cmd) => moreCommand(cmd, scope.row)">
                <el-button size="small" type="primary" link>更多<el-icon class="el-icon--right"><arrow-down/></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="parts">配置总成</el-dropdown-item>
                    <el-dropdown-item command="relation">关联配件</el-dropdown-item>
                    <el-dropdown-item command="log">变动日志</el-dropdown-item>
                    <el-dropdown-item command="delete" divided class="aps-danger">删除配件</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
              <el-button v-if="false" size="small" @click="editPartLabours(scope.row)">绑定工时</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="paging" v-if="has(p.pageQueryPart)">
        <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                       :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                       :total="paging.total"
                       @current-change="getList" @size-change="getList"/>
      </div>
    </section>
  </div>
  <Part ref="dialogCreatePart" v-model:showDialog="showDialogCreatePart" @refresh="getList"/>
  <PartLabours ref="dialogCreatePartLabours" v-model:showDialog="showDialogCreatePartLabours" @refresh="getList"/>
  <PartParts ref="dialogCreatePartParts" v-model:showDialog="showDialogCreatePartParts" @refresh="getList"/>
  <PartRelation ref="dialogCreatePartRelation" v-model:showDialog="showDialogCreatePartRelation" @refresh="getList"/>
  <PartLog ref="dialogCreatePartLog" v-model:showDialog="showDialogCreatePartLog"></PartLog>
  <PartLabel ref="partLabelRef"></PartLabel>
</template>
<style lang="less" scoped>
.aps-part-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  background: #F4F6F9;
  color: #0F172A;
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  font-size: 13px;
}

.aps-card {
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  padding: 12px 16px;
}

.aps-filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 0;

  :deep(.el-form-item) {
    margin-bottom: 8px;
    margin-right: 16px;
  }

  :deep(.el-form-item__label) {
    color: #334155;
  }

  :deep(.el-select),
  :deep(.el-input) {
    width: 200px;
  }
}

.aps-applied {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px dashed #E2E8F0;
}

.aps-applied-title {
  color: #64748B;
  font-size: 12px;
}

.aps-chip {
  padding: 1px 8px;
  font-size: 12px;
  color: #1D4ED8;
  background: #EFF6FF;
  border: 1px solid #BFDBFE;
  border-radius: 10px;
}

.aps-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.aps-toolbar-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.aps-selected {
  font-size: 12px;
  color: #1D4ED8;
}

.aps-table {
  :deep(.aps-th) {
    background: #F8FAFC;
    color: #334155;
    font-weight: 600;
  }

  :deep(.aps-num .cell) {
    font-variant-numeric: tabular-nums;
  }
}

.aps-row-actions {
  display: flex;
  align-items: center;
  gap: 12px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.aps-empty {
  padding: 24px 0;
  color: #64748B;
}

.aps-empty-title {
  margin-bottom: 8px;
}

.paging {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
}
</style>
<style lang="less">
.aps-danger.el-dropdown-menu__item {
  color: #B91C1C;
}
</style>
