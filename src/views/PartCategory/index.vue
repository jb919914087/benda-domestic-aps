<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {onMounted, reactive, ref} from 'vue';
import {
  exportPartCategory,
  importePartCategory,
  importPartCategoryTemplate,
  pageQueryPartCategory,
  updatePartCategory
} from "@/api/part";
import {useRouter} from "vue-router";
import {listMcSeriesModels} from "@/api/dict";
import Diagram from "./Diagram.vue"
import PartCategory from "./PartCategory.vue"
import {exportExcel} from "@/utils/index.js";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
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
const showDialogDiagram = ref(false)
const dialogDiagram = ref({})

const showDialogCreatePartCategory = ref(false)
const dialogCreatePartCategory = ref({})

const mcSeriesModels = ref([])
const mcSeriesModelMap = {}
const mcSeriesModelTypes = ref([])
const mcSeriesModelTypeMap = {}
const loadMcSeriesModels = async (brand) => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false, brand})).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
    for (const t of (o.subList || [])) {
      mcSeriesModelTypeMap[t.id] = t
    }
  }
}
const changeMcSeriesModelId = (mcSeriesModelId) => {
  searchForm.mcSeriesModelTypeId = undefined
  mcSeriesModelTypes.value = mcSeriesModelId ? (mcSeriesModelMap[mcSeriesModelId]?.subList || []) : []
}
const changeBrand = async (brand) => {
  searchForm.mcSeriesModelId = undefined
  searchForm.mcSeriesModelTypeId = undefined
  mcSeriesModelTypes.value = []
  await loadMcSeriesModels(brand === '' || brand === null || brand === undefined ? undefined : brand)
}
const mcSeriesModelTypeNames = (ids) => {
  if (!ids || !ids.length) return ''
  return ids.map(id => mcSeriesModelTypeMap[id] ? mcSeriesModelTypeMap[id].name : '').filter(Boolean).join('、')
}
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQueryPartCategory({
    ...params,
    order: "created_time desc",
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
  searchForm.mcSeriesModelTypeId = undefined
  mcSeriesModelTypes.value = []
  search()
}

const createPartCategory = () => {
  dialogCreatePartCategory.value.initData({})
  showDialogCreatePartCategory.value = true
}

async function importPartCategoryHandler(params) {
  const formData = new FormData();
  formData.append('file', params.file);
  await importePartCategory(formData)
  getList();
}

const templatePartCategoryHandler = async () => {
  const res = await importPartCategoryTemplate({})
  exportExcel(res, "配件分类模板")
}

const exportPartCategoryHandler = async () => {
  const params = {...searchForm}
  const res = await exportPartCategory({...params,})
  exportExcel(res, "配件分类")
}

const editDiagram = (m) => {
  dialogDiagram.value.initData(JSON.parse(JSON.stringify(m)))
  showDialogDiagram.value = true
}

const editPartCategory = (m) => {
  dialogCreatePartCategory.value.initData(JSON.parse(JSON.stringify(m)))
  showDialogCreatePartCategory.value = true
}
const delPartCategory = async (m) => {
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
    await updatePartCategory(m)
    await getList()
  }).catch(async () => {
  })
}
const changeVisible = async (m) => {
  const {message} = await updatePartCategory(m)
  ElMessage.success(message)
}

const initData = async () => {
  searchForm.brand = BRAND_OPTIONS[0].id
  await loadMcSeriesModels(BRAND_OPTIONS[0].id)
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
    for (const t of (o.subList || [])) {
      mcSeriesModelTypeMap[t.id] = t
    }
  }
  getList()
}

onMounted(() => {
  setTimeout(() => {
    initData()
  }, 1000)
})

</script>
<template>
  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="分类名称" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="分类名称" style="width: 270px;"/>
      </el-form-item>
      <el-form-item label="品牌" prop="brand">
        <el-select v-model="searchForm.brand" placeholder="品牌" style="width: 270px;"
                   @change="changeBrand">
          <el-option v-for="item in BRAND_OPTIONS" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item label="选择车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable
                   @change="changeMcSeriesModelId(searchForm.mcSeriesModelId)">
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="选择车款" prop="mcSeriesModelTypeId">
        <el-select v-model="searchForm.mcSeriesModelTypeId" placeholder="选择车款" clearable filterable>
          <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search" v-if="has(p.pageQueryPartCategory)">筛选</el-button>
        <el-button type="primary" icon="RefreshRight" @click="reset" v-if="has(p.pageQueryPartCategory)">重置
        </el-button>
        <el-button type="primary" icon="search" @click="createPartCategory" v-if="has(p.updatePartCategory)">添加分类
        </el-button>
        <el-button type="primary" icon="search" @click="templatePartCategoryHandler" v-if="has(p.importPartCategory)">
          下载模板
        </el-button>
        <el-button type="primary" icon="search" @click="exportPartCategoryHandler" v-if="has(p.exportPartCategory)">
          导出分类
        </el-button>
        <el-upload
            class="upload-demo"
            action="action"
            ref="mainImageRef"
            accept=".xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            :limit="1"
            :auto-upload="true"
            :http-request="importPartCategoryHandler"
            :show-file-list="false"
        >
          <el-button style="margin-left: 10px; margin-right: 10px;" slot="trigger" type="primary" icon="Printer"
                     v-if="has(p.importPartCategory)">导入分类
          </el-button>
        </el-upload>
      </el-form-item>
    </el-form>
  </div>

  <div class="tablebar" v-if="has(p.pageQueryPartCategory)">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="分类名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.id }} - {{ scope.row.categoryName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="品牌">
        <template #default="scope">
          <span>{{ getBrandLabel(scope.row.brand) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="所属车型">
        <template #default="scope">
          <div>
            {{
              mcSeriesModelMap[scope.row.mcSeriesModelId] ? mcSeriesModelMap[scope.row.mcSeriesModelId].seriesModel : ""
            }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="所属车款">
        <template #default="scope">
          <div>
            {{ mcSeriesModelTypeNames(scope.row.mcSeriesModelTypeIds) }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="排序">
        <template #default="scope">
          <span>{{ scope.row.sortOrder }}</span>
        </template>
      </el-table-column>
      <el-table-column label="前端显示">
        <template #default="scope">
          <el-switch
              v-model="scope.row.visible"
              active-color="#13ce66"
              inactive-color="#ff4949"
              @change="changeVisible(scope.row)"
              :disabled="!has(p.updatePartCategory)"
          >
          </el-switch>
        </template>
      </el-table-column>
      <!-- 事项168 B-2 P2-3：3 个 small 按钮加间距约 168px，等分列宽约 146px 放不下而折行；给操作列固定宽度，单行排列 -->
      <el-table-column label="操作" width="212">
        <template #default="scope" v-if="has(p.updatePartCategory)">
          <el-button size="small" @click="editDiagram(scope.row)">图解</el-button>
          <el-button size="small" @click="editPartCategory(scope.row)">编辑</el-button>
          <el-button size="small" @click="delPartCategory(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <div class="paging" v-if="has(p.pageQueryPartCategory)">
    <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                   :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                   :total="paging.total"
                   @current-change="getList" @size-change="getList"/>
  </div>
  <PartCategory ref="dialogCreatePartCategory" v-model:showDialog="showDialogCreatePartCategory" @refresh="getList"/>
  <Diagram ref="dialogDiagram" v-model:showDialog="showDialogDiagram" @refresh="getList"/>
</template>
