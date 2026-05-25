<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {updateCo} from "@/api/co.js";
import {updatePoPart} from "@/api/po.js";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const poRef = ref({})
const datePickerRefs = ref({})

const setTableData = (data, po) => {
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
  poRef.value = po
}

const setDatePickerRef = (el, id) => {
  if (el) {
    datePickerRefs.value[id] = el;
  }
}

const toggleEdit = (row) => {
  row.editInfo = !row.editInfo;
  if (row.editInfo) {
    setTimeout(() => {
      const datePicker = datePickerRefs.value[row.id];
      if (datePicker && datePicker.focus) {
        datePicker.focus();
      }
    }, 0);
  }
}

const updatePoPartHandler = async (row) => {
  row.editInfo = false; 
  const {message} = await updatePoPart(row)
  ElMessage.success(message)
}

defineExpose({
  setTableData
});

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="配件Id" prop="partId"></el-table-column>
      <el-table-column label="配件编号" prop="partNumber"></el-table-column>
      <el-table-column label="配件名称" prop="partName"></el-table-column>
      <el-table-column label="所属车型" prop="motorName"></el-table-column>
      <el-table-column label="单价" prop="unitPrice"></el-table-column>
      <el-table-column label="订购数量" prop="quantity"></el-table-column>
      <el-table-column label="订购金额" prop="amount"></el-table-column>
      <el-table-column label="预计交付日期" prop="deliveryDate" v-if=" [2,3].includes(poRef.status)">
        <template #default="scope">
          <div style="display: flex;align-items: center">
            <el-date-picker
                :ref="(el) => setDatePickerRef(el, scope.row.id)" v-model="scope.row.deliveryDate" value-format="YYYY-MM-DD"
                type="date" style="width: 100%" :disabled="!scope.row.editInfo" @change="updatePoPartHandler(scope.row)"/>
            <EditPen style="width: 2em; height: 2em; margin: 8px" @click="toggleEdit(scope.row);"/>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="发货进度">
        <template #default="scope">
          <span style="color: red" v-if=" [2,3].includes(poRef.status)">{{
              scope.row.shippedQuantity || 0
            }}/{{ scope.row.quantity }}</span>
          <span style="" v-else>{{ scope.row.shippedQuantity || 0 }}/{{ scope.row.quantity }}</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remarks"></el-table-column>
    </el-table>
  </div>


</template>