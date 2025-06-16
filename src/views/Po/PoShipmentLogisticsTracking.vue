<script>
import {reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updateWarrantyDate} from "@/api/co";
import {queryCoShipment, queryPoShipment} from "@/api/kd100";

export default {
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)
    const has = (c) => hasPermission(c)
    const p = PermissionConstants
    const multipleTableRef = ref(null)
    const tableData = ref([])
    const handleClose = () => {
      showDialog.value = false
      tableData.value = []
    }
    const initData = (data) => {
      showDialog.value = true
      data = JSON.parse(JSON.stringify(data))
      setTimeout(async () => {
        const r = await queryPoShipment({poShipmentId: data.id});
        tableData.value = []
        for (const d of r.data) {
          tableData.value.push(d)
        }
      }, 0)
    }

    return {
      has, p,
      showDialog,
      multipleTableRef,
      tableData,
      initData,
      handleClose,
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="物流进度" width="900px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="状态" prop="status" width="160">
        <template #default="scope"><span style="font-weight: bold">{{ scope.row.status   }}</span><br> {{ scope.row.ftime }}</template>
      </el-table-column>
      <el-table-column label="内容" prop="context"></el-table-column>
    </el-table>

  </el-dialog>
</template>
<style lang="less" scoped>
.elForm {
  padding: 0px 30px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}

</style>