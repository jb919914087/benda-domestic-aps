<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartLabours} from "@/api/part";
import {pageQueryLabourDetail} from "@/api/labour";
import ApsDrawer from "@/components/Aps/ApsDrawer.vue";

export default {
  components: {ApsDrawer},
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh', 'closed'],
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

    // 事项168 C1：窄抽屉 + 时间线。state: loading（骨架）/ ready / error（失败重试）
    const state = ref('loading')
    const errorText = ref('')
    const subtitle = ref('')
    let retryFn = null

    const part = ref()
    // 由父组件在请求配件日志前调用：先显示抽屉骨架
    const setLoading = (name) => {
      state.value = 'loading'
      errorText.value = ''
      retryFn = null
      subtitle.value = name || ''
      ruleForm.value = {list: []}
    }
    const setError = (message, retry) => {
      state.value = 'error'
      errorText.value = message || '加载失败'
      retryFn = retry || null
    }
    const retry = () => {
      if (retryFn) retryFn()
    }
    const initData = (data) => {
      nextTick(() => {
        resetForm(ruleFormRef.value)
        part.value = data
        ruleForm.value = {list: data.logList}
        subtitle.value = data.partName || ''
        state.value = 'ready'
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
      }, {apsNoShield: true})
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
      emit('update:showDialog', false)
    }
    // 关闭动画结束后再清空，避免内容在滑出时突然消失
    const onClosed = () => {
      if (props.showDialog) return
      ruleForm.value = {list: []}
      part.value = {}
      resetForm(ruleFormRef.value)
      state.value = 'loading'
      emit('closed')
    }
    const onDrawerModel = (v) => {
      emit('update:showDialog', v)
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

    const fmtTime = (t) => (t || '').replace('T', ' ')

    return {
      has, p,
      addLabours,
      delDiagram,
      initData,
      setLoading,
      setError,
      retry,
      handleClose,
      onClosed,
      onDrawerModel,
      state, errorText, subtitle, fmtTime,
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
  <ApsDrawer :model-value="showDialog"
             title="变动日志"
             :subtitle="subtitle"
             size="min(440px, 100vw)"
             :loading="state === 'loading'"
             @update:modelValue="onDrawerModel"
             @closed="onClosed">
    <div class="log-error" v-if="state === 'error'" role="alert">
      <div class="log-error-text">{{ errorText }}</div>
      <el-button size="small" type="primary" @click="retry">重试</el-button>
    </div>
    <div class="log-empty" v-else-if="state === 'ready' && !(ruleForm.list && ruleForm.list.length)">暂无变动记录</div>
    <ol class="log-timeline" v-else-if="state === 'ready'">
      <li class="log-item" v-for="(row, i) in ruleForm.list" :key="row.id || i">
        <span class="log-dot" aria-hidden="true"></span>
        <div class="log-head">
          <el-tag size="small" effect="plain" v-if="row.actionEvent">{{ row.actionEvent }}</el-tag>
          <span class="log-time">{{ fmtTime(row.createdTime) }}</span>
        </div>
        <div class="log-person" v-if="row.remarks">{{ row.remarks }}</div>
        <div class="content-cell" v-if="row.actionContent">{{ row.actionContent }}</div>
      </li>
    </ol>
    <template #skeleton>
      <div class="log-skel" v-for="n in 4" :key="n">
        <span class="aps-skeleton-bar" style="width: 36%"></span>
        <span class="aps-skeleton-bar" style="width: 90%"></span>
        <span class="aps-skeleton-bar" style="width: 64%"></span>
      </div>
    </template>
    <template #footer>
      <el-button @click="handleClose()">关闭</el-button>
    </template>
  </ApsDrawer>
</template>
<style lang="less" scoped>
.log-timeline {
  position: relative;
  margin: 0;
  padding: 0 0 0 18px;
  list-style: none;

  &::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 6px;
    bottom: 6px;
    width: 2px;
    background: var(--aps-border);
  }
}

.log-item {
  position: relative;
  padding: 0 0 18px;
}

.log-dot {
  position: absolute;
  left: -18px;
  top: 6px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--aps-surface);
  border: 2px solid var(--aps-primary);
}

.log-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.log-time {
  font-size: 12px;
  color: var(--aps-text-3);
  font-variant-numeric: tabular-nums;
}

.log-person {
  margin-top: 4px;
  color: var(--aps-text);
}

.content-cell {
  margin-top: 4px;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.6;
  color: var(--aps-text-2);
}

.log-empty {
  padding: 24px 0;
  color: var(--aps-text-3);
}

.log-error {
  padding: 16px;
  border: 1px solid var(--aps-danger);
  border-radius: 8px;
  background: var(--aps-danger-bg);
  color: var(--aps-danger);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.log-skel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 0 14px 18px;
}
</style>
