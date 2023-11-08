<script>
import {ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {delivery} from "@/api/po";
import DoLogistics from "@/views/Po/DoLogistics.vue";

export default {
  components: {DoLogistics},
  props: [],
  emits: ['refresh'],
  setup(props, {emit}) {
    const showDialog = ref(false)

    const multipleTableRef = ref(null)
    const tableData = ref([])
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    // 关闭
    const handleClose = () => {
      showDialog.value = false
      tableData.value = []
    }

    const initData = (data) => {
      showDialog.value = true
      for (const o of data) {
        tableData.value.push(o)
      }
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
  <el-dialog v-model="showDialog" title="发货明细" width="600px"
             :before-close="handleClose"
             :fullscreen="false"
             :closeOnClickModal="false">

    <div class="tablebar">
      <el-table ref="multipleTableRef" :data="tableData" border >
        <el-table-column label="配件编号" prop="partNumber"></el-table-column>
        <el-table-column label="配件名称" prop="partName"></el-table-column>
        <el-table-column label="所属车型" prop="motorName"></el-table-column>
        <el-table-column label="实际发货" prop="shippedQuantity"></el-table-column>
      </el-table>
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
