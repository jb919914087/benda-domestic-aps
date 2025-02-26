<script setup>
import {getMoById} from "@/api/mo";
import {ref} from "vue";
import {useRoute, useRouter} from "vue-router";
import QueryPart from "./QueryPart.vue"
import {getLogisticsAmount} from "@/api/po";
import {getImageList, previewFile2, removeFile2, setImageList, uploadFile2} from "@/api/file";
const radio1 = ref('by')
const moDtoRef = ref({mo: {}, moParts: []})
const router = useRouter()
const route = useRoute()
const queryPartRef=ref()
const dialogFormVisible = ref(false)
const dialogFormVisibleTx = ref(false)
const mile=ref();
const mainImageList = ref([])
const mainImageRef = ref({});


const mainImageUpload = async (params) => {
  await uploadFile2(params, "PartCategoryMainImage", mainImageList)
}
const mainImageRemove = async (file) => {
  removeFile2(file, mainImageList)
}
const initData = async () => {
  const moId = route.query.id
  const moDto = (await getMoById({moId})).data;
  moDtoRef.value = moDto;
}
initData();
const openQueryPart = async () => {
  queryPartRef.value.initData()
}
const addMile = () => {
  dialogFormVisible.value = true
}
const addParts = async (parts) => {
  if (!parts || parts.length === 0) return
  for (const part of parts) {
    part.partId = part.id
    const r = moDtoRef.value.moParts.find(p => p.partId === part.partId)
    if (!r) {
      moDtoRef.value.moParts.push(part)
    }
  }
  await updateAmount()
}
const updateAmount = async () => {

  moDtoRef.value.partAmount = 0
  for (let part of moDtoRef.value.moParts) {
    if (!part.quantity || !part.amount) {
      part.quantity = 1
    }
    // part.unitPrice = part.purchasePriceCny
    // part.unitWeight = part.weight
    // part.amount = part.quantity * part.purchasePriceCny
    moDtoRef.value.moParts += part.amount
  }

  // const {data} = await getLogisticsAmount(poRef.value);
  // poRef.value.logisticsAmount = data.amount
  // poRef.value.freeShippingLacksAmount = data.freeShippingLacksAmount
  // poRef.value.orderAmount = poRef.value.partAmount + poRef.value.logisticsAmount

}
</script>
<template>
  <div class="elForm">
  <el-form status-icon >
    <el-form-item label="" prop="searchKey">
      <el-input v-model="searchKey" placeholder=" " style="width:400px;"/>&nbsp;&nbsp;&nbsp;&nbsp;<el-button type="primary" icon="search" @click="">搜索</el-button>
    </el-form-item>
  </el-form>

  <div class="line"></div>
  <el-form status-icon class="form">
    <el-form-item label="车型：">{{ moDtoRef.mo.mcSeriesModelName }}</el-form-item>
    <el-form-item label="车型vin：">
      {{ moDtoRef.mo.vin }}
    </el-form-item>
    <el-form-item label="发动机号：">111</el-form-item>
    <el-form-item label=""></el-form-item>
    <el-form-item label="联系人："> <el-input v-model="moDtoRef.mo.userName" placeholder=" " style="width:200px;"/></el-form-item>
    <el-form-item label="联系方式："> <el-input v-model="moDtoRef.mo.userPhone" placeholder=" " style="width:200px;"/></el-form-item>
    <el-form-item label="服务门店：">{{ moDtoRef.mo.storeName }}</el-form-item>
    <el-form-item label=""></el-form-item>
    <el-form-item label="服务项目：">
      <el-radio-group v-model="moDtoRef.mo.orderType">
        <el-radio value="by" >保养</el-radio>
        <el-radio value="wx" >维修</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="车辆里程："><el-button   @click="dialogFormVisible = true" >添加</el-button>&nbsp;&nbsp;&nbsp;&nbsp; <el-text >0</el-text>km</el-form-item>
    <el-form-item label=""><el-text class="mx-1" type="danger">注：里程不能未空,不能小于上次里程</el-text></el-form-item>
    <el-form-item label=""></el-form-item>

  </el-form>
    <div class="tx">
    <el-text >
      <el-text class="mx-1" type="danger">该车存在一下提醒:<br/>
        1.更换皮带 （上次:2024-01-12，6000km）
        2.更换刹车片（上次:2024-01-12，6000km）
      </el-text>
    </el-text>
    </div>
    <div class="line"></div>
    <br/>
    <el-form status-icon >
    <el-form-item label="故障描述：">
      <el-input
          v-model="textarea2"
          style="width: 1000px"
          type="textarea"
          placeholder=""
      />
    </el-form-item>
    <el-form-item label="维修方案：">
      <el-input
          v-model="textarea2"
          style="width: 1000px"
          type="textarea"
          placeholder=""
      />
    </el-form-item>
    </el-form>
    <el-text>
      <el-text >配件明细：<br/>
        <el-button   @click="openQueryPart" style="margin-top: 4px;margin-bottom: 4px;">添加</el-button>
        <br/>
      </el-text>
    </el-text>

    <el-table ref="multipleTableRef" :data="moDtoRef.moParts"   key="id" border>
      <el-table-column label="配件编号" prop="partNumber"></el-table-column>
      <el-table-column label="配件名称" prop="partName"></el-table-column>
      <el-table-column label="数量" prop="quantity" width="140px">
        <template #default="scope">
          <el-input-number v-model="scope.row.quantity" min="1" max="10000" @change="updateAmount"></el-input-number>
        </template>
      </el-table-column>
    </el-table>
    <br/>
    <el-text>
      <el-text >图片材料（请上传行驶证、里程表图片）：<br/>
        <el-form-item label="" prop="diagramImageList">
        <el-upload
            class="upload-demo"
            action="action"
            :limit="5"
            :auto-upload="false"
            list-type="picture"

            ref="mainImageRef"
            :http-request="mainImageUpload"
            :on-remove="mainImageRemove"
            :on-preview="previewFile2"
            :file-list="mainImageList"
        >
          <el-button slot="trigger">选取文件</el-button>
        </el-upload>
        <el-button style="margin-left: 10px" @click="mainImageRef.submit()">上传</el-button>
        </el-form-item>
      </el-text>
    </el-text>
    <br/>
    <br/>
    <div style="text-align: center;">
    <el-button type="primary"  @click="dialogFormVisibleTx = true" style="width:100px;">创建</el-button>
    </div>
  </div>
  <QueryPart ref="queryPartRef" @confirmAdd="addParts"></QueryPart>
  <el-dialog v-model="dialogFormVisible" title="添加里程" width="500">
    <el-form label-width="auto" ref="ruleFormRef"  status-icon>
        <div style="text-align: center;">
          <el-input v-model="mile" autocomplete="off" style="width:300px;"/>
        </div>
      <div style="text-align: center;margin-top: 10px;">
        <el-button type="primary" @click="">
          确定
        </el-button>
      </div>
    </el-form>
  </el-dialog>
  <el-dialog v-model="dialogFormVisibleTx" title="消除提醒" width="500">
    <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange" @row-click="handleRowClick">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="提醒项目" prop="partName"></el-table-column>
    </el-table>
  </el-dialog>
</template>

<style lang="less" scoped>

.elForm {
  padding: 20px 30px;
}
.elForm .form {
  display: grid;
  grid-template-columns: 300px 300px 300px 300px;
}
.tx{
  background-color: #f2f2f2;
  padding: 10px;
  border-radius: 6px;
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