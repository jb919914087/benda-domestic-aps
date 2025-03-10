<script setup>

import {reactive, ref} from "vue";
import {listMcSeriesModels} from "@/api/dict";
import {pageQueryMrConfig, updateMrConfig} from "@/api/mr";


const searchForm = reactive({})
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
//提醒期数,0：维修-常规，1：保养-首次，2保养-二次，3：保养-常规
const periodArray = [
  {id: 0, name: '维修-常规'},
  {id: 1, name: '保养-首次'},
  {id: 2, name: '保养-二次'},
  {id: 3, name: '保养-常规'}
]
const tableData = ref([])

const dialogFormVisible = ref(false)

const form = reactive({
  name: '',
  region: '',
})

//增加
const ruleFormRef = ref(null)
const ruleForm = ref({})
const rules = reactive({
  name: [
    {required: true, message: '请填写提醒名称', trigger: 'change'}
  ],
  mcSeriesModelId: [
    {required: true, message: '请选择提醒类型', trigger: 'change'}
  ],
  period: [
    {required: true, message: '请选择所属车型', trigger: 'change'}
  ],
  mileage: [
    {required: true, message: '请填写预计间隔里程', trigger: 'change'},
    {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
  ],
  day: [
    {required: true, message: '请填写预计间隔天数', trigger: 'change'},
    {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
  ],
  earlyNotifyMileage: [
    {required: true, message: '请填写预计间隔里程', trigger: 'change'},
    {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
  ],
  earlyNotifyDay: [
    {required: true, message: '请填写提前通知天数', trigger: 'change'},
    {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
  ],
})

const add = async (formEl) => {
  if (!formEl) return
  formEl.validate(async (valid) => {
    if (valid) {
      const ruleFormArry = [ruleForm.value];
      const {message} = await updateMrConfig(ruleFormArry);
      ElMessage.success(message);
      ruleForm.value = {}
      dialogFormVisible.value = false;
      search()
    }
  })
}

//编辑
const editConfig = (m) => {
  dialogFormVisible.value = true
  ruleForm.value = m;
}


const delConfig = async (m) => {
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
    const ruleFormArry = [m];
    await updateMrConfig(ruleFormArry)
    await getList()
  }).catch(async () => {
  })
}

//车型
const mcSeriesModels = ref([])
const initData = async () => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false})).data
}
initData();
//搜索
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQueryMrConfig({
    ...params,
    order: "created_time desc",
    curPage,
    pageSize
  })
  let dataList = data.list || []
  for (let i = 0; i < dataList.length; i++) {
    for (let j = 0; j < periodArray.length; j++) {
      if (dataList[i].period == periodArray[j].id) {
        dataList[i].periodName = periodArray[j].name;
      }
    }
  }
  tableData.value = dataList
  paging.total = +data.total || 0

}
const search = () => {
  paging.curPage = 1
  getList()
}
search()
</script>
<template>
  <el-dialog v-model="dialogFormVisible" title="添加预警" width="500">
    <el-form label-width="auto" ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
      <el-form-item label="提醒名称" prop="name">
        <el-input v-model="ruleForm.name" autocomplete="off"/>
      </el-form-item>

      <el-form-item label="提醒类型" prop="period">
        <el-select placeholder="选择类型" v-model="ruleForm.period">
          <el-option v-for="item in periodArray" :key="item.id" :label="item.name" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="所属车型" prop="mcSeriesModelId">
        <el-select v-model="ruleForm.mcSeriesModelId" placeholder="选择车型">
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="预计间隔里程" prop="mileage">
        <el-input v-model="ruleForm.mileage" autocomplete="off" style="width:320px;"/>
        km
      </el-form-item>
      <el-form-item label="预计间隔天数" prop="day">
        <el-input v-model="ruleForm.day" autocomplete="off" style="width:320px;"/>
        天
      </el-form-item>
      <el-form-item label="提前通知里程" prop="earlyNotifyMileage">
        <el-input v-model="ruleForm.earlyNotifyMileage" autocomplete="off" style="width:320px;"/>
        km
      </el-form-item>
      <el-form-item label="提前通知天数" prop="earlyNotifyDay">
        <el-input v-model="ruleForm.earlyNotifyDay" autocomplete="off" style="width:320px;"/>
        天
      </el-form-item>
      <el-form-item label="说明">
        <el-input v-model="ruleForm.readme" autocomplete="off"/>
      </el-form-item>

    </el-form>
    <template #footer>
      <div class="dialog-footer footdialog">

        <el-button type="primary" @click="add(ruleFormRef); ">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>


  <div class="searchbar">
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchForm.name" placeholder="提醒名称"/>
      </el-form-item>
      <el-form-item label="车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" @click="search">搜索</el-button>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" style="margin-bottom: 10px" @click="dialogFormVisible = true">添加</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="提醒名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.name }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预警类型">
        <template #default="scope">
          <div>
            <span>{{ scope.row.periodName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="所属车型">
        <template #default="scope">
          <div>
            <span>{{ scope.row.mcSeriesModelName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预警间隔里程">
        <template #default="scope">
          <div>
            <span>{{ scope.row.mileage }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预警间隔天数">
        <template #default="scope">
          <div>
            <span>{{ scope.row.day }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="提前通知里程">
        <template #default="scope">
          <div>
            <span>{{ scope.row.earlyNotifyMileage }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="提前通知天数">
        <template #default="scope">
          <div>
            <span>{{ scope.row.earlyNotifyDay }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="说明">
        <template #default="scope">
          <div>
            <span>{{ scope.row.readme }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template #default="scope">
          <el-button size="small" @click="editConfig(scope.row)">编辑</el-button>
          <el-button size="small" @click="delConfig(scope.row)">删除</el-button>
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
</template>
<style lang="less" scoped>
.footdialog {
  display: flex;
  justify-content: center;
}
</style>