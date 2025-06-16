<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {nextTick, reactive, ref, watchEffect} from 'vue';
import {useRouter} from "vue-router";
import {printPartLabel, queryPartLabel} from "@/api/label";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants

const title = ref("打印配件标签")
const info = ref("")
const showDialog = ref(false)
const searchRef = ref({})
const searchForm = reactive({})
const multipleTableRef = ref({})
const tableData = ref([])
const multipleSelection = ref([])

let poIdList = ref([])
let partIdList = ref([])
let partLabelList = ref([])

const initData = async (param) => {
  showDialog.value = true
  info.value = ""
  if (param) {
    poIdList.value = param.poIdList || []
    partIdList.value = param.partIdList || []
    partLabelList.value = param.partLabelList || []
  }
  if (partLabelList.value.length > 0) {
    tableData.value = partLabelList.value

    await nextTick(() => {
      for (const row of tableData.value) {
        multipleSelection.value.push(row)
        multipleTableRef.value.toggleRowSelection(row, true);
      }
    })

  } else {
    reset()
  }

}

// 暴露出去
defineExpose({
  initData
})

const confirmPrint = async () => {
  if (!multipleSelection.value || multipleSelection.value.length === 0) {
    ElMessageBox.alert('请选择需要打印的配件？', '提示', {confirmButtonText: '确定', type: 'warning',})
  } else {

    print()

    return //直接返回
    if (await ElMessageBox.confirm('确定要打印吗？', '提示', {confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning',})) {
      print()
    }
  }
}

const print = async () => {

  {
    printPartLabel(JSON.parse(JSON.stringify(multipleSelection.value)))
    handleClose()
    return // 直接返回关闭
  }


  let printCount = 0
  let sumCount = 0
  for (const label of multipleSelection.value) {
    sumCount += label.printQuantity * 1
  }

  let name = "进度：";
  info.value = name + (printCount + "/" + sumCount)

  const {data} = await printPartLabel(multipleSelection.value)

  if (data.success) {
    info.value = name + (data.successCount + "/" + sumCount)
    ElMessageBox.alert("打印结束，标签个数：" + data.successCount + "个", '提示', {confirmButtonText: '确定', type: 'info',})
  } else {
    ElMessageBox.alert("请检擦打印结果，参考服务端返回的信息：" + data.message, '提示', {confirmButtonText: '确定', type: 'error',})
  }

  // for (const label of multipleSelection.value) {
  //   let i = 0;
  //   for (; i < label.printQuantity; i++) {
  //     const {data} = await printPartLabel(label)
  //     if (!data.success) {
  //       const ret = await ElMessageBox.confirm(data.message + '，没有打印成功，是否继续？', '提示', {confirmButtonText: '确定', cancelButtonText: '取消', type: 'error',})
  //       if (!ret) break
  //     }
  //     await nextTick(() => {
  //       info.value = name + ((++printCount) + "/" + sumCount)
  //     })
  //   }
  //
  // }

}

const handleClose = () => {
  showDialog.value = false
  tableData.value = []
}

const selectionChange = (val) => {
  multipleSelection.value = val
}
const handleRowClick = (row) => {
  // 从已选中数据中 判断当前点击的是否被选中
  const selected = multipleSelection.value.some(item => item.id === row.id)
  console.log('selected', selected)
  if (!selected) { // 不包含
    multipleSelection.value.push(row)
    multipleTableRef.value.toggleRowSelection(row, true);
  } else {
    multipleSelection.value = multipleSelection.value.filter((item) => item.id !== row.id)
    multipleTableRef.value.toggleRowSelection(row, false);
  }
}

const getList = async () => {
  const params = {...searchForm, poIdList: poIdList.value, partIdList: partIdList.value, order: "created_time desc"}
  const {data} = await queryPartLabel({...params})
  tableData.value = data || []

  // 选中不生效
  await nextTick(() => {
    for (const row of tableData.value) {
      multipleSelection.value.push(row)
      multipleTableRef.value.toggleRowSelection(row, true);
    }
  })

}

const search = () => {
  info.value = ""
  getList()
}
const reset = () => {
  if (searchRef.value.resetFields) searchRef.value.resetFields()
  search()
}

</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" :title="title+' '+info" width="1000px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="searchbar" v-if="partLabelList.length === 0">
      <el-form ref="searchRef" :inline="true" :model="searchForm">
        <el-form-item label="配件" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" style="width: 270px;"/>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" icon="search" @click="search" v-if="has(p.printPoPart) || has(p.printPart)">查询</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="tablebar" v-if="has(p.printPoPart) || has(p.printPart)">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="所属车型" prop="mcSeriesModels"></el-table-column>
        <el-table-column label="零售价" prop="retailPriceCny"></el-table-column>
        <el-table-column label="待发货数量" prop="shipQuantity" width="100px" v-if="partLabelList.length === 0"></el-table-column>
        <el-table-column label="打印数量" prop="printQuantity" width="100px">
          <template #default="scope">
            <el-input v-model="scope.row.printQuantity" placeholder="数字" type="number"/>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="paging" v-if="has(p.printPoPart) || has(p.printPart)">
      <el-button type="primary" icon="Printer" @click="confirmPrint">打印&nbsp;&nbsp;{{ info }}</el-button>
    </div>

  </el-dialog>
</template>