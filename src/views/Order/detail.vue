<script>
import {ref, reactive} from 'vue'
import {getRecordList} from '@/api/order'
import {Constants, desc, descType} from '@/api/Constants'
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
    const getPackageDescription = (option) => {
      if (option == null) return "";
      if (option.price === 0) {
        return option.value;
      } else {
        return option.value;
        //return option.value + "（￥" + option.price + "）";
      }
    }

    const beforeDialogOpen = async () => {
      {
        props.order.optionsMap = JSON.parse(props.order.optionPackage)
        console.log(props.order)
      }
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
      descType,
      firstOwnerPath,
      getPackageDescription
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
            <label style="width: 76px">订单编号</label><span>{{ order.orderNum }}</span>
            <img v-if="order.config.firstModelImg" :src="order.config.firstModelImg" style="height: 30px ;width: 30px"/>
          </div>
          <div>
            <label>车型配置</label><span>{{ descType(order) }}</span>
          </div>
          <div>
            <label>颜色</label>
            <view v-for="(options , name)  in order.optionsMap" :key="name">
              <view v-for="option in options" :key="option.id" style="padding: 0;">
                <view v-if="option.colour && option.select && option.value === order.motorcycleColor">
                  {{ getPackageDescription(option) }}
                  <text v-if="option.price <= 0"></text>
                  <text v-else-if="option.include === 1" style=" color: #AAAAAA">
                    <text style="text-decoration: line-through; text-decoration-color: #AAAAAA;">{{ '（+￥' + option.price + '）' }}</text>
                    限时免费
                  </text>
                  <text v-else-if="option.include !== 1" style=" color: #AAAAAA">{{ '（+￥' + option.price + '）' }}</text>
                </view>
              </view>
            </view>
          </div>

          <div style="display: flex; justify-content: left">
            <label style="width: 76px">选装包</label>
            <span style="display: flex;flex-direction: column">
              <view v-for="(options , name)  in order.optionsMap" :key="name">
                  <view v-if="options && options.length > 0 && !options[0].colour" style="display: flex;flex-direction: column">
                    <view v-for="option in options" :key="option.id" style="padding: 0;">
                      <view v-if="option.select || (option.selectType === 2 && option.include === 1) ">
                        {{ getPackageDescription(option) }}
                          <text v-if="option.price <= 0"></text>
                          <text v-else-if="option.include === 1" style=" color: #AAAAAA">
                            <text style="text-decoration: line-through; text-decoration-color: #AAAAAA;">{{ '（+￥' + option.price + '）' }}</text>
                            限时免费
                          </text>
                          <text v-else-if="option.include !== 1" style="color: #AAAAAA">{{ '（+￥' + option.price + '）' }}</text>
                      </view>
                    </view>
                  </view>
              </view>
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
  padding: 5px 5px 0 5px;
  width: 200px;
  display: inline-block;
}

.content .record .content {
  padding: 5px 5px 20px 5px;
  width: 100%;
  display: inline-block;
}
</style>
