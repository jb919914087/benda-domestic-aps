<script setup>
import {reactive} from "vue";
const searchForm = reactive({})
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
</script>
<template>
  <div class="searchbar" >
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="车架号" />
      </el-form-item>
      <el-form-item label="车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="预警名称" prop="type">
        <el-select v-model="searchForm.type" placeholder="请选择">
          <el-option label="更换" :value="1"/>
          <el-option label="维修" :value="2"/>
          <el-option label="其他" :value="3"/>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="search" >搜索</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="车架号">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="车型">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="提醒名称">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="提醒类型">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="上次维修里程">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="上次维保时间">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="上次维保时间">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="触法值（里程）">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="触法值（时间）">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </div>
  <div class="paging">
  <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                 :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                 :total="paging.total"
                 @current-change="" @size-change=""/>
  </div>
</template>