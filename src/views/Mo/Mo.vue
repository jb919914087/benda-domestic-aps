<template>

  <div class="elForm" >
    <el-form status-icon class="form">
      <el-form-item label="下单人：">111</el-form-item>
      <el-form-item label="下单时间：">2222</el-form-item>
      <el-form-item label="扣款账户："> 11111</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="配件金额：">111</el-form-item>
      <!-- TODO：在和业务讨论 什么时候 放开-->
      <el-form-item label="运费金额：">111</el-form-item>
      <el-form-item label="订单金额：">11111</el-form-item>
      <el-form-item label="备注：" class="remarks">22222222</el-form-item>
    </el-form>

  <div class="line"></div>
    <el-form status-icon class="form">
      <el-form-item label="下单人：">111</el-form-item>
      <el-form-item label="下单时间：">2222</el-form-item>
      <el-form-item label="扣款账户："> 11111</el-form-item>
      <el-form-item label=""></el-form-item>
      <el-form-item label="配件金额：">111</el-form-item>
      <!-- TODO：在和业务讨论 什么时候 放开-->
      <el-form-item label="运费金额：">111</el-form-item>
      <el-form-item label="订单金额：">11111</el-form-item>
      <el-form-item label="备注：" class="remarks">22222222</el-form-item>
    </el-form>
      <el-text><el-text class="mx-1" type="danger">用户故障描述：</el-text>发动机异响，需要处理</el-text>
    <br/>
    <br/>
      <el-text><el-text class="mx-1" type="danger">用户故障描图片:</el-text></el-text>
    <div>
      <el-image class="imageposition" style="width: 100px; height: 100px" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg"  />
      <el-image class="imageposition" style="width: 100px; height: 100px" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg"  />
      <el-image class="imageposition" style="width: 100px; height: 100px" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg"  />
      <el-image class="imageposition" style="width: 100px; height: 100px" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg"  />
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
<script setup>
import { ref } from 'vue'
const activeName = ref('first')
const handleClick = (tab, event) => {
  console.log(tab, event)
}
</script>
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