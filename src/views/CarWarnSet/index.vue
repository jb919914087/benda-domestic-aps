<script setup>

import {reactive, ref} from "vue";
const searchForm = reactive({})
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})


const dialogFormVisible = ref(false)
const formLabelWidth = '100px'

const form = reactive({
  name: '',
  region: '',
})

</script>
<template>
  <el-dialog v-model="dialogFormVisible" title="添加预警" width="500">
    <el-form :model="form" label-width="auto" >
      <el-form-item label="提醒名称" >
        <el-input v-model="form.name" autocomplete="off" />
      </el-form-item>

      <el-form-item label="提醒类型" >
        <el-select v-model="form.region" placeholder="Please select a zone">
          <el-option label="Zone No.1" value="shanghai" />
          <el-option label="Zone No.2" value="beijing" />
        </el-select>
      </el-form-item>
      <el-form-item label="所属车型" >
        <el-select v-model="form.region" placeholder="Please select a zone">
          <el-option label="Zone No.1" value="shanghai" />
          <el-option label="Zone No.2" value="beijing" />
        </el-select>
      </el-form-item>
      <el-form-item label="预计间隔里程" >
        <el-input v-model="form.name" autocomplete="off" style="width:320px;"/>km
      </el-form-item>
      <el-form-item label="预计间隔天数" >
        <el-input v-model="form.name" autocomplete="off" style="width:320px;"/>天
      </el-form-item>
      <el-form-item label="说明" >
        <el-input v-model="form.name" autocomplete="off" />
      </el-form-item>

    </el-form>
    <template #footer>
      <div class="dialog-footer footdialog">

        <el-button type="primary" @click="dialogFormVisible = false">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>




  <div class="searchbar" >
    <el-form ref="searchRef" :inline="true" :model="searchForm">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchForm.searchKey" placeholder="预警类型 " />
      </el-form-item>
      <el-form-item label="车型" prop="mcSeriesModelId">
        <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择车型" clearable filterable>
          <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" icon="search" >搜索</el-button>
      </el-form-item>
    </el-form>
  </div>
  <div class="tablebar">
    <el-button type="primary"  style="margin-bottom: 10px" @click="dialogFormVisible = true">添加</el-button>
    <el-table ref="multipleTableRef" :data="tableData" border>
      <el-table-column label="提醒名称">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预警类型">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="所属车型">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预警间隔里程">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="预警间隔天数">
        <template #default="scope">
          <div>
            <span>111</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="说明">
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