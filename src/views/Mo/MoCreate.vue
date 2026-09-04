<script setup>
import {finishMos, getLastMileage, getMoById, updateMo} from "@/api/mo";
import {computed, reactive, ref} from "vue";
import {useRoute, useRouter} from "vue-router";
import QueryPart from "./QueryPart.vue"
import {previewFile2, removeFile2, uploadFile2} from "@/api/file";
import {pageQueryVin} from "@/api/vin";
import {postDMSOpenTab} from "@/utils";
import {listShop} from "@/api/dict";
import {isAdmin, isShop, shop} from "@/utils/auth";
import {getBrandLabel} from "@/utils/brand.js";
import {pageQueryMrNotify} from "@/api/mr";
import {useAppStore} from "@/Stores/App";
import {canUseCoupon} from "@/api/coupon.js";
import VinDialog from "@/views/Mo/Vin.vue";

const actionRef = ref("new")
const moDtoRef = ref({
  mo: {orderType: "by", storeFaultDesc: "保养", repairPlan: "保养", orderSource: "store"},
  moParts: []
})
const router = useRouter()
const route = useRoute()
const queryPartRef = ref()
const couponDialogRef = ref(false)
const mileageDialogRef = ref(false)
const mrNotifyDialogRef = ref(false)
const couponRef = ref();
const mileageRef = ref();
const moImageList = ref([])
const moImageRef = ref({});
const searchKey = ref('');
const shops = ref([])
const shopMap = {}
// 门店按 mo.brand 过滤：门店 brand 为 0/空 表示所有品牌通用，其余需与 mo.brand 一致
const filteredShops = computed(() => {
  const brand = moDtoRef.value?.mo?.brand
  if (brand === null || brand === undefined || brand === '') return shops.value
  const b = String(brand)
  if (b === '0') return shops.value
  return shops.value.filter(s => {
    const sb = (s.brand === null || s.brand === undefined || s.brand === '') ? '0' : String(s.brand)
    return  sb === b
  })
})
const admin = ref(false)
const mrNotifysRef = ref([])
const mrNotifysShowRef = ref([])
const selectionMrNotify = ref([])
const vinDtoRef = ref({})
const vinDialogVisible = ref(false)
const ruleFormRef = ref(null)
const rules = reactive({
  storeId: [
    {required: true, message: '请选择', trigger: 'change'}
  ],
  vin: [
    {required: true, message: '请选择', trigger: 'change'}
  ],
  userPhone: [
    {required: true, message: '请填写', trigger: 'change'}
  ],
  storeFaultDesc: computed(() => {
    if (moDtoRef.value.mo.orderType === 'wx') {
      return [
        {required: true, message: '请填写', trigger: 'change'}
      ];
    } else {
      return [];
    }
  }),
  repairPlan: computed(() => {
    if (moDtoRef.value.mo.orderType === 'wx') {
      return [
        {required: true, message: '请填写', trigger: 'change'}
      ];
    } else {
      return [];
    }
  }),
})

const initData = async () => {
  actionRef.value = route.query.action || "new"
  const moId = route.query.id
  if (moId) {
    const moDto = (await getMoById({moId})).data;
    if (moDto) {
      moDtoRef.value.mo = moDto.mo;
      moDtoRef.value.moParts = moDto.moParts;
      moDtoRef.value.moOperationLogs = moDto.moOperationLogs;
    }
  }


  moImageList.value = moDtoRef.value.mo.storeImageData ? JSON.parse(moDtoRef.value.mo.storeImageData) : []

  shops.value = (await listShop()).data
  for (const o of shops.value) {
    shopMap[o.id] = o
  }

  admin.value = isAdmin()
  if (isShop()) {
    if (!moDtoRef.value.mo.storeId) {
      //如果门店id为空，设置为当前登录的门店
      const loginShop = shop();
      moDtoRef.value.mo.storeId = loginShop.id;
    }
  }
  if (moDtoRef.value.mo.vin) {
    const {data} = await pageQueryMrNotify({vin: moDtoRef.value.mo.vin})
    mrNotifysRef.value = data.list
    mrNotifysShowRef.value = 0
    for (const item of mrNotifysRef.value) {
      if (item.status === 0) {
        mrNotifysShowRef.value.push(item)
      }
    }
  }
}
initData();

const selectionMrNotifyChange = (val) => {
  selectionMrNotify.value = val
}

const moImageUpload = async (params) => {
  await uploadFile2(params, "mo", moImageList)
}

const moImageRemove = async (file) => {
  removeFile2(file, moImageList)
}

async function searchVin() {
  if (!searchKey.value) {
    console.log("车架号不能为空");
    return;
  }
  vinDtoRef.value = {}
  const params = {}
  params.searchKey = searchKey.value;
  const {data} = await pageQueryVin(params)
  const list = data.list || []

  if (list && list.length > 0) {
    const vinDto = list[0];
    vinDtoRef.value = vinDto
    moDtoRef.value.mo.vin = vinDto.vin;
    moDtoRef.value.mo.engineNo = vinDto.engineNo;
    moDtoRef.value.mo.mcSeriesModelId = vinDto.motorId;
    moDtoRef.value.mo.mcSeriesModelName = vinDto.motorName;
    moDtoRef.value.mo.userName = vinDto.ownerName;
    moDtoRef.value.mo.userPhone = vinDto.ownerPhone;
    moDtoRef.value.mo.warrantyStartDate = vinDto.warrantyStartDate;
    moDtoRef.value.mo.warrantyEndDate = vinDto.warrantyEndDate;
    moDtoRef.value.mo.vinRemarks = vinDto.remarks;
    moDtoRef.value.mo.brand = vinDto.brand;
    // 品牌变化后，已选门店若不在可用门店内则清空
    if (moDtoRef.value.mo.storeId && !filteredShops.value.some(s => s.id === moDtoRef.value.mo.storeId)) {
      moDtoRef.value.mo.storeId = null
    }

    if (moDtoRef.value.mo.vin) {
      const {data} = await pageQueryMrNotify({vin: moDtoRef.value.mo.vin})
      mrNotifysRef.value = data.list
      mrNotifysShowRef.value = []
      for (const item of mrNotifysRef.value) {
        if (item.status === 0) {
          mrNotifysShowRef.value.push(item)
        }
      }
    }

  }
}

const changeOrderType = async (type) => {
  moDtoRef.value.moParts = []
  moDtoRef.value.mo.storeFaultDesc = null
  moDtoRef.value.mo.repairPlan = null
  moDtoRef.value.mo.couponCode = null
  if (type === "by") {
    moDtoRef.value.mo.storeFaultDesc = "保养"
    moDtoRef.value.mo.repairPlan = "保养"
  }
}
const openQueryPart = async () => {
  if (!moDtoRef.value.mo.vin) {
    ElMessageBox.alert('请选择车架号')
    return
  }
  queryPartRef.value.initData()
}

const addParts = async (parts) => {
  if (!parts || parts.length === 0) return
  for (const part of parts) {
    const partId = part.id
    const r = moDtoRef.value.moParts.find(p => p.partId === partId)
    if (!r) {
      part.id = null
      part.partId = partId
      part.quantity = part.quantity ? part.quantity : 1
      moDtoRef.value.moParts.push(part)
    }
  }
}

const setMmileage = async () => {

  if (!mileageRef.value) {
    ElMessageBox.alert('车辆里程不能为空')
    return
  }

  const {data} = await getLastMileage({vin: moDtoRef.value.mo.vin})
  if (mileageRef.value < data) {
    ElMessageBox.alert('车辆里程不能小于上次里程')
    return
  }

  moDtoRef.value.mo.storeMileage = Number(mileageRef.value);//格式化 数字

  mileageDialogRef.value = false
}

const setCoupon = async () => {

  if (!couponRef.value) {
    ElMessageBox.alert('优惠劵不能为空')
    return
  }

  const mo = moDtoRef.value.mo
  let dto = {
    couponCode: couponRef.value,
    couponType: mo.orderType === "wx" ? "1" : "2",
    orderNum: mo.orderNumber,
    userId: mo.userId,
    userPhone: mo.userPhone,
    storeId: mo.storeId,
    mcSeriesModelId: mo.mcSeriesModelId,
    vin: mo.vin,
  };

  const {data} = await canUseCoupon(dto)
  if (!data) {
    ElMessageBox.alert('优惠券无效')
    return
  }

  moDtoRef.value.mo.couponCode = couponRef.value;
  couponDialogRef.value = false
}

const deletePart = (part) => {
  ElMessageBox.confirm(
      '确定删除吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(async () => {
    moDtoRef.value.moParts = moDtoRef.value.moParts.filter(item => item.partId !== part.partId);
  })
}

const createMo = async () => {
  await ruleFormRef.value.validate();
  await finishMo(true)
}

const finishMo = async (showMrNotifyDialog) => {

  // if (!moDtoRef.value.mo.diagramImageList || moDtoRef.value.mo.diagramImageList.length === 0) {
  //   ElMessageBox.alert('请上传维修图片')
  //   return
  // }

  if (!moDtoRef.value.mo.storeMileage) {
    mileageDialogRef.value = true
    return
  }

  if (showMrNotifyDialog) {
    //如果是 保养 ,忽略选择 后台会直接把 id选中
    if (moDtoRef.value.mo.orderType === "by") {

    } else {
      if (mrNotifysRef.value.length > 0) {
        mrNotifyDialogRef.value = true
        return
      }
    }
  }

  const ret = await ElMessageBox.confirm('确定要提交吗？', '提示', {confirmButtonText: '确定', cancelButtonText: '取消'})
  if (ret !== "confirm") return

  moDtoRef.value.mo.storeImageData = JSON.stringify(moImageList.value)

  moDtoRef.value.mo.mrNotifyIds = "[]"
  if (selectionMrNotify.value.length > 0) {
    moDtoRef.value.mo.mrNotifyIds = JSON.stringify(selectionMrNotify.value.map(m => m.id))
  }

  moDtoRef.value.mo.storeImageData = JSON.stringify(moImageList.value)
  const {data} = await updateMo(moDtoRef.value)
  if (data) {
    if ((await finishMos([{id: data.mo.id}])).data) {
      if (useAppStore().indms) {
        const dmsUrl = "mos"
        const iframeUrl = "/mos?1=1"
        postDMSOpenTab(dmsUrl, iframeUrl);
        return
      }
      router.push({path: "/mos", query: {}})
    }
  }
}
const returnDetail = async () => {
  if (useAppStore().indms) {
    const dmsUrl = "detailMo?id=" + moDtoRef.value.mo.id
    const iframeUrl = "/detailMo?id=" + moDtoRef.value.mo.id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({
    path: "/detailMo",
    query: {
      id: moDtoRef.value.mo.id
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
    <el-form status-icon :inline="true" v-show="actionRef === 'new'">
      <el-form-item label="" prop="searchKey">
        <el-input v-model="searchKey" placeholder="车架号" style="width:400px;"/>
      </el-form-item>
      <el-form-item label="" prop="searchKey">
        <el-button type="primary" icon="search" @click="searchVin">搜索</el-button>
      </el-form-item>
    </el-form>
    <div class="line"></div>

    <el-form ref="ruleFormRef" :model="moDtoRef.mo" :rules="rules">

      <el-row>
        <el-col :span="8">
          <el-form-item label="车型：">{{ moDtoRef.mo.mcSeriesModelName }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="车型vin：" prop="vin">
            {{ moDtoRef.mo.vin }}
            <el-button type="text" size="small" @click="viewVin" style="width:100px;" v-if="vinDtoRef && vinDtoRef.vin">
              档案
            </el-button>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="发动机号："> {{ moDtoRef.mo.engineNo }}</el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :span="8">
          <el-form-item label="三包期限：">
            {{ moDtoRef.mo.warrantyStartDate ? moDtoRef.mo.warrantyStartDate.replaceAll("T", " ").replaceAll(" 00:00:00", " ") : "" }}
            -
            {{ moDtoRef.mo.warrantyEndDate ? moDtoRef.mo.warrantyEndDate.replaceAll("T", " ").replaceAll(" 00:00:00", " ") : "" }}
            {{ moDtoRef.mo.vinRemarks }}
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="品牌：">
            {{ getBrandLabel(moDtoRef.mo.brand) }}
          </el-form-item>
        </el-col>
        <el-col :span="8">
        </el-col>
      </el-row>

      <el-row>
        <el-col :span="8">
          <el-form-item label="联系人：">
            <el-input v-model="moDtoRef.mo.userName" placeholder=" " style="width:200px;"
                      :disabled="actionRef === 'edit' "/>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="联系方式：" prop="userPhone">
            <el-input v-model="moDtoRef.mo.userPhone" placeholder=" " style="width:200px;"
                      :disabled="actionRef === 'edit' " maxlength="11"/>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="服务门店：" prop="storeId">
            <el-select v-model="moDtoRef.mo.storeId" placeholder="选择门店" clearable filterable
                       :disabled="!admin || actionRef === 'edit' ">
              <el-option v-for="item in filteredShops" :key="item.id" :label="item.id +' '+ item.shopName +' '+ item.brand"
                         :value="item.id"/>
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :span="8">
          <el-form-item label="服务项目：">
            <el-radio-group v-model="moDtoRef.mo.orderType" :disabled="moDtoRef.mo.id" @change="changeOrderType">
              <el-radio label="by">保养</el-radio>
              <el-radio label="zf">自费维修</el-radio>
              <el-radio label="wx">三包维修</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="车辆里程：" prop="storeMileage">
            <el-button @click="mileageDialogRef = true;mileageRef=0;" style="color: #4c8fd9">添加</el-button>&nbsp;&nbsp;&nbsp;&nbsp;
            <el-text>{{ moDtoRef.mo.storeMileage }}km</el-text>
            <el-text class="mx-1" type="danger">注：里程不能为空,不能小于上次里程</el-text>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="优惠劵：" prop="storeMileage">
            <el-button @click="couponDialogRef = true;couponRef=null;" style="color: #4c8fd9">添加</el-button>
            <el-text>{{ moDtoRef.mo.couponCode }}</el-text>
            <el-button @click="moDtoRef.mo.couponCode = null;" style="color: #4c8fd9" v-if="moDtoRef.mo.couponCode">
              清空
            </el-button>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :span="24">
          <div class="tx" v-show="mrNotifysShowRef.length > 0">
            <div class="tx-1" type="danger">该车存在以下提醒:</div>
            <div v-for="(item, index) in mrNotifysShowRef" :key="index" class="tx-1">
              <span>{{ index + 1 }}. {{ item.name }}</span>
              <span v-show="item.lastTime">（上次{{ item.lastTime }}，{{ item.lastMileage }}km）</span>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-row v-show="moDtoRef.mo.orderType === 'by'">
        <el-col :span="24">
          <div class="maintenance-notice">
            <div class="maintenance-notice-title">保养须知</div>
            <div class="maintenance-notice-item">
              <span class="maintenance-notice-label">1、常规保养</span>
              <p>请使用奔达原装机油，清晰上传机油机滤（齿轮油）行车证，仪表公里数照片。</p>
            </div>
            <div class="maintenance-notice-item">
              <span class="maintenance-notice-label">2、卡券保养</span>
              <p>（按照车辆说明书里程数进行保养，前后不能超过10%），（门店要人工核对行驶证、身份证，确保人车一致）</p>
              <p>
                DMS维保单要上传图片：材料（车辆、机油、机滤、空滤（CVT车型同步需要齿轮油），拍一张照片）、行驶证、仪表公里数照片</p>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-row v-show="moDtoRef.mo.orderType === 'wx'">
        <el-col :span="24">
          <div class="fill-example-card">
            <div class="fill-example-header">填写须知</div>
            <div class="fill-example-body">
              <div class="fill-example-desc">
                <div class="fill-example-line"><span class="fill-example-key">故障描述：</span>请填写正确的故障描述，维修前车辆的问题状况
                </div>
                <div class="fill-example-line"><span class="fill-example-key">维修方案：</span>请填写维修该故障所更换的配件和维修方式
                </div>
              </div>
              <div class="fill-example-divider">示例</div>
              <div class="fill-example-demo">
                <div class="fill-example-line"><span class="fill-example-key">故障描述：</span>时速60km急加速时发动机抖动，故障码******
                </div>
                <div class="fill-example-line"><span class="fill-example-key">维修方案：</span>更换火花塞4支、点火线圈1个，拆装更换并清除故障码试车
                </div>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-row v-show="moDtoRef.mo.orderType === 'wx'">
        <el-col :span="24">
          <div class="line"></div>
        </el-col>
      </el-row>

      <el-row v-show="moDtoRef.mo.orderType === 'wx'">
        <el-col :span="24">
          <el-form-item label="门店故障描述：" prop="storeFaultDesc">
            <el-input
                v-model="moDtoRef.mo.storeFaultDesc"
                style="width: 1000px"
                type="textarea"
                placeholder=""
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row v-show="moDtoRef.mo.orderType === 'wx'">
        <el-col :span="24">
          <el-form-item label="门店维修方案：" prop="repairPlan">
            <el-input
                v-model="moDtoRef.mo.repairPlan"
                style="width: 1000px"
                type="textarea"
                placeholder=""
            />
          </el-form-item>
        </el-col>
      </el-row>

    </el-form>

    <div class="line"></div>
    <el-form>
      <el-form-item label="配件明细：">
        <el-button @click="openQueryPart" type="primary" v-show="actionRef==='new' || actionRef==='deal' ">添加
        </el-button>
      </el-form-item>
      <el-form-item label="">
        <el-table ref="multipleTableRef" :data="moDtoRef.moParts" key="id" border>
          <el-table-column label="配件编号" prop="partNumber"></el-table-column>
          <el-table-column label="配件名称" prop="partName"></el-table-column>
          <el-table-column label="数量" prop="quantity" width="160px">
            <template #default="scope">
              <el-input-number v-model="scope.row.quantity" min="1" max="10000"></el-input-number>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100px">
            <template #default="scope">
              <el-button icon="Close" @click="deletePart(scope.row)" type="primary">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-form-item>

      <div style="display: flex;align-items:baseline"><span style="color:red;">*&nbsp;&nbsp;</span>
        <el-form-item label="图片材料（请上传行驶证、里程表图片）："></el-form-item>
      </div>
      <el-form-item label="" prop="diagramImageList">
        <div style="display: flex;">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="5"
              :auto-upload="true"
              list-type="picture"
              ref="moImageRef"
              :http-request="moImageUpload"
              :on-remove="moImageRemove"
              :on-preview="previewFile2"
              :file-list="moImageList"
          >
            <el-button slot="trigger">选取文件</el-button>
          </el-upload>
          <el-button style="margin-left: 10px" @click="moImageRef.submit()" v-if="false">上传</el-button>
        </div>
      </el-form-item>

    </el-form>

    <div>
      <el-button type="primary" @click="createMo(ruleFormRef)" style="width:100px;"
                 v-if="actionRef === 'new' ">
        创建维保单
      </el-button>
      <el-button type="primary" @click="createMo(ruleFormRef)" style="width:100px;"
                 v-if="actionRef === 'edit' ">
        保存维保单
      </el-button>
      <el-button type="primary" @click="finishMo(true)" style="width:100px;"
                 v-show="moDtoRef.mo.status === 0 && actionRef === 'deal'">
        立即处理
      </el-button>
      <el-button type="primary" @click="returnDetail" style="width:100px;" v-show="moDtoRef.mo.id">返回详情</el-button>
      <el-button type="primary" @click="returnList" style="width:100px;" v-show="!moDtoRef.mo.id">返回列表</el-button>


    </div>

  </div>

  <QueryPart ref="queryPartRef"
             :mcSeriesModelId="moDtoRef.mo.orderType==='wx'?moDtoRef.mo.mcSeriesModelId:null"
             :categoryId="moDtoRef.mo.orderType==='by'?6:null"
             @confirmAdd="addParts"></QueryPart>

  <el-dialog v-model="mileageDialogRef" title="添加里程" width="500">
    <el-form label-width="auto" ref="ruleFormRef" status-icon>
      <div style="text-align: center;">
        <el-input v-model="mileageRef" type="number" autocomplete="off" style="width:300px;"/>&nbsp;&nbsp;km
      </div>
      <div style="text-align: center;margin-top: 10px;">
        <el-button type="primary" @click="setMmileage">确定</el-button>
      </div>
    </el-form>
  </el-dialog>

  <el-dialog v-model="couponDialogRef" title="添加优惠劵" width="500">
    <el-form label-width="auto" ref="ruleFormRef" status-icon>
      <div style="text-align: center;">
        <el-input v-model="couponRef" type="text" autocomplete="off" style="width:300px;"/>
      </div>
      <div style="text-align: center;margin-top: 10px;">
        <el-button type="primary" @click="setCoupon">确定</el-button>
      </div>
    </el-form>
  </el-dialog>

  <el-dialog v-model="mrNotifyDialogRef" title="更新下次维保时间和里程" width="500">
    <el-table ref="multipleTableRef" :data="mrNotifysRef" border @selection-change="selectionMrNotifyChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="提醒项目" prop="name"></el-table-column>
    </el-table>
    <div style="text-align: center;margin-top: 10px;">
      <el-button type="primary" @click="finishMo(false)" style="width:100px;margin-right: 100px;">确定</el-button>
      <el-button type="primary" @click="mrNotifyDialogRef = false" style="width:100px;">取消</el-button>
    </div>
  </el-dialog>

  <VinDialog v-model="vinDialogVisible" :vin-dto="vinDtoRef"/>

</template>

<style lang="less" scoped>

.elForm {
  padding: 20px 30px;
}

.elForm .form {
  display: grid;
  grid-template-columns: 300px 300px 300px 300px;
}

.tx {
  background-color: #f2f2f2;
  padding: 10px;
  border-radius: 6px;
  color: orangered;
}

.tx-1 {
  padding: 5px;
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

.maintenance-notice {
  background: linear-gradient(135deg, #fff7e6 0%, #fffbe6 100%);
  border: 2px solid #ff9800;
  border-left: 6px solid #ff9800;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 10px;
  box-shadow: 0 2px 8px rgba(255, 152, 0, 0.15);
}

.maintenance-notice-title {
  font-size: 16px;
  font-weight: bold;
  color: #e65100;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px dashed #ffcc80;
  display: flex;
  align-items: center;
  gap: 6px;
}

.maintenance-notice-title::before {
  content: "⚠";
  font-size: 18px;
}

.maintenance-notice-item {
  margin-bottom: 10px;
}

.maintenance-notice-item:last-child {
  margin-bottom: 0;
}

.maintenance-notice-label {
  font-weight: bold;
  color: #e65100;
  font-size: 14px;
  display: block;
  margin-bottom: 4px;
}

.maintenance-notice-item p {
  margin: 2px 0 2px 12px;
  font-size: 13px;
  color: #5d4037;
  line-height: 1.8;
}

/* 填写示例卡片 */
.fill-example-card {
  background: linear-gradient(135deg, #e3f2fd 0%, #e8f5e9 100%);
  border: 1px solid #90caf9;
  border-left: 4px solid #2196f3;
  border-radius: 6px;
  margin-bottom: 10px;
  overflow: hidden;
}

.fill-example-header {
  background: linear-gradient(90deg, #2196f3, #42a5f5);
  color: #fff;
  font-size: 14px;
  font-weight: bold;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.fill-example-header::before {
  content: "💡";
  font-size: 14px;
}

.fill-example-body {
  padding: 12px 16px;
}

.fill-example-desc {
  margin-bottom: 10px;
}

.fill-example-divider {
  font-size: 13px;
  font-weight: bold;
  color: #2196f3;
  padding: 4px 0;
  margin-bottom: 6px;
  border-bottom: 1px dashed #bbdefb;
}

.fill-example-demo {
  background: rgba(255, 255, 255, 0.7);
  border-radius: 4px;
  padding: 8px 12px;
}

.fill-example-line {
  font-size: 13px;
  color: #37474f;
  line-height: 2;
}

.fill-example-key {
  font-weight: bold;
  color: #1565c0;
}

</style>
