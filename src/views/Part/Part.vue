<script>
import {computed, nextTick, onBeforeUnmount, reactive, ref, triggerRef} from 'vue'
import {listPartTypes} from "@/api/dict";
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {pageQueryPartCategory, updatePart} from "@/api/part";
import {getImageList, previewFile2, removeFile2, setImageList, uploadFile2} from "@/api/file";
import {Select} from "@element-plus/icons-vue";
import ApsDrawer from "@/components/Aps/ApsDrawer.vue";
import {isLocked, lockedBy, OP_LABEL, release, tryLock} from "@/components/Aps/useOpLock";

export default {
  components: {Select, ApsDrawer},
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh', 'closed'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const drawerRef = ref(null)
    const ruleForm = ref({
      minPurchaseQuantity: 1,
      maxPurchaseQuantity: 2000,
      creditLimit: true,
      status: true,
      mcSeriesModelTypeIds: []
    })
    const rules = reactive({
      categoryId: [
        {required: true, message: '请选择分类', trigger: 'change'}
      ],
      partName: [
        {required: true, message: '请填写配件名称', trigger: 'change'}
      ],
      partNumber: [
        {required: true, message: '配件编号', trigger: 'change'}
      ],
      partTypeId: [
        {required: true, message: '请选择配件类型', trigger: 'change'}
      ],
      mainImageList: [
        {required: false, message: '请选择主图', trigger: 'change'}
      ],
      detailImageList: [
        {required: false, message: '请选择详情图片', trigger: 'change'}
      ],
      purchasePriceCny: [
        {required: true, message: '请填写采购单价', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      discountUnitPrice: [
        {required: true, message: '请填写折扣单价', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      minPurchaseQuantity: [
        {required: true, message: '请填写最小采购量', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      maxPurchaseQuantity: [
        {required: true, message: '请填写最大采购量', trigger: 'change'},
        {pattern: /^\d+\.?\d*$/, message: '请输入正确数字', trigger: 'blur'}
      ],
      creditLimit: [
        {required: true, message: '请选择是否支持授信额度', trigger: 'change'}
      ],
      status: [
        {required: true, message: '请选择状态', trigger: 'change'}
      ],
    })
    const has = (c) => hasPermission(c)
    const p = PermissionConstants

    // ---- 抽屉上下文（事项168 C1）：每次 initData / 关闭都会换代，旧请求的回调只能做"后台完成"类提示
    const ctx = {seq: 0}
    const mode = ref('create') // create | edit，同步设置，避免标题在回填前闪成上一次的内容
    const ready = ref(false) // 数据回填并确认级联选项可用之后才显示表单，之前显示骨架
    const ownSaving = ref(false) // 本代抽屉发起的保存进行中
    const saveError = ref('')
    const snapshot = ref('')
    // 同一配件的操作锁（新建用固定 key，防止“关闭再新建”重复创建）
    const lockKey = computed(() => (ruleForm.value && ruleForm.value.id > 0 ? ruleForm.value.id : 'part:create'))
    const busyOther = computed(() => !ownSaving.value && isLocked(lockKey.value))
    const busyNote = computed(() => (busyOther.value ? '该配件的' + (OP_LABEL[lockedBy(lockKey.value)] || '上一次操作') + '仍在进行，完成前不能保存' : ''))
    const saving = computed(() => ownSaving.value)
    const narrow = ref(false)
    let mql = null
    const onMql = (e) => {
      narrow.value = e.matches
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      mql = window.matchMedia('(max-width: 640px)')
      narrow.value = mql.matches
      mql.addEventListener('change', onMql)
    }
    onBeforeUnmount(() => {
      if (mql) mql.removeEventListener('change', onMql)
    })

    const partCategorys = ref([])
    const partCategoryMap = {}
    // 分类数据：与原先一致在组件创建 100ms 后请求一次；改为可等待、可重试，失败时明示（事项168 整改 F3）
    const catState = ref('loading') // loading | ok | error
    let catPromise = null
    let catLoadSeq = 0
    const loadCategories = () => {
      const ls = ++catLoadSeq
      catState.value = 'loading'
      catPromise = pageQueryPartCategory({curPage: 0, pageSize: 100000}, {apsNoShield: true}).then((res) => {
        if (ls !== catLoadSeq) return catPromise // 被更新的一次加载取代，以最新一次为准
        partCategorys.value = res.data.list
        // QA0930 P2-1：重载时先清空旧映射，已下线的分类不残留
        for (const k of Object.keys(partCategoryMap)) delete partCategoryMap[k]
        for (const o of partCategorys.value) {
          partCategoryMap[o.id] = o
        }
        catState.value = 'ok'
        return true
      }).catch(() => {
        if (ls !== catLoadSeq) return catPromise
        catState.value = 'error'
        return false
      })
      return catPromise
    }
    const catStarted = new Promise((resolve) => setTimeout(() => resolve(loadCategories()), 100))
    const waitCategories = () => (catPromise || catStarted)

    const mcSeriesModelTypes = ref([])
    const changeCategoryId = (categoryId) => {
      if (!partCategoryMap[categoryId]) {
        // QA0930 P1-3：清空分类（或分类不可用）时，车款选项与已选车款一并清空，不残留上一分类的车款
        mcSeriesModelTypes.value = []
        ruleForm.value.mcSeriesModelTypeIds = []
        triggerRef(mcSeriesModelTypes)
        return
      }
      mcSeriesModelTypes.value = partCategoryMap[categoryId].mcSeriesModel.subList
      // 切换分类时默认选中该分类对应车型下所有车款
      ruleForm.value.mcSeriesModelTypeIds = mcSeriesModelTypes.value.map(t => t.id)
      triggerRef(mcSeriesModelTypes)
    }
    // 编辑：等分类数据到位后填充车款可选项（不改变已选车款）。只作用于发起它的那一代抽屉（s === ctx.seq）。
    // 返回 'ok' | 'stale' | 'error' | 'missing'
    const changeCategoryId2 = async (categoryId, s) => {
      const okLoad = await waitCategories()
      if (s !== ctx.seq) return 'stale'
      if (!okLoad) return 'error'
      if (!partCategoryMap[categoryId]) return 'missing'
      mcSeriesModelTypes.value = partCategoryMap[categoryId].mcSeriesModel.subList
      triggerRef(mcSeriesModelTypes)
      return 'ok'
    }
    // 编辑记录的级联状态：none（无分类）| loading | ok | error | missing
    const cascadeState = ref('none')
    const retrying = ref(false)
    const applyCascade = async (s) => {
      const id = ruleForm.value && ruleForm.value.categoryId
      if (!id) {
        cascadeState.value = 'none'
        return
      }
      cascadeState.value = 'loading'
      const r = await changeCategoryId2(id, s)
      if (r === 'stale') return
      cascadeState.value = r
    }
    // QA0930 P0-2/P0-3：分类数据加载失败、分类缺失、重试在途时禁止保存（避免提交空的或上一条记录的所属车款），并提示可重试。
    // 字段规则与业务校验不变；只是在这些状态下不发出保存请求。
    const saveBlock = computed(() => {
      if (retrying.value) return '正在重新加载分类与车款数据，完成后才能保存'
      if (catState.value === 'error' || cascadeState.value === 'error') return '分类与车款数据加载失败：为避免提交错误的所属车款，暂不能保存，请点“重试”'
      if (cascadeState.value === 'missing') return '未找到该配件所属分类的车款数据：为避免提交错误的所属车款，暂不能保存，可点“重试”重新加载'
      return ''
    })
    const retryCascade = async () => {
      if (retrying.value) return
      const s = ctx.seq
      retrying.value = true
      try {
        await loadCategories()
        if (s !== ctx.seq) return
        await applyCascade(s)
      } finally {
        retrying.value = false
      }
    }


    const partTypes = ref([])
    setTimeout(async () => {
      partTypes.value = (await listPartTypes(undefined, {apsNoShield: true})).data
    }, 100)

    const mainImageList = ref([])
    const mainImageRef = ref({});
    const mainImageUpload = async (params) => {
      await uploadFile2(params, "PartMainImage", mainImageList)
    }
    const mainImageRemove = async (file) => {
      removeFile2(file, mainImageList)
    }

    const detailImageList = ref([])
    const detailImageRef = ref({});
    const detailImageUpload = async (params) => {
      await uploadFile2(params, "PartDetailImage", detailImageList)
    }
    const detailImageRemove = (file) => {
      removeFile2(file, detailImageList)
    }

    // 未保存修改检测：表单字段 + 两组图片 url（图片字段在提交时才回写，这里排除避免误判）
    const snap = () => JSON.stringify([
      {...ruleForm.value, mainImageList: undefined, detailImageList: undefined},
      mainImageList.value.map(f => f.url),
      detailImageList.value.map(f => f.url)
    ])
    const dirty = computed(() => ready.value && snapshot.value !== '' && snap() !== snapshot.value)

    const initData = (data) => {
      const s = ++ctx.seq
      ready.value = false
      ownSaving.value = false
      saveError.value = ''
      cascadeState.value = 'none'
      snapshot.value = ''
      mode.value = data && data.id > 0 ? 'edit' : 'create'
      nextTick(async () => {
        if (s !== ctx.seq) return
        resetForm(ruleFormRef.value)
        ruleForm.value = data
        // QA0930 P0-2：任何记录打开时都先清空车款可选项，只用本记录分类加载到的结果，不沿用上一条记录
        mcSeriesModelTypes.value = []
        setImageList(mainImageList, data.mainImageList)
        setImageList(detailImageList, data.detailImageList)
        if (data.categoryId) await applyCascade(s)
        if (s !== ctx.seq) return
        snapshot.value = snap()
        ready.value = true
      })
    }

    const errText = (e) => {
      const m = e && (e.apsMessage || e.message || (typeof e === 'string' ? e : ''))
      return m || '保存失败，请重试'
    }

    const scrollToFirstError = () => {
      nextTick(() => {
        const body = drawerRef.value && drawerRef.value.bodyRef
        const el = body && body.querySelector('.el-form-item.is-error')
        if (!el) return
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        el.scrollIntoView({block: 'center', behavior: reduce ? 'auto' : 'smooth'})
        const input = el.querySelector('input,textarea')
        if (input) input.focus({preventScroll: true})
      })
    }

    // 请求发出后不可撤回：允许关闭，请求在后台完成；旧代回调不碰当前抽屉/表单/按钮/焦点。
    // 同一配件（id）的保存/删除/状态切换共享操作锁（useOpLock）：校验前即加锁，所有分支在 finally 释放。
    const submitForm = async (formEl) => {
      if (!formEl || ownSaving.value || !ready.value) return
      if (saveBlock.value) {
        saveError.value = saveBlock.value
        return
      }
      const s = ctx.seq
      const key = lockKey.value
      if (!tryLock(key, 'save')) {
        saveError.value = '该配件的' + (OP_LABEL[lockedBy(key)] || '上一次操作') + '仍在进行，请稍候再保存'
        return
      }
      ownSaving.value = true
      saveError.value = ''
      let ok
      try {
        ruleForm.value.mainImageList = getImageList(mainImageList)
        ruleForm.value.detailImageList = getImageList(detailImageList)

        let valid = false
        try {
          valid = await formEl.validate()
        } catch (e) {
          valid = false
        }
        if (s !== ctx.seq) return
        if (!valid) {
          scrollToFirstError()
          return
        }
        const payload = {...ruleForm.value}
        const label = payload.partName || ''
        try {
          // 失败信息由本组件就地展示（当前抽屉：行内；已关闭：一条提示），不再叠加全局 toast
          const {message} = await updatePart(payload, {silentErrorToast: true, apsNoShield: true})
          ok = true
          if (s === ctx.seq) {
            ElMessage.success({message, duration: 2000})
            closeDrawer()
          } else {
            ElMessage.success({message: '已保存：' + label + '（关闭前已提交，后台完成）', duration: 2000})
          }
          emit('refresh', payload.id, payload)
        } catch (e) {
          ok = false
          if (s === ctx.seq) {
            saveError.value = errText(e)
            if (drawerRef.value) drawerRef.value.shake()
          } else {
            ElMessage({message: '保存失败：' + label + '（关闭前已提交，修改未保存）' + (errText(e) ? '：' + errText(e) : ''), type: 'warning', duration: 6000})
          }
        }
      } finally {
        release(key, ok)
        if (s === ctx.seq) ownSaving.value = false
      }
    }
    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
    }
    const closeDrawer = () => {
      ctx.seq++
      ownSaving.value = false
      saveError.value = ''
      emit('update:showDialog', false)
    }
    // 抽屉的关闭请求（遮罩 / Esc / ✕ / 取消 / 放弃）最终都经过这里
    const onDrawerModel = (v) => {
      if (v) emit('update:showDialog', true)
      else closeDrawer()
    }
    const onCancel = () => {
      if (drawerRef.value) drawerRef.value.requestClose()
      else closeDrawer()
    }
    // 关闭动画结束后才清理状态；若期间又被打开（showDialog 为 true）则不动
    const onClosed = () => {
      if (props.showDialog) return
      resetForm(ruleFormRef.value)
      ready.value = false
      snapshot.value = ''
      mcSeriesModelTypes.value = []
      cascadeState.value = 'none'
      emit('closed')
    }

    const goSection = (key) => {
      const body = drawerRef.value && drawerRef.value.bodyRef
      const el = body && body.querySelector('[data-sec="' + key + '"]')
      if (!el) return
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({block: 'start', behavior: reduce ? 'auto' : 'smooth'})
    }
    const sections = [
      {key: 'base', label: '基本信息'},
      {key: 'image', label: '图片'},
      {key: 'price', label: '价格与采购'},
      {key: 'after', label: '售后与默认值'}
    ]

    return {
      has, p,
      mainImageList,
      mainImageRef,
      mainImageUpload,
      mainImageRemove,

      detailImageList,
      detailImageRef,
      detailImageUpload,
      detailImageRemove,

      previewFile2,
      mcSeriesModelTypes,
      partCategorys,
      changeCategoryId,
      partTypes,
      initData,
      ruleFormRef,
      drawerRef,
      ruleForm,
      submitForm,
      resetForm,
      rules,
      mode, ready, saving, saveError, dirty, narrow, busyOther, busyNote, saveBlock, retrying, retryCascade, catState,
      onDrawerModel, onCancel, onClosed, goSection, sections
    }
  },
}
</script>
<template>
  <ApsDrawer ref="drawerRef"
             :model-value="showDialog"
             :title="mode === 'edit' ? '编辑配件' : '创建配件'"
             :subtitle="mode === 'edit' && ready ? (ruleForm.partName || '') + (ruleForm.partNumber ? ' · ' + ruleForm.partNumber : '') : ''"
             size="min(720px, 100vw)"
             :loading="!ready"
             :dirty="dirty && !saving"
             @update:modelValue="onDrawerModel"
             @closed="onClosed">
    <template #nav>
      <nav class="part-nav" aria-label="分节">
        <button type="button" v-for="s in sections" :key="s.key" class="part-nav-btn" @click="goSection(s.key)">
          {{ s.label }}
        </button>
      </nav>
    </template>
    <div class="elForm">
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon label-width="120px"
               :label-position="narrow ? 'top' : 'right'">

        <div class="section-title" data-sec="base">基本信息</div>
        <div class="aps-op-note" v-if="busyNote" role="status">{{ busyNote }}</div>
        <div class="aps-cascade-error" v-if="saveBlock" role="alert">
          <span>{{ saveBlock }}</span>
          <button type="button" class="aps-inline-retry" v-if="!retrying" @click="retryCascade">重试</button>
        </div>
        <div class="grid">
          <el-form-item label="分类:" prop="categoryId">
            <el-select v-model="ruleForm.categoryId" placeholder="请选择" clearable filterable
                       @change="changeCategoryId(ruleForm.categoryId)"
                       :disabled="ruleForm.id>0">
              <el-option v-for="item in partCategorys" :key="item.id"
                         :label="item.categoryName+' - ' + ( item.mcSeriesModel?item.mcSeriesModel.seriesModel:item.mcSeriesModelId )"
                         :value="item.id"/>
            </el-select>
          </el-form-item>
          <el-form-item label="所属车款" prop="mcSeriesModelTypeId">
            <el-select v-model="ruleForm.mcSeriesModelTypeIds" placeholder="选择" clearable filterable multiple>
              <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
            </el-select>
          </el-form-item>
          <el-form-item label="配件名称:" prop="partName">
            <el-input v-model="ruleForm.partName" placeholder="请输入" :disabled="ruleForm.id>0"/>
          </el-form-item>
          <el-form-item label="配件编号:" prop="partNumber">
            <el-input v-model="ruleForm.partNumber" placeholder="请输入" :disabled="ruleForm.id>0"/>
          </el-form-item>
          <el-form-item label="配件类型:" prop="partTypeId">
            <el-select v-model="ruleForm.partTypeId" placeholder="请选择" clearable filterable>
              <el-option v-for="item in partTypes" :key="item.id" :label="item.name" :value="item.id"/>
            </el-select>
          </el-form-item>
          <el-form-item label="图解序号:" prop="">
            <el-input v-model="ruleForm.diagramNum" placeholder="请输入"/>
          </el-form-item>
        </div>

        <div class="section-title" data-sec="image">图片</div>
        <el-form-item label="主图列表:" prop="mainImageList">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="5"
              :auto-upload="false"
              list-type="picture"

              ref="mainImageRef"
              :http-request="mainImageUpload"
              :on-remove="mainImageRemove"
              :on-preview="previewFile2"
              :file-list="mainImageList"
          >
            <el-button slot="trigger">选取文件</el-button>
          </el-upload>
          <el-button slot="trigger" style="margin-left: 10px" @click="mainImageRef.submit()">上传</el-button>
        </el-form-item>

        <el-form-item label="详情图片:" prop="detailImageList">
          <el-upload
              class="upload-demo"
              action="action"
              :limit="5"
              :auto-upload="false"
              list-type="picture"

              ref="detailImageRef"
              :http-request="detailImageUpload"
              :on-remove="detailImageRemove"
              :on-preview="previewFile2"
              :file-list="detailImageList"
          >
            <el-button slot="trigger">选取文件</el-button>
          </el-upload>
          <el-button slot="trigger" style="margin-left: 10px" @click="detailImageRef.submit()">上传</el-button>
        </el-form-item>

        <div class="section-title" data-sec="price">价格与采购</div>
        <div class="grid">
          <el-form-item label="采购单价:" prop="purchasePriceCny">
            <el-input v-model="ruleForm.purchasePriceCny" placeholder="请输入"><template #append>元</template></el-input>
          </el-form-item>
          <el-form-item label="零售价:" prop="retailPriceCny">
            <el-input v-model="ruleForm.retailPriceCny" placeholder="请输入"><template #append>元</template></el-input>
          </el-form-item>
          <el-form-item label="折扣单价:" prop="discountUnitPrice">
            <el-input v-model="ruleForm.discountUnitPrice" placeholder="请输入"><template #append>元</template></el-input>
          </el-form-item>
          <div class="grid-placeholder"></div>
          <el-form-item label="最小采购量:" prop="purchasePriceCny">
            <el-input v-model="ruleForm.minPurchaseQuantity" placeholder="请输入"><template #append>个</template></el-input>
          </el-form-item>
          <el-form-item label="最大采购量:" prop="maxPurchaseQuantity">
            <el-input v-model="ruleForm.maxPurchaseQuantity" placeholder="请输入"><template #append>个</template></el-input>
          </el-form-item>
          <el-form-item label="授信额度购买:" prop="creditLimit">
            <el-radio v-model="ruleForm.creditLimit" :label="true">支持</el-radio>
            <el-radio v-model="ruleForm.creditLimit" :label="false">不支持</el-radio>
          </el-form-item>
          <el-form-item label="状态:" prop="status">
            <el-radio v-model="ruleForm.status" :label="true">启用</el-radio>
            <el-radio v-model="ruleForm.status" :label="false">停用</el-radio>
          </el-form-item>
        </div>

        <div class="section-title" data-sec="after">售后与默认值</div>
        <div class="grid">
          <el-form-item label="保修期限:" prop="warrantyDurationMonths">
            <el-input v-model="ruleForm.warrantyDurationMonths" placeholder="请输入"><template #append>个月</template></el-input>
          </el-form-item>
          <el-form-item label="保修里程:" prop="warrantyMileageKm">
            <el-input v-model="ruleForm.warrantyMileageKm" placeholder="请输入"><template #append>km</template></el-input>
          </el-form-item>
          <el-form-item label="默认单车用量:" prop="">
            <el-input v-model="ruleForm.defaultPerVehicleUsage" placeholder="请输入数量"/>
          </el-form-item>
          <el-form-item label="默认原配件返厂:" prop="">
            <el-select v-model="ruleForm.defaultRequiresFactoryReturn" placeholder="请选择">
              <el-option label="需要" :value="true"/>
              <el-option label="不需要" :value="false"/>
            </el-select>
          </el-form-item>
          <el-form-item label="更换工时费：" prop="replaceLabour">
            <el-input v-model="ruleForm.replaceLabour" type="number" placeholder="请输入"/>
          </el-form-item>
          <el-form-item label="维修工时费：" prop="repairLabour">
            <el-input v-model="ruleForm.repairLabour" type="number" placeholder="请输入"/>
          </el-form-item>
        </div>

        <el-form-item label="备注:" prop="remarks">
          <el-input v-model="ruleForm.remarks" placeholder="请输入" style="width: 100%;"/>
        </el-form-item>

      </el-form>
    </div>
    <template #footer>
      <template v-if="has(p.updatePart)">
        <span class="aps-inline-error" v-if="saveError" role="alert">
          {{ saveError }}
          <button type="button" class="aps-inline-retry" @click="submitForm(ruleFormRef)">重试</button>
        </span>
        <el-button @click="onCancel()">取消</el-button>
        <el-button type="primary" icon="Position" :loading="saving" :disabled="!ready || busyOther || !!saveBlock"
                   @click="submitForm(ruleFormRef)">保存
        </el-button>
      </template>
      <template v-else>
        <el-button @click="onCancel()">关闭</el-button>
      </template>
    </template>
  </ApsDrawer>
</template>
<style lang="less" scoped>
.part-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px 20px 0;
  border-bottom: 1px solid var(--aps-border);
}

.part-nav-btn {
  padding: 6px 10px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--aps-text-2);
  font-size: 13px;
  cursor: pointer;
  transition: color var(--aps-dur-instant) var(--aps-ease-out), border-color var(--aps-dur-instant) var(--aps-ease-out);

  &:hover {
    color: var(--aps-primary);
    border-bottom-color: var(--aps-primary-12);
  }

  &:focus-visible {
    outline: 2px solid var(--aps-focus);
    outline-offset: 2px;
  }
}

.elForm {
  padding: 0;
}

.section-title {
  margin: 4px 0 12px;
  padding-left: 8px;
  border-left: 3px solid var(--aps-primary);
  font-size: 14px;
  font-weight: 600;
  color: var(--aps-text);
  scroll-margin-top: 4px;
}

.section-title:not(:first-child) {
  margin-top: 8px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 24px;
  /* 事项168 B-2 P2-2：默认 stretch 会把同一排的表单项拉到最高那一项（多选“所属车款”）的高度，
     el-form-item 的内容区垂直居中，于是“分类”的下拉框掉到标签下方。改为顶端对齐，标签与控件同一行 */
  align-items: start;
}

@media (max-width: 640px) {
  .grid {
    grid-template-columns: 1fr;
  }

  .grid-placeholder {
    display: none;
  }
}

.el-select,
.el-input {
  width: 100%;
}

.aps-inline-error {
  margin-right: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 60%;
  color: var(--aps-danger);
  font-size: 13px;
  line-height: 1.4;
}

.aps-op-note,
.aps-cascade-error {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
}

.aps-op-note {
  background: var(--aps-info-bg);
  color: var(--aps-info-text);
}

.aps-cascade-error {
  background: var(--aps-danger-bg);
  color: var(--aps-danger);
}

.aps-inline-retry {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--aps-primary);
  font-size: 13px;
  cursor: pointer;
  text-decoration: underline;
}
</style>
