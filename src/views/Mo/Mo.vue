<script setup>
import {ref} from 'vue'
import {useRoute, useRouter} from "vue-router";
import {getMoById} from "@/api/mo";
import MoPart from "@/views/Mo/MoPart.vue";
import MoImage from "@/views/Mo/MoImage.vue";
import MoOperationLog from "@/views/Mo/MoOperationLog.vue";
import {useAppStore} from "@/Stores/App";
import {postDMSOpenTab} from "@/utils";
import {getBrandLabel} from "@/utils/brand.js";
import {pageQueryVin} from "@/api/vin.js";
import VinDialog from "@/views/Mo/Vin.vue";


const activeName = ref('first')
const router = useRouter()
const route = useRoute()
const orderTypeRef = ref({by: "保养", wx: "三包维修", zf: "自费维修"})
const moDtoRef = ref({mo: {}})
const moPartRef = ref()
const moImageRef = ref()
const storeMoImageRef = ref()
const moOperationLogRef = ref()
const vinDtoRef = ref({})
const vinDialogVisible = ref(false)
async function searchVin(searchKey) {  
  const params = {}
  params.searchKey = searchKey ;
  const {data} = await pageQueryVin(params)
  const list = data.list || []

  if (list && list.length > 0) {
    const vinDto = list[0];
    vinDtoRef.value = vinDto;
    moDtoRef.value.mo.warrantyStartDate = vinDto.warrantyStartDate;
    moDtoRef.value.mo.warrantyEndDate = vinDto.warrantyEndDate;
    moDtoRef.value.mo.vinRemarks = vinDto.remarks;
  }
}


const initData = async () => {
  const moId = route.query.id
  moDtoRef.value = (await getMoById({moId})).data;
  moPartRef.value.setTableData(moDtoRef.value.moParts)
  moImageRef.value.setTableData(JSON.parse(moDtoRef.value.mo.imageData))
  storeMoImageRef.value.setTableData(JSON.parse(moDtoRef.value.mo.storeImageData))
  moOperationLogRef.value.setTableData(moDtoRef.value.moOperationLogs)
  searchVin( moDtoRef.value.mo.vin)    
}

initData();
const handleClick = (tab, event) => {
  console.log(tab, event)
}
const deal = (id) => {
  if (useAppStore().indms) {
    const dmsUrl = "moCreate?action=deal&id=" + id
    const iframeUrl = "/moCreate?action=deal&id=" + id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({
    path: "/moCreate",
    query: {
      action: "deal",
      id: id
    }
  })
}

const returnList = async () => {
  if (useAppStore().indms) {
    const dmsUrl = "mos"
    const iframeUrl = "/mos?1=1"
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }
  router.push({path: "/mos", query: {}})
}

const viewVin = async () => {
  vinDialogVisible.value = true
}


</script>
<template>

  <div class="elForm">
    <el-form status-icon class="form">
      <el-form-item label="服务单号：">{{ moDtoRef.mo.orderNumber }}</el-form-item>
      <el-form-item label="状态：">
        {{orderTypeRef[moDtoRef.mo.orderType]}}
      </el-form-item>
      <el-form-item label="来源："> {{ moDtoRef.mo.orderSource == "app" ? "APP" : "线下门店" }}</el-form-item>
      <el-form-item label="创建时间：">{{
          moDtoRef.mo.createdTime ? moDtoRef.mo.createdTime.replaceAll("T", " ") : ""
        }}
      </el-form-item>
      <el-form-item label="品牌：">{{ getBrandLabel(moDtoRef.mo.brand) }}</el-form-item>
      <el-form-item label="车型：">{{ moDtoRef.mo.mcSeriesModelName }}</el-form-item>
      <el-form-item label="车辆VIN：">        
        {{ moDtoRef.mo.vin }}
        <el-button type="text" size="small" @click="viewVin">档案</el-button>
      </el-form-item>
      <el-form-item label="发动机号：">{{ moDtoRef.mo.engineNo }}</el-form-item>
      <el-form-item label="三包期限：">
        {{ moDtoRef.mo.warrantyStartDate ? moDtoRef.mo.warrantyStartDate.replaceAll("T", " ") .replaceAll(" 00:00:00", " ") : ""}} - 
        {{ moDtoRef.mo.warrantyEndDate ? moDtoRef.mo.warrantyEndDate.replaceAll("T", " ").replaceAll(" 00:00:00", " ") : ""}}
        {{ moDtoRef.mo.vinRemarks }}
      </el-form-item>
      <el-form-item label="完结时间：">{{
          moDtoRef.mo.finishTime ? moDtoRef.mo.finishTime.replaceAll("T", " ") : ""
        }}
      </el-form-item> 
      <el-form-item label="备注：">{{
          moDtoRef.mo.remarks 
        }}
      </el-form-item>
    </el-form>

    <div class="line"></div>
    <el-form status-icon class="form">
      <el-form-item label="服务门店：">{{ moDtoRef.mo.storeName }}</el-form-item>
      <el-form-item label="服务项目：">
        {{ moDtoRef.mo.orderType === 'by' ? "保养" : (moDtoRef.mo.orderType === 'dj' ? "点检" : (moDtoRef.mo.orderType === 'wx' ? "三包维修" : "自费维修")) }}
      </el-form-item>
      <el-form-item label="预约时间："> {{ moDtoRef.mo.reserveTime }}</el-form-item>
      <el-form-item label="联系人："> {{ moDtoRef.mo.userName }}</el-form-item>
      <el-form-item label="联系方式："> {{ moDtoRef.mo.userPhone }}</el-form-item>
      <el-form-item label="车辆里程（用户提供）："> {{ moDtoRef.mo.mileage }}</el-form-item>
      <el-form-item label="车辆里程（门店提供）："> {{ moDtoRef.mo.storeMileage }}</el-form-item>
    </el-form>

    <el-form status-icon class="form">
      <el-form-item label="优惠券：">{{ moDtoRef.mo.couponName }} {{ moDtoRef.mo.couponCode }}</el-form-item>
      <el-form-item label="优惠券金额：">{{ moDtoRef.mo.couponPrice ? "￥" : "" }} {{
          moDtoRef.mo.couponPrice
        }}
      </el-form-item>
      <el-form-item label="商户结算：">
        {{ moDtoRef.mo.couponSettlementPrice ? "￥" : "" }}{{ moDtoRef.mo.couponSettlementPrice }}
      </el-form-item>
    </el-form>

    <el-form status-icon v-show="moDtoRef.mo.orderType === 'wx'">
      <el-form-item label="用户故障描述：">{{ moDtoRef.mo.faultDesc }}</el-form-item>
      <el-form-item label="用户故障描图片：">
        <MoImage ref="moImageRef"></MoImage>
      </el-form-item>
    </el-form>

    <el-tabs v-model="activeName" class="demo-tabs" @tab-click="handleClick" v-show="moDtoRef.mo.status === 1">
      <el-tab-pane label="维修方案" name="first" v-show="moDtoRef.mo.orderType === 'wx'">
        <el-form status-icon>
          <el-form-item label="门店故障描述：">{{ moDtoRef.mo.storeFaultDesc }}</el-form-item>
          <el-form-item label="门店维修方案：">{{ moDtoRef.mo.repairPlan }}</el-form-item>
        </el-form>
      </el-tab-pane>
      <el-tab-pane label="配件明细" name="second">
        <MoPart ref="moPartRef"></MoPart>
      </el-tab-pane>
      <el-tab-pane label="图片材料" name="third">
        <MoImage ref="storeMoImageRef"></MoImage>
      </el-tab-pane>
      <el-tab-pane label="评价" name="fourth">
        <el-form status-icon>
          <el-form-item label="评分：">
            {{ moDtoRef.mo.commentScore && moDtoRef.mo.commentScore > -1 ? moDtoRef.mo.commentScore + "分" : "未评价" }}
          </el-form-item>
          <el-form-item label="评价时间：">{{ moDtoRef.mo.commentTime }}</el-form-item>
          <el-form-item label="评价内容：">{{ moDtoRef.mo.commentContent }}</el-form-item>
        </el-form>
      </el-tab-pane>
      <el-tab-pane label="操作记录" name="fifth">
        <MoOperationLog ref="moOperationLogRef"></MoOperationLog>
      </el-tab-pane>
    </el-tabs>

    <div>
      <el-button type="primary" @click="deal(moDtoRef.mo.id);" v-if="moDtoRef.mo.status === 0">立即处理</el-button>
      <el-button type="primary" @click="returnList" style="width:100px;">返回列表</el-button>
      
    </div>

    <VinDialog v-model="vinDialogVisible" :vin-dto="vinDtoRef" />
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

.desp-div {
  margin: 10px 0;
}

.elForm .form {
  display: grid;
  grid-template-columns: 300px 300px 300px 300px;
}

.imageposition {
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
