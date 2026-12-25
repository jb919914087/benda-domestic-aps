<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartLabours} from "@/api/part";
import {pageQueryLabourDetail} from "@/api/labour";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const ruleForm = ref({list: []})
    const rules = reactive({})

    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    const searchRef = ref(null)
    const searchForm = reactive({searchKey: null})
    const multipleTableRef = ref(null)
    const tableData = ref([])
    const multipleSelection = ref([])
    const paging = reactive({
      curPage: 1,
      pageSize: 10,
      total: 0
    })

    const part = ref()
    const initData = (data) => {
      console.log('data', data)
      nextTick(() => {
        resetForm(ruleFormRef.value)
        part.value = data
        ruleForm.value = {list: data.logList}
        // searchForm.searchKey = part.value.partName
        search()
      })
    }

    const getList = async () => {
      const mcSeriesModelId = part.value?.mcSeriesModel?.id
      if (mcSeriesModelId === undefined || mcSeriesModelId === null) {
        tableData.value = []
        paging.total = 0
        return
      }
      const params = {...searchForm, mcSeriesModelId}
      // 接口请求
      const {curPage, pageSize} = paging
      const {data} = await pageQueryLabourDetail({
        ...params,
        curPage,
        pageSize
      })
      tableData.value = data.list || []
      paging.total = +data.total || 0

    }
    const search = () => {
      paging.curPage = 1
      getList()
    }
    const reset = () => {
      searchRef.value.resetFields()
      search()
    }

    const selectionChange = (val) => {
      multipleSelection.value = val
    }

    const submitForm = async (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          for (const o of ruleForm.value.list) {
            o.part = null;
            o.labour = null;
          }
          const {message} = await updatePartLabours(JSON.stringify(ruleForm.value.list))
          ElMessage.success(message)
          handleClose()
          emit('refresh')
        }
      })

    }

    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
    }

    // 关闭
    const handleClose = () => {
      ruleForm.value = {list: []}
      part.value = {}
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const addLabours = () => {
      for (const l of multipleSelection.value) {
        let old = null
        for (const pl of ruleForm.value.list) {
          if (pl.labourDetailId === l.id) {
            old = pl
            break
          }
        }
        console.log('old', old, 'l', l)
        if (old) {
          old.labourDetail = l
          old.partId = part.value.id
          old.partName = part.value.partName
          old.labourId = l.labourId
          old.labourName = l.labourName
          old.labourDetailId = l.id
          old.labourDetailPosition = l.position
          old.deleted = false
        }
        if (!old) {
          ruleForm.value.list.push({
            part: part.value,
            labour: {
              id: l.labourId,
              name: l.labourName,
            },
            labourDetail: l,
            partId: part.value.id,
            partName: part.value.partName,
            labourId: l.labourId,
            labourName: l.labourName,
            labourDetailId: l.id,
            labourDetailPosition: l.position,
            deleted: false,
          })
        }
      }
    }

    const delDiagram = (item) => {
      item.deleted = true;
    }

    return {
      has, p,
      addLabours,
      delDiagram,
      initData,
      handleClose,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      searchForm,
      search,
      tableData,
      multipleTableRef,
      paging,
      getList,
      selectionChange
    }
  },
}
</script>
<template>
  <el-dialog :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)"
             title="日志"
             :before-close="handleClose"
             :fullscreen="false"
             width="1200px"
             :closeOnClickModal="false">


    <el-table ref="multipleTableRef" :data="ruleForm.list" border>
      <el-table-column label="时间" prop="createdTime" width="180">
        <template #default="scope">       
            {{ scope.row.createdTime.replace('T', ' ') }}         
        </template>
      </el-table-column>
      <el-table-column label="人员" prop="remarks" width="100"></el-table-column>
      <el-table-column label="动作" prop="actionEvent" width="180"></el-table-column>
      <el-table-column label="内容" prop="actionContent">
        <template #default="scope">
          <el-tooltip :content="scope.row.actionContent" placement="top">
            <div class="content-cell">
              {{ scope.row.actionContent }}
            </div>
          </el-tooltip>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
            <span class="dialog-footer" v-if="has(p.updatePart)">
                <el-button icon="RefreshRight" @click="handleClose()">关闭</el-button> 
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.content-cell {
  max-width: 500px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>