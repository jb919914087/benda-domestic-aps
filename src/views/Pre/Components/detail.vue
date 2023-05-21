<script>
import {ref, reactive} from 'vue'
import {getRecordList} from '@/api/order'
import {Constants} from '@/api/Constants'

export default {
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
    const title = ref('选择门店')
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
      handleClose,
      beforeDialogOpen,
      Constants
    }
  }
}
</script>
<template>
  <el-dialog v-model="showDialog" :title="title" width="75%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
    <div>
      <label>订单编号</label><span>{{order.orderNum}}</span>
      <label>预售编号</label><span>{{order.saleId}}</span>
      <label>状态</label><span>{{statusMap[order.status]}}</span>
    </div>
    <div>
      <label>车型配置</label><span></span>
      <label>订车用户</label><span></span>
    </div>
    <div>
      <label>交付门店</label><span></span>
      <label>产品顾问</label><span></span>
    </div>
    <div>
      <label>支付信息</label><span></span>
      <label>锁单德息</label><span></span>
    </div>
    <div>
      <label>最后更新</label><span></span>
    </div>
    <div>
      <label>订单轨迹</label>
      <div>
      </div>
    </div>

  </el-dialog>
</template>
<style lang="less" scoped>

</style>