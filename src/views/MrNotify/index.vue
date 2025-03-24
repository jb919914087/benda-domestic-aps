<script setup>
import {reactive, ref} from "vue";
import {listMcSeriesModels} from "@/api/dict";
import {pageQueryMrNotify} from "@/api/mr";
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
//状态（0:待处理,1:已处理）,1:已忽略）
// const statusArray = [
//   {id: 0, name: '待处理'},
//   {id: 1, name: '已处理'}
// ]
//车型
const mcSeriesModels = ref([])
const initData = async () => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false})).data
}
initData();


const tableData = ref([])
//搜索
const getList = async () => {
  const params = {...searchForm}
  // 接口请求
  const {curPage, pageSize} = paging
  const {data} = await pageQueryMrNotify({
    ...params,
    order:"created_time desc",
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
  <div class="searchbar" >
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" >
        <el-input v-model="searchForm.vin" placeholder="车架号" />
      </el-form-item>
      <el-form-item label="车型" >
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="提醒名称">
        <el-input v-model="searchForm.name" placeholder="提醒名称" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" @click="search" >搜索</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="" prop="id" width="100px"/>
      <el-table-column label="车架号">
        <template #default="scope">
          <div>
            <span>{{ scope.row.vin }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="车型">
        <template #default="scope">
          <div>
            <span>{{ scope.row.mcSeriesModelName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="提醒名称">
        <template #default="scope">
          <div>
            <span>{{ scope.row.name }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="提醒类型">
        <template #default="scope">
          <div>
            <span>{{ scope.row.periodName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="上次维修里程">
        <template #default="scope">
          <div>
            <span>{{ scope.row.lastMileage }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="上次维保时间">
        <template #default="scope">
          <div>
            <span>{{ ((scope.row.lastTime?scope.row.lastTime:"")+"").replaceAll("T"," ")}}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="当前里程">
        <template #default="scope">
          <div>
            <span>{{ scope.row.presentMileage}}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="触发值（里程）">
        <template #default="scope">
          <div>
            <span>{{ scope.row.nextMileage}}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="触发值（时间）">
        <template #default="scope">
          <div>
            <span>{{ (scope.row.nextTime+"").replaceAll("T"," ")}}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态">
        <template #default="scope">
          <div>
            <span>{{scope.row.status == 0?'待处理':'已处理'}}</span>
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
</template>