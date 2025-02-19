<script setup>

import {reactive, ref} from "vue";
const searchForm = reactive({})
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
const pageSum = ref({"-100": 0, "-2": 0, "-1": 0, "1": 0, "2": 0, "3": 0, "4": 0})
const currentStatus = ref("-100")
const selectStatus = async (status) => {
  currentStatus.value = status

}

</script>
<template>
  <div class="searchbar" >
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="服务单号/车架号/用户手机号 " />
      </el-form-item>
      <el-form-item label="项目" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
        <el-form-item label="服务门店" prop="mcSeriesModelId">
          <el-select v-model="searchForm.mcSeriesModelId" placeholder="" clearable filterable>
            <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
          </el-select>
        </el-form-item>
      <el-form-item label="来源" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="评价" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="预约时间" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" >搜索</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="toolbar" >
    <el-form>
      <el-form-item label="">
        <el-button-group>
          <el-button :type="currentStatus === '-100'?'primary':''" @click="selectStatus('-100')">全部（{{ pageSum["-100"] }}）</el-button>
          <el-button :type="currentStatus === '4'?'primary':''" @click="selectStatus('4')">待服务（{{ pageSum["4"] }}）</el-button>
          <el-button :type="currentStatus === '1'?'primary':''" @click="selectStatus('1')">已完成（{{ pageSum["1"] }}）</el-button>
          <el-button :type="currentStatus === '0'?'primary':''" @click="selectStatus('0')">已取消（{{ pageSum["0"] }}）</el-button>

        </el-button-group>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar">

    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="服务单号">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="项目">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预约时间">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="用户">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="车辆">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="服务门店">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="来源">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="评价">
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
      <el-table-column label="操作">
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
<style lang="less" scoped>
.footdialog{
  display: flex;
  justify-content: center;
}
</style>