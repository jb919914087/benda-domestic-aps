<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {ref} from 'vue';
import {useRouter} from "vue-router";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const multipleTableRef = ref(null)
const tableData = ref([])
const edit = ref(false)
const needClaims = ref([
  {id: true, name: "支持"},
  {id: false, name: "不支持"}
])
const setTableData = (data, editAction) => {
  edit.value = editAction
  tableData.value = []
  if(data)  for (const d of data) {
    tableData.value.push(d)
  }
}

defineExpose({
  setTableData
});

</script>
<template>

  <div class="tablebar">
    <el-table ref="multipleTableRef" :data="tableData" key="id" border>
      <el-table-column label="工时名称" prop="labourName"></el-table-column>
      <el-table-column label="工时单价" prop="unitPrice"></el-table-column>
      <el-table-column label="标准工时" prop="labourHours"></el-table-column>
      <el-table-column label="工时费" prop="labourCost"></el-table-column>
      <el-table-column label="类型">
        <template #default="scope">
          <span>{{ scope.row.labourType === 1 ? "更换" : (scope.row.labourType === 2 ? "维修" : (scope.row.labourType === 3 ? "其他" : "")) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="工时承担方">
        <template #default="scope">
          {{ scope.row.undertaker === 1 ? "平台" : (scope.row.undertaker === 2 ? "门店" : "")}}
        </template>
      </el-table-column>
      <el-table-column label="支持索赔">
        <template #default="scope" v-if="edit">
          <el-select v-model="scope.row.needClaim " placeholder="选择">
            <el-option v-for="item in needClaims" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </template>
        <template #default="scope" v-else>
          {{ scope.row.needClaim ? "支持" : "不支持" }}
        </template>
      </el-table-column>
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