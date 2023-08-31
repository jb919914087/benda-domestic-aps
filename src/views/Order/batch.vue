<script>
import {nextTick, ref} from 'vue'
import {batchCheck, batchDo, cancel} from '@/api/order'
import {Constants, desc} from '@/api/Constants'
import {View} from "@element-plus/icons-vue";
import {getAllModel} from "@/api/manage";


export default {
  components: {View},
  props: ['showDialog', 'order'],
  emits: ['update:showDialog', 'refresh', 'showDetail'],
  setup(props, {emit}) {
    const title = ref('批量出厂')
    const allModelRef = ref(null)
    const mcSeriesModelId = ref(null)
    const motorcycleSeries = ref(null)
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
          mcSeriesModelId: mcSeriesModelId.value,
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
    nextTick(async () => {
      const {data} = await getAllModel();
      allModelRef.value = data
    })

    const selectModel = (id) => {
      mcSeriesModelId.value = id;
      for (const m of allModelRef.value) {
        if (m.id === id) {
          console.log(m)
          motorcycleSeries.value = m.seriesModel
          break;
        }
      }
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
      allModelRef,
      mcSeriesModelId,
      motorcycleSeries,
      orderNums,
      showInputInfo,
      showErrorInfo,
      showConfirmInfo,
      orderBatchVo,
      statusMap,
      showDetail,
      selectModel
    }
  }
}
</script>

<template>
  <el-dialog v-model="showDialog" :title="title" width="900px" :before-close="handleClose" :fullscreen="false" :closeOnClickModal="false" @opened="beforeDialogOpen">
    <div class="batchContent">
      <hr>
      <div class="inputInfo" v-if="showInputInfo">
        <div>
          <label>出厂车型：</label>
          <el-select v-model="mcSeriesModelId" placeholder="请选择" @change="selectModel">
            <el-option v-for="model in allModelRef" :value="model.id" :label="model.seriesModel"/>
          </el-select>
        </div>
        <div>
          <label>出厂订单：</label>
          <el-input v-model="orderNums" prop="orderNums" type="textarea" :rows="10" style="width: 300px;"></el-input>
        </div>
        <div class="footer">
          <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
          <el-button type="primary" icon="Position" @click="handleBatchCheck()">下一步</el-button>
        </div>
      </div>
      <div class="errorInfo" v-if="showErrorInfo">
        <div class="line">
          <label>出厂车型：<span>{{ motorcycleSeries }}</span></label>
          <label>上传数量：<span>{{ orderBatchVo.uploadNum }}</span></label>
        </div>
        <div>
          <label style="font-weight: bold;color: red; font-size: large">您输入的订单有错误</label>
          <div class="sumInfo">
            <div v-for="code in orderBatchVo.notfoudList"><span><a @click="showDetail()" href="javascript:return" style="color: blue">{{ code }}</a> </span><span>订单号不存在</span></div>
            <div v-for="o in orderBatchVo.errorSaleConfigList"><span> <a @click="showDetail(o)" href="javascript:return" style="color: blue">{{ o.orderNum }}</a></span><span>非本次出厂车型</span></div>
            <div v-for="o in orderBatchVo.errorStatusList"><span> <a @click="showDetail(o)" href="javascript:return" style="color: blue">{{ o.orderNum }}</a></span><span>状态为：{{ statusMap[o.status] }}，不可出厂</span></div>
          </div>
        </div>
        <div class="footer">
          <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
          <el-button type="primary" icon="Position" @click="handleBackCheck()">返回检查</el-button>
        </div>
      </div>
      <div class="confirmInfo" v-if="showConfirmInfo">
        <div>
          <label style="font-weight: bold;color: red; font-size: large"><span>请仔细校对出厂车辆版本，交车省份和门店数据</span></label>
        </div>
        <div class="line">
          <label>出厂车型：<span>{{ motorcycleSeries }}</span></label>
          <label>上传数量：<span>{{ orderBatchVo.uploadNum }}</span></label>
        </div>
        <div class="line">
          <label>创建区间：<span>{{ orderBatchVo.startCreateTime }} - {{ orderBatchVo.endCreateTime }}</span></label>
          <label>锁单区间：<span>{{ orderBatchVo.startLockTime }} - {{ orderBatchVo.endLockTime }}</span></label>
        </div>
        <div class="containInfo">
          <div>
            <label>版本汇总</label>
            <div class="sumInfo">
              <div v-for="o in orderBatchVo.versionSumList"><span>{{ o.key }}</span><span>{{ o.value }}</span></div>
            </div>
          </div>
          <div>
            <label>省份汇总</label>
            <div class="sumInfo">
              <div v-for="o in orderBatchVo.provinceSumList"><span>{{ o.key }}</span><span>{{ o.value }}</span></div>
            </div>
          </div>
          <div>
            <label>门店汇总</label>
            <div class="sumInfo">
              <div v-for="o in orderBatchVo.shopSumList"><span>{{ o.key }}</span><span>{{ o.value }}</span></div>
            </div>
          </div>
        </div>
        <div class="footer">
          <el-button icon="RefreshRight" @click="handleClose()">取消</el-button>
          <el-button type="primary" icon="Position" @click="handleBatchDo()">确认出厂</el-button>
        </div>
      </div>
    </div>
  </el-dialog>
</template>
<style>

.batchContent > div > div {
  padding: 10px;
}

.batchContent label {
  vertical-align: top;
  font-weight: normal;

}

.batchContent label > span {
  font-weight: bold;
}

.batchContent .footer {
  display: flex;
  justify-content: center;
}

.batchContent .line {
  display: flex;
  justify-content: space-between;
}

.batchContent .containInfo {
  display: flex;

}

.batchContent .containInfo > div {
  width: 100%;
}

.batchContent .sumInfo {
  height: 350px;
  background: #eeeeee;
  margin: 10px 10px 10px 0;
  border-radius: 10px;
  padding: 15px;
  overflow-y: auto
}

.batchContent .sumInfo > div {
  margin: 5px;
  display: flex;
  justify-content: space-between;
}

.batchContent .sumInfo > div > span:nth-of-type(2) {
  font-weight: bold;
}

.batchContent .errorInfo .sumInfo {
  max-width: 50%;
}


</style>
