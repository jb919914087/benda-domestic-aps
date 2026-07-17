<script setup>
import { ref, watch, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { pageQueryMo } from '@/api/mo'
import {useAppStore} from "@/Stores/App";
import {postDMSOpenTab} from "@/utils";
const router = useRouter()

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  vinDto: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['update:modelValue'])

const dialogVisible = ref(false)

watch(() => props.modelValue, (val) => {
  dialogVisible.value = val
})

watch(dialogVisible, (val) => {
  emit('update:modelValue', val)
})

// 维保记录列表
const moTableData = ref([])
const moPaging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})

const getMoList = async () => {
  if (!props.vinDto?.vin) return
  const params = {
    searchKey: props.vinDto.vin,
    curPage: moPaging.curPage,
    pageSize: moPaging.pageSize
  }
  const { data } = await pageQueryMo(params)
  moTableData.value = data.list || []
  moPaging.total = +data.total || 0
}

// 弹窗打开时加载列表
watch(dialogVisible, (val) => {
  if (val) {
    moPaging.curPage = 1
    getMoList()
  }
})

// 打开对应的 mo 维保单
const detailMo = (m) => {
  console.log("detailMo", m)
  return //test
  if (useAppStore().indms) {
    const dmsUrl = "detailMo?id=" + m.id
    const iframeUrl = "/detailMo?id=" + m.id
    postDMSOpenTab(dmsUrl, iframeUrl);
    return
  }

  router.push({path: "/detailMo", query: {id: m.id}})
}
</script>

<template>
  <el-dialog v-model="dialogVisible" title="车辆档案" width="1000px" :close-on-click-modal="false">
    <el-form status-icon class="vin-form">
      <el-row>
        <el-col :span="8">
          <el-form-item label="车架号：">{{ vinDto.vin }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="发动机号：">{{ vinDto.engineNo }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="车型名称：">{{ vinDto.motorName }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="车型颜色：">{{ vinDto.motorColor }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="车型状态：">{{ vinDto.motorStatus }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="车主姓名：">{{ vinDto.ownerName }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="车主电话：">{{ vinDto.ownerPhone }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="售出门店：">{{ vinDto.sellingStoreName }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="售出经销商：">{{ vinDto.sellingDistributorName }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="售出时间：">{{
              vinDto.sellingTime ? vinDto.sellingTime.replaceAll('T', ' ') : ''
            }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="三包有效期开始：">{{
              vinDto.warrantyStartDate ? vinDto.warrantyStartDate.replaceAll('T', ' ').replaceAll(" 00:00:00", " ") : ''
            }}</el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="三包有效期结束：">{{
              vinDto.warrantyEndDate ? vinDto.warrantyEndDate.replaceAll('T', ' ').replaceAll(" 00:00:00", " ") : ''
            }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注：">{{ vinDto.remarks }}</el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <!-- 维保记录列表 -->
    <div class="mo-list-section" v-if="moTableData.length">
      <el-divider content-position="left">维保记录</el-divider>
      <el-table :data="moTableData" border size="small">
        <el-table-column label="服务单号2" prop="orderNumber" min-width="180">
          <template #default="scope">
            <span class="mo-link" @click="detailMo(scope.row)">{{ scope.row.orderNumber }}</span>
          </template>
        </el-table-column>
        <el-table-column label="项目" min-width="80">
          <template #default="scope">
            {{ scope.row.orderType === 'by' ? '保养' : '维修' }}
          </template>
        </el-table-column>
        <el-table-column label="服务门店" prop="storeName" min-width="150" />
        <el-table-column label="里程(KM)" prop="storeMileage" min-width="100" />
        <el-table-column label="状态" min-width="100">
          <template #default="scope">
            {{ scope.row.status === -1 ? '已取消' : scope.row.status === 0 ? '待服务' : scope.row.status === 1 ? '已完成' : '' }}
          </template>
        </el-table-column>
        <el-table-column label="创建时间" min-width="160">
          <template #default="scope">
            {{ scope.row.createdTime ? scope.row.createdTime.replaceAll('T', ' ') : '' }}
          </template>
        </el-table-column>
      </el-table>
      <div class="mo-paging">
        <el-pagination
            v-model:current-page="moPaging.curPage"
            v-model:page-size="moPaging.pageSize"
            background
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="moPaging.total"
            @current-change="getMoList"
            @size-change="getMoList"
        />
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="dialogVisible = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="less" scoped>
.vin-form {
  padding: 10px 20px;

  :deep(.el-form-item) {
    margin-bottom: 12px;
  }

  :deep(.el-form-item__label) {
    font-weight: 600;
    color: #303133;
  }

  :deep(.el-form-item__content) {
    color: #606266;
    font-size: 14px;
  }
}

.mo-list-section {
  padding: 0 20px 10px;

  :deep(.el-divider__text) {
    font-weight: 700;
    font-size: 15px;
    color: #409eff;
    background-color: #ecf5ff;
    padding: 4px 16px;
    border-radius: 4px;
  }

  :deep(.el-divider) {
    margin: 16px 0;
  }

  :deep(.el-table) {
    th {
      background-color: #f5f7fa;
      color: #303133;
      font-weight: 600;
      font-size: 13px;
    }

    td {
      font-size: 13px;
    }

    .el-table__row:hover > td {
      background-color: #ecf5ff !important;
    }
  }

  // 状态标签样式
  :deep(.el-table__body) {
    tr {
      td:first-child {
        color: #409eff;
        font-weight: 500;
      }
    }
  }
}

.mo-paging {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

// 服务单号可点击
.mo-link {
  color: #409eff;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
