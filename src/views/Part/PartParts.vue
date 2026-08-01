<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {pageQueryPart, updateParts} from "@/api/part";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const ruleForm = ref({list: []})
    const rules = reactive({
      num: [
        {required: true, message: '请输入序号', trigger: 'blur'},
        {
          required: false,
          pattern: /(^\d+$)/,
          message: '数量格式有误',
          trigger: 'blur'
        }
      ],
    })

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
        ruleForm.value.list = data.partList || []
        searchForm.searchKey = null
        search()
      })
    }

    const getList = async () => {
      const partIds = []
      // partIds.push(part.value.id)//排除自己 , 业务不需要
      ruleForm.value.list.filter(p => !p.deleted).forEach(p => partIds.push(p.childPartId))
      const params = {
        ...searchForm,
        categoryId: part.value.categoryId,
        excludeIds: partIds.join(","),
        excludeTypes: ["Sa", "PartLabour", "PartCategory", "McSeriesModel", "PartPartsDto", "PartRelationDto", "PartLog", "mcSeriesModelTypeIds"].join(',')
      }
      // 接口请求
      const {curPage, pageSize} = paging
      const {data} = await pageQueryPart({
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
          console.log(ruleForm.value.list)
          const {message} = await updateParts(ruleForm.value.list)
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

    const addDiagram = () => {
      for (const sPart of multipleSelection.value) {
        const old = ruleForm.value.list.find(p => p.childPartId === sPart.id)
        if (old) {
          old.deleted = false
        } else {
          ruleForm.value.list.push({
            partId: part.value.id,
            childPartId: sPart.id,
            num: 1,
            deleted: false,
            childPart: sPart
          })
        }
      }
    }

    const delDiagram = (item) => {
      item.deleted = true;
    }

    return {
      has, p,
      addDiagram,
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
  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)"
             title="总成配置"
             :before-close="handleClose"
             :fullscreen="false"
             width="1400px"
             :closeOnClickModal="false">
    <div class="elForm">
      <div class="diagram">
        <div class="searchbar">
          <el-form ref="searchRef" :inline="true" :model="searchForm">
            <el-form-item label="名称" prop="">
              <el-input v-model="searchForm.searchKey" placeholder="名称" style="width: 200px;"/>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="search" @click="search" >筛选</el-button>
            </el-form-item>
          </el-form>
        </div>
        <div class="tablebar">
          <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
            <el-table-column type="selection" width="55" align="center"/>
            <el-table-column label="图解" prop="diagramNum" width="80px" align="center"/>
            <el-table-column label="名称" prop="partName" width="200px"/>
            <el-table-column label="编号" prop="partNumber" width="150px"/>
          </el-table>
        </div>
        <div class="paging">
          <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                         :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                         :total="paging.total"
                         @current-change="getList" @size-change="getList"/>
        </div>
      </div>
      <div>
        <el-button icon="" @click="addDiagram()" title="" style="margin-left: 10px">添加-&gt;</el-button>
      </div>
      <el-form class="el-form2" ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <div v-for="item in  ruleForm.list">
          <block v-if="!item.deleted">
            <el-form-item label="">
              {{ item.childPart.diagramNum }}&nbsp;{{ item.childPart.partName }}&nbsp;&nbsp;{{ item.childPart.partNumber }}
              <el-input-number v-model="item.num" min="1" max="100" size="3"></el-input-number>
              <el-button icon="Delete" @click="delDiagram(item)" title="删除" v-if="!item.deleted"></el-button>
            </el-form-item>
          </block>
        </div>
      </el-form>
    </div>
    <template #footer>
            <span class="dialog-footer" v-if="has(p.updatePart)">
                <el-button icon="RefreshRight" @click="handleClose()">关闭</el-button>
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.el-button-group {
  margin: 0px 30px 5px 30px;
}

.elForm {
  padding: 0px 30px;
  display: flex;
  align-items: center;

}

.el-form2 {
  width: 650px;
  height: 570px;
  overflow: auto;
  border: rgba(101, 88, 88) solid 1px;
  border-radius: 5px;
  margin-left: 10px;
  padding: 5px;
}

.el-input {
  width: 100px;
}

.diagram {
  width: 550px;
  height: 570px;
  overflow: auto;
  position: relative;
  border: rgba(101, 88, 88) solid 1px;
  border-radius: 5px;
  padding: 5px 10px;
}


.markImage {
  width: 50px;
  height: 50px;
  border-radius: 50px;
  border: rgba(234, 54, 54, 0) solid 5px;
  background-color: rgba(234, 54, 54, 0.5);
  position: absolute;
  left: 0;
  top: 0;
  font-size: 1.3em;
  font-weight: 800;
  color: rgb(33, 140, 5);
}

.markImage > span {
  display: inline-block;
  position: relative;
  width: 100px;
  left: -100px;
  text-align: right;
}

.select {
  border: #ff0000 solid 5px;
}

.deleted {
  border: #0051ff solid 5px;
}

</style>
