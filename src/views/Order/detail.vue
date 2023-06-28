<script>
import {ref, reactive} from 'vue'
import {getRecordList} from '@/api/order'
import {Constants, desc} from '@/api/Constants'
import {View} from "@element-plus/icons-vue";

export default {
  components: {View},
  props: ['showDialog', 'order'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const statusMap = {
      '-1': '全部',
      '0': '待支付',
      '1': '待锁单',
      '2': '已锁单',
      '3': '已取消',
      '4': '待交付',
      '5': '已交付'
    }

    const payTypeMap = {
      1: '微信',
      2: '门店支付',
      3: '其他支付'
    }
    const payStatusMap = {
      0: '创建', 1: '支付成功', 2: '关闭', 3: '退款',
    }
    const title = ref('订单详情')
    const recordList = ref([])
    const firstOwnerPath = ref("")
    const handleClose = () => {
      emit('update:showDialog', false)
    }
    const beforeDialogOpen = async () => {

      {//record
        const {data} = await getRecordList({
          orderId: props.order.id
        })
        recordList.value = data
      }
      {//url
        firstOwnerPath.value = null
        if (props.order.status === 2
            || props.order.status === 4
            || props.order.status === 5) {
          if (props.order.preSaleId === 8) {
            firstOwnerPath.value = 'https://benda-motor-resource.oss-cn-hangzhou.aliyuncs.com/images/blackflag500/page/badge.png'
          } else if (props.order.preSaleId === 10) {
            firstOwnerPath.value = 'https://benda-motor-resource.oss-cn-hangzhou.aliyuncs.com/images/chinchilla450/page/badge.png'
          }
        }
      }
    }




    return {
      title,
      statusMap,
      payTypeMap,
      payStatusMap,
      recordList,
      handleClose,
      beforeDialogOpen,
      Constants,
      desc,
      firstOwnerPath
    }
  }
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="75%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
    <div class="content">
      <hr>
      <div class="detail">
        <div>
          <div style="display: flex;align-items: center;">
            <label>订单编号</label><span>{{ order.orderNum }}</span>
            <img v-if="firstOwnerPath" :src="firstOwnerPath" style="height: 30px ;width: 30px"/>
          </div>
          <div>
            <label>车型配置</label><span>{{ desc(order) + (order.package4 > 0 && order.motorcycleColor === '驭光蓝' && order.motorcycleSeries === Constants.MotorcycleSeries_HQ500 ? "（+￥" + order.package4 + "）" : "") }}</span>
          </div>

          <div v-if="order.motorcycleSeries === Constants.MotorcycleSeries_HQ500 ">
            <label>选装包</label>
            <span style="display: flex;flex-direction: column">
              <span v-if="order.package1 >0" style="padding: 5px 20px;"> Brembo品牌前制动系统（+￥{{ order.package1 }}）</span>
              <span v-if="order.package1 === 0" style="padding: 5px 20px;"> Brembo品牌前制动系统</span>

              <span v-if="order.motorcycleType === 'Ultra' && order.package3 >0" style="padding: 5px 20px;"> 自适应电子可调悬挂系统（+￥{{ order.package3 }}）</span>
              <span v-if="order.motorcycleType === 'Ultra' && order.package3 === 0" style="padding: 5px 20px;"> 自适应电子可调悬挂系统</span>

              <span v-if="order.package2 >0" style="padding: 5px 20px;"> 定速巡航系统（+￥{{ order.package2 }}）</span>
              <span v-if="order.package2 === 0" style="padding: 5px 20px;"> 定速巡航系统</span>
            </span>
          </div>
          <div>
            <label>交付门店</label><span>{{ order.province }}-{{ order.city }}-{{ order.district }} {{ order.shopName }} </span>
          </div>
          <div>
            <label>支付信息</label><span>{{ order.payTime }} {{ payTypeMap[order.payType] }} {{ !order.payAmount ? '' : order.payAmount + "元" }} {{ order.payNo }} </span>
          </div>
          <div>
            <label>最后更新</label><span>{{ order.updateTime }}</span>
          </div>
        </div>
        <div>
          <div>
            <label>预售编号</label><span>{{ order.preSaleCode }}</span>
          </div>
          <div>
            <label>订车用户</label><span>{{ order.username }} {{ order.phone }} {{ order.idCard }}</span>
          </div>
          <div>
            <label>服务顾问</label><span>{{ order.advisorName }} {{ order.advisorPhone }}</span>
          </div>
          <div>
            <label>锁单信息</label><span>{{ order.lockType === 1 ? "B锁: 截止到" : "A锁" }} {{ order.lockStartTime }} {{ order.lockEndTime }}</span>
          </div>
          <div>
            <label>实际车主</label><span> {{ order.ownerUserName }}  {{ order.ownerPhone }}</span>
          </div>
          <div>
            <label>交付时间</label><span> {{ order.deliveryTime }}</span>
          </div>
        </div>
        <div>
          <div>
            <label>状态</label>
            <view>{{ statusMap[order.status] }}</view>
          </div>
          <div>
            <label>车架号</label>
            <view>{{ order.vin }}</view>
          </div>
        </div>
      </div>
      <hr>
      <div class="record">
        <label>订单轨迹</label>
        <div v-for="r in recordList" :key="r.id">
          <span>{{ r.createTime }}</span>
          <span>{{ r.operateName }}</span>
          <span>{{ r.operateType }}</span>
          <span class="content" v-html="r.content.replaceAll('null','').replaceAll('-1.00','') "></span>
        </div>
      </div>
    </div>
  </el-dialog>
</template>
<style>

.content {

}

.content .detail {
  display: flex;

}

.content .detail div {
  padding: 10px;

}

.content label {
  padding: 10px;
  width: 100px;
}

.content span {
  padding: 10px;
  display: inline-block;
}

.content .record {
  padding: 10px 20px;
}

.content .record span {
  padding: 5px 5px 0 5px ;
  width: 200px;
  display: inline-block;
}

.content .record .content {
  padding: 5px 5px 20px 5px;
  width: 100%;
  display: inline-block;
}
</style>