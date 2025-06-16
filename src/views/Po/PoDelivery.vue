<script>
import {ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {delivery} from "@/api/po";

export default {
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)

    const multipleTableRef = ref(null)
    const tableData = ref([])
    const multipleSelection = ref([])
    const remarks = ref(null)
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const confirmAdd = async () => {
      const poShipmentDto = {
        poShipment: {remarks: remarks.value},
        parts: multipleSelection.value
      }
      await delivery(poShipmentDto)
      emit("refresh")
      handleClose()
    }

    const selectionChange = (val) => {
      multipleSelection.value = val
    }

    // 关闭
    const handleClose = () => {
      showDialog.value = false
      tableData.value = []
      remarks.value = ""
    }

    const initData = (data) => {
      showDialog.value = true
      for (const o of data) {
        o.lastShippedQuantity = o.shippedQuantity
        o.shippedQuantity = o.quantity - (o.lastShippedQuantity || 0)
        if (o.shippedQuantity > 0) {
          tableData.value.push(o)
          multipleSelection.value.push(o)
        }
      }
      multipleTableRef.value.clearSelection(); // 清除原有选中状态，避免数据更新后的残留选中问题
      multipleTableRef.value.toggleAllSelection(); // 触发全选

    }

    return {
      has, p,
      showDialog,
      multipleTableRef,
      tableData,
      multipleSelection,
      remarks,
      selectionChange,
      confirmAdd,
      initData,
      handleClose,
    }
  },
}
</script>
<template>
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" title="发货" width="600px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
        <el-table-column type="selection" width="55" align="center"/>

        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="所属车型" prop="motorName"></el-table-column>
        <el-table-column label="待发数量">
          <template #default="scope">{{ scope.row.quantity - (scope.row.lastShippedQuantity || 0) }}</template>
        </el-table-column>
        <el-table-column label="实际发货">
          <template #default="scope">
            <el-input v-model="scope.row.shippedQuantity" placeholder="请输入数量"/>
          </template>
        </el-table-column>
        <el-table-column label="剩余">
          <template #default="scope">
            {{ (scope.row.quantity - (scope.row.lastShippedQuantity || 0) - (scope.row.shippedQuantity || 0)) || 0 }}
          </template>
        </el-table-column>
      </el-table>
    </div>


    <div class="elForm">
      <el-form status-icon class="form">
        <el-form-item label="备注：">
          <el-input v-model="remarks" placeholder="请输入"/>
        </el-form-item>
      </el-form>
    </div>


    <div class="dialog-footer" style="width: 100%; margin-top: 10px">
      <el-button type="primary" icon="Select" @click="confirmAdd" v-if="has(p.poDelivery)">提交添加</el-button>
    </div>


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