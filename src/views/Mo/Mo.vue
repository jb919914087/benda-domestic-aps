<script setup>
import { ref } from 'vue'
import {useRoute, useRouter} from "vue-router";
import {getMoById} from "@/api/mo";
const activeName = ref('first')
const router = useRouter()
const route = useRoute()
const moDtoRef = ref({mo: {}})


const initData = async () => {
  const moId = route.query.id
  const moDto =(await getMoById({moId})).data;
  moDtoRef.value=moDto;
}
initData();
const handleClick = (tab, event) => {
  console.log(tab, event)
}
</script>
<template>

  <div class="elForm" >
    <el-form status-icon class="form">
      <el-form-item label="服务单号：">{{moDtoRef.mo.orderNumber}}</el-form-item>
      <el-form-item label="状态：">{{moDtoRef.mo.status == -1 ? "已取消" : moDtoRef.mo.status== 0 ? "待服务" : moDtoRef.mo.status ? "已完成" : ""}}</el-form-item>
      <el-form-item label="来源："> {{moDtoRef.mo.orderSource}}</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="车型：">{{moDtoRef.mo.mcSeriesModelName}}</el-form-item>
      <!-- TODO：在和业务讨论 什么时候 放开-->
      <el-form-item label="车辆VIN：">{{moDtoRef.mo.vin}}</el-form-item>
      <el-form-item label="创建时间：">{{moDtoRef.mo.createdTime}}</el-form-item>
      <el-form-item label="完结时间：">{{moDtoRef.mo.finishTime}}</el-form-item>
    </el-form>

  <div class="line"></div>
    <el-form status-icon class="form">
      <el-form-item label="服务门店：">{{moDtoRef.mo.storeName}}</el-form-item>
      <el-form-item label="服务项目：">{{moDtoRef.mo.orderType== 'by' ? "保养" : "维修" }}</el-form-item>
      <el-form-item label="预约时间："> {{moDtoRef.mo.reserveTime}}</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="联系人："> {{moDtoRef.mo.userName}}</el-form-item>
      <!-- TODO：在和业务讨论 什么时候 放开-->
      <el-form-item label="联系方式："> {{moDtoRef.mo.userPhone}}</el-form-item>
      <el-form-item label="车辆里程："> {{moDtoRef.mo.mileage}}</el-form-item>
    </el-form>
    <el-text><el-text class="mx-1" type="danger">用户故障描述：</el-text>  {{moDtoRef.mo.storeFaultDesc}}</el-text>
    <br/>
    <br/>
      <el-text><el-text class="mx-1" type="danger">用户故障描图片:</el-text></el-text>
    <div>
      <el-image class="imageposition" style="width: 100px; height: 100px" :src="moDtoRef.mo.imageData"  />
    </div>

    <el-tabs v-model="activeName" class="demo-tabs" @tab-click="handleClick">
      <el-tab-pane label="维修方案" name="first">维修方案</el-tab-pane>
      <el-tab-pane label="配件明细" name="second">配件明细</el-tab-pane>
      <el-tab-pane label="图片材料" name="third">图片材料</el-tab-pane>
      <el-tab-pane label="评价" name="fourth">评价</el-tab-pane>
      <el-tab-pane label="操作记录" name="fifth">操作记录</el-tab-pane>
    </el-tabs>

  </div>

</template>

<style lang="less" scoped>

.demo-tabs > .el-tabs__content {
  padding: 32px;
  color: #6b778c;
  font-size: 32px;
  font-weight: 600;
}

.elForm {
  padding: 20px 30px;
}
.desp-div{
  margin: 10px 0;
}
.elForm .form {
  display: grid;
  grid-template-columns: 300px 300px 300px 300px;
}
.imageposition{
  margin: 10px 10px;
}

.elForm .form .remarks {
  grid-column-start: 1;
  grid-column-end: 4;
}
.dialog-footer {
  display: flex;
  justify-content: center;
}

.el-form-item--default {
  margin-right: 10px;
}

.line {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
  border-bottom: solid 1px #cccccc;
  margin-top: 10px;
  margin-bottom: 20px;
}


</style>