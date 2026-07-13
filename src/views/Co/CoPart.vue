<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";
import {pageQueryPartSupplier} from "@/api/part";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const edit = ref(false)
const partSuppliers = ref([])
const requiresFactoryReturns = ref([
  {id: true, name: "需要"},
  {id: false, name: "不需要"}
])
const setTableData = async (data2, editAction) => {
  edit.value = editAction
  tableData.value = []
  for (const d of data2) {
    tableData.value.push(d)
  }
  partSuppliers.value = []
  const {data} = await pageQueryPartSupplier({status: true, pageSize: 10000})
  partSuppliers.value = data.list
}

defineExpose({
  setTableData
});

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="配件Id" prop="partId" width="100px"></el-table-column>
      <el-table-column label="配件编号" prop="partNumber"></el-table-column>
      <el-table-column label="配件名称" prop="partName"></el-table-column>
      <el-table-column label="维修类型" prop="partName">
        <template #default="scope">
          {{ scope.row.workType === 0 ? '维修' : '更换' }}
        </template>
      </el-table-column>
      <el-table-column label="单价" prop="unitPrice" width="100px"></el-table-column>
      <el-table-column label="数量" prop="quantity" width="140px">
        <template #default="scope">
          {{ scope.row.quantity }}
          <span v-if="scope.row.canClaimQuantity > -1">
          &nbsp;&nbsp;&nbsp;&nbsp;可索赔量:{{ scope.row.canClaimQuantity || 0 }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="配件费" prop="amount" width="100px"></el-table-column>
      <el-table-column label="工时费" prop="labourAmount" width="150px">
        <template #default="scope" v-if="edit">
          <el-input v-model="scope.row.labourAmount" placeholder="" type="number"/>
        </template>
        <template #default="scope" v-else>
          {{ scope.row.labourAmount }}
        </template>
      </el-table-column>
      <el-table-column label="原配件需返厂" width="120px">
        <template #default="scope" v-if="edit">
          <el-select v-model="scope.row.requiresFactoryReturn " placeholder="选择">
            <el-option v-for="item in requiresFactoryReturns" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </template>
        <template #default="scope" v-else>
          {{ scope.row.requiresFactoryReturn ? "需要" : "不需要" }}
        </template>
      </el-table-column>
      <el-table-column label="退回供应商" v-if="false">
        <template #default="scope">
          <el-select v-model="scope.row.partSupplierId " placeholder="选择" :disabled="!edit" clearable filterable style="width: 100%">
            <el-option v-for="item in partSuppliers" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="故障描述" prop="faultDesc"/>
      <el-table-column label="备注" prop="remarks">
        <template #default="scope" v-if="edit">
          <el-input v-model="scope.row.remarks" placeholder=""/>
        </template>
        <template #default="scope" v-else>
          {{ scope.row.remarks }}
        </template>
      </el-table-column>
    </el-table>
  </div>


</template>