<script>
import {ref, reactive} from 'vue'
import {getRecordList} from '@/api/order'
import {Constants} from '@/api/Constants'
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
      2: '支付宝',
      3: '门店支付'
    }

    const title = ref('订单详情')
    const recordList = ref([])
    const handleClose = () => {
      emit('update:showDialog', false)
    }
    const beforeDialogOpen = async () => {
      const {data} = await getRecordList({
        orderId: props.order.id
      })
      recordList.value = data
    }
    return {
      title,
      statusMap,
      payTypeMap,
      recordList,
      handleClose,
      beforeDialogOpen,
      Constants
    }
  }
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="75%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
    <hr>
    <div class="detail">
      <div>
        <label>订单编号</label><span>{{ order.orderNum }}</span>
        <label>预售编号</label><span>{{ order.preSaleCode }}</span>
        <label>状态</label><view>{{ statusMap[order.status] }}</view>
      </div>
      <div>
        <label>车型配置</label><span>{{ order.motorcycleSeries }}{{ order.motorcycleType }}{{ order.motorcycleColor }}{{ order.motorcycleConfig }}</span>
        <label>订车用户</label><span>{{ order.username }}{{ order.phone }} {{ order.idCard }}</span>
      </div>
      <div>
        <label>交付门店</label><span>{{ order.province }}-{{ order.city }}-{{ order.district }} {{ order.shopName }} </span>
        <label>产品顾问</label><span>{{ order.advisorName }} {{ order.advisorPhone }}</span>
      </div>
      <div>
        <label>支付信息</label><span>{{ order.payTime }} {{ payTypeMap[order.payType] }} {{ order.payAmount }} {{ order.payNo }}</span>
        <label>锁单信息</label><span>{{ order.lockType === 1 ? "B: 截止到" : "A" }} {{ order.lockStartTime }} {{ order.lockEndTime }}</span>
      </div>
      <div>
        <label>最后更新</label><span>{{ order.updateTime }}</span>
      </div>
      <hr>
      <div>
        <label>订单轨迹</label>
        <div class="record" v-for="r in recordList" :key="r.id">
          <span>{{ r.createTime }}</span>
          <span>{{ r.operateName }}</span>
          <span>{{ r.operateType }}</span>
          <span class="content" v-html="r.content "></span>
        </div>
      </div>
    </div>
  </el-dialog>
</template>
<style>

.detail > div {
  padding: 15px;
  font-size: large;
}

.detail div > label {
  padding: 15px;
  width: 100px;
}

.detail div > span {
  padding: 15px;
  width: 450px;
  display: inline-block;
}
.detail .record{
  font-size: smaller;
}
.detail .record span{
  padding: 15px;
  width: 200px;
  display: inline-block;
}
.detail .record .content {
  padding: 15px;
  width: 500px;
  display: inline-block;
}
</style>