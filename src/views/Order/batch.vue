<script>
import {ref} from 'vue'
import {batchCheck, batchDo, cancel} from '@/api/order'
import {Constants, desc} from '@/api/Constants'
import {View} from "@element-plus/icons-vue";


export default {
  components: {View},
  props: ['showDialog', 'order'],
  emits: ['update:showDialog', 'refresh', 'showDetail'],
  setup(props, {emit}) {
    const title = ref('批量出厂')
    const motorcycleSeries = ref(Constants.MotorcycleSeries_HQ500)
    const orderNums = ref("")
    const showInputInfo = ref(true)
    const showErrorInfo = ref(false)
    const showConfirmInfo = ref(false)
    const orderBatchVo = ref({})
    const statusMap = {
      '-1': '全部',
      '0': '待支付',
      '1': '待锁单',
      '2': '已锁单',
      '3': '已取消',
      '4': '待交付',
      '5': '已交付'
    }

    const beforeDialogOpen = () => {
      showInputInfo.value = true
      showErrorInfo.value = false
      showConfirmInfo.value = false
      orderNums.value = ""
    }

    const handleClose = () => {
      emit('update:showDialog', false)
    }

    const handleBatchCheck = async () => {
      if (orderNums.value.trim().length <= 5) {
        ElMessageBox.alert('请输入正确的订单号', '提示', {confirmButtonText: '确定',})
        return
      }
      const ret = await batchCheck({
        motorcycleSeries: motorcycleSeries.value,
        orderNums: orderNums.value.trim().split("\n")
      })
      orderBatchVo.value = ret.data
      if (orderBatchVo.value.errorCount === 0) {
        showInputInfo.value = false
        showErrorInfo.value = false
        showConfirmInfo.value = true
      } else if (orderBatchVo.value.errorCount >= 0) {
        showInputInfo.value = false
        showErrorInfo.value = true
        showConfirmInfo.value = false
      } else if (orderBatchVo.value.uploadNum === 0) {
        ElMessageBox.alert('上传订单为空', '提示', {confirmButtonText: '确定',})
      }
    }
    const handleBackCheck = () => {
      showInputInfo.value = true
      showErrorInfo.value = false
      showConfirmInfo.value = false
    }
    const handleBatchDo = async () => {
      ElMessageBox.confirm(
          '否确认出厂这一批次共计' + orderBatchVo.value.uploadNum + '笔订单，并对用户发送短信通知？',
          '提示',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
          }
      ).then(async () => {
        if (orderNums.value.trim().length <= 5) {
          ElMessageBox.alert('请输入正确的订单号', '提示', {confirmButtonText: '确定',})
          return
        }
        const ret = await batchDo({
          motorcycleSeries: motorcycleSeries.value,
          orderNums: orderNums.value.trim().split("\n")
        })

        orderBatchVo.value = ret.data
        if (orderBatchVo.value.errorCount === 0) {
          ElMessage.success('操作成功')
          handleClose()
          emit('refresh')
        } else {
          showInputInfo.value = false
          showErrorInfo.value = true
          showConfirmInfo.value = false
        }
      }).catch(() => {
      })
    }
    const showDetail = (order) => {
      emit('showDetail', order)
    }
    return {
      title,
      handleClose,
      handleBatchCheck,
      handleBackCheck,
      handleBatchDo,
      beforeDialogOpen,
      Constants,
      desc,
      motorcycleSeries,
      orderNums,
      showInputInfo,
      showErrorInfo,
      showConfirmInfo,
      orderBatchVo,
      statusMap,
      showDetail,
    }
  }
}
</script>

<template>
  <el-dialog v-model="showDialog" :title="title" width="50%" :before-close="handleClose" :fullscreen="false" @opened="beforeDialogOpen">
    <div class="content">
      <hr>
      <div class="inputInfo" v-if="showInputInfo">
        <div>
          <label>出厂车型：</label>
          <el-select v-model="motorcycleSeries" prop="motorcycleSeries" clearable filterable>
            <el-option :label="Constants.MotorcycleSeries_HQ500" :value="Constants.MotorcycleSeries_HQ500"></el-option>
            <el-option :label="Constants.MotorcycleSeries_JJL450" :value="Constants.MotorcycleSeries_JJL450"></el-option>
          </el-select>
        </div>
        <div>
          <label>出厂订单：</label>
          <el-input v-model="orderNums" prop="orderNums" type="textarea" :rows="10"></el-input>
        </div>
        <div>
          <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
          <el-button type="primary" icon="Position" @click="handleBatchCheck()">下一步</el-button>
        </div>
      </div>
      <div class="errorInfo" v-if="showErrorInfo">
        <div>
          <label>出厂车型：<span>{{ motorcycleSeries }}</span></label>
          <label>上传数量：<span>{{ orderBatchVo.uploadNum }}</span></label>
        </div>
        <div>
          <label>您输入的订单有错误</label>
          <div>
            <div v-for="code in orderBatchVo.notfoudList"><span><a @click="showDetail()" href="javascript:return" style="color: blue">{{ code }}</a> </span><span>订单号不存在</span></div>
            <div v-for="o in orderBatchVo.errorSaleConfigList"><span> <a @click="showDetail(o)" href="javascript:return" style="color: blue">{{ o.orderNum }}</a></span><span>非本次出厂车型</span></div>
            <div v-for="o in orderBatchVo.errorStatusList"><span> <a @click="showDetail(o)" href="javascript:return" style="color: blue">{{ o.orderNum }}</a></span><span>状态为：{{ statusMap[o.status] }}，不可出厂</span></div>
          </div>
        </div>
        <div>
          <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
          <el-button type="primary" icon="Position" @click="handleBackCheck()">返回检查</el-button>
        </div>
      </div>
      <div class="confirmInfo" v-if="showConfirmInfo">
        <div>
          <label><span>请仔细校对出厂车辆版本，交车省份和门店数据</span></label>
        </div>
        <div>
          <label>出厂车型：<span>{{ motorcycleSeries }}</span></label>
          <label>上传数量：<span>{{ orderBatchVo.uploadNum }}</span></label>
        </div>
        <div>
          <label>创建区间：<span>{{ orderBatchVo.startCreateTime }} - {{ orderBatchVo.endCreateTime }}</span></label>
          <label>锁单区间：<span>{{ orderBatchVo.startLockTime }} - {{ orderBatchVo.endLockTime }}</span></label>
        </div>
        <div>
          <div>
            <label>版本汇总</label>
            <div>
              <div v-for="o in orderBatchVo.versionSumList"><span>{{ o.key }}</span><span>{{ o.value }}</span></div>
            </div>
          </div>
          <div>
            <label>省份汇总</label>
            <div>
              <div v-for="o in orderBatchVo.provinceSumList"><span>{{ o.key }}</span><span>{{ o.value }}</span></div>
            </div>
          </div>
          <div>
            <label>门店汇总</label>
            <div>
              <div v-for="o in orderBatchVo.shopSumList"><span>{{ o.key }}</span><span>{{ o.value }}</span></div>
            </div>
          </div>
        </div>
        <div>
          <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
          <el-button type="primary" icon="Position" @click="handleBatchDo()">确认出厂</el-button>
        </div>
      </div>
    </div>
  </el-dialog>
</template>
<style>

.content {

}

.content .inputInfo {


}

.content .errorInfo {


}

.content .confirmInfo {


}

</style>