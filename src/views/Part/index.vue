<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue';
import {pageQueryPart, pageQueryPartCategory, updatePart} from "@/api/part";
import {useRouter} from "vue-router";
import {listMcSeriesModels, listPartTypes} from "@/api/dict";
import Part from "@/views/Part/Part.vue"
import PartLabours from "@/views/Part/PartLabours.vue"
import PartParts from "@/views/Part/PartParts.vue"
import PartLabel from "@/components/Label/PartLabel.vue";
import {uploadFile2} from "@/api/file";
import {uploadPartLabel} from "@/api/label";
import {BRAND_OPTIONS, getBrandLabel} from "@/utils/brand.js";
import PartRelation from "@/views/Part/PartRelation.vue";
import PartLog from "@/views/Part/PartLog.vue";
import ApsSkeletonRows from "@/components/Aps/ApsSkeletonRows.vue";
import ApsNumber from "@/components/Aps/ApsNumber.vue";
import {useRowFlash} from "@/components/Aps/useRowFlash";
import {isLocked, lockedBy, OP_LABEL, release, tryLock} from "@/components/Aps/useOpLock";

const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const searchRef = ref(null)
const searchForm = reactive({})
const multipleTableRef = ref(null)
const tableCardRef = ref(null)
const addBtnRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])
const partLabelRef = ref()
const paging = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0
})
const showDialogCreatePart = ref(false)
const dialogCreatePart = ref({})

const showDialogCreatePartLabours = ref(false)
const dialogCreatePartLabours = ref({})

const showDialogCreatePartParts = ref(false)
const dialogCreatePartParts = ref({})

const showDialogCreatePartRelation = ref(false)
const dialogCreatePartRelation = ref({})

const showDialogCreatePartLog = ref(false)
const dialogCreatePartLog = ref({})

const mcSeriesModels = ref([])
const mcSeriesModelMap = {}
const mcSeriesModelTypes = ref([])
const mcSeriesModelTypeMap = {}

const partCategorys = ref([])
const partCategoryMap = {}

const partTypes = ref([])
const partTypeMap = {}

const mainImageList = ref([])
const mainImageRef = ref({});
const mainImageUpload = async (params) => {
  await uploadFile2(params, "PartLabelExcelTemplate", mainImageList)
}

// ---- 事项168 C1：加载 / 行状态 / 焦点
const loading = ref(false) // 查询中：保留旧行，表体半透明 + 顶部进度线（全局）
const firstLoad = ref(true) // 首次数据到位前，表体显示 8 行骨架
let listSeq = 0
// QA0930 P1-1/P1-2：最后一次成功的分页（失败时回滚页码与每页条数）；total 每次被成功的列表请求设置时递增 totalStamp
const lastOk = {curPage: 1, pageSize: 10}
let totalStamp = 0
// 本页内已确认删除成功的配件 id：任何后续操作（状态切换等）一律拒绝，避免回写复活
const deletedIds = new Set()
const moreOpen = ref(false) // 更多筛选展开
const sourceId = ref(null) // 被抽屉打开的来源行
let sourceTimer = null
const rf = useRowFlash(800)
const switching = reactive({}) // 状态开关请求中的行
const deleting = reactive({}) // 删除请求中的行
const removing = reactive({}) // 删除成功后淡出的行
const trigger = {id: null, act: 'edit'} // 抽屉关闭后焦点回到的位置
const prefersReduce = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const changeBrand = async (brand) => {
  searchForm.mcSeriesModelId = undefined
  searchForm.mcSeriesModelTypeId = undefined
  searchForm.categoryId = undefined
  mcSeriesModelTypes.value = []
  partCategorys.value = []
  await loadMcSeriesModels(brand === '' || brand === null || brand === undefined ? undefined : brand)
}

const loadMcSeriesModels = async (brand) => {
  mcSeriesModels.value = (await listMcSeriesModels({includeCommon: true, "filterOnline": false, brand}, {apsNoShield: true})).data
  for (const o of mcSeriesModels.value) {
    mcSeriesModelMap[o.id] = o
    for (const t of (o.subList || [])) {
      mcSeriesModelTypeMap[t.id] = t
    }
  }
}

async function getPartCategory(mcSeriesModelId) {
  partCategorys.value = (await pageQueryPartCategory({
    curPage: 0,
    pageSize: 1000000,
    brand: searchForm.brand,
    mcSeriesModelId: mcSeriesModelId
  }, {apsNoShield: true})).data.list
  for (const o of partCategorys.value) {
    partCategoryMap[o.id] = o
  }
}

const changeMcSeriesModelId = (mcSeriesModelId) => {
  searchForm.mcSeriesModelTypeId = undefined
  searchForm.categoryId = undefined
  mcSeriesModelTypes.value = mcSeriesModelId ? (mcSeriesModelMap[mcSeriesModelId]?.subList || []) : []
}
const handleMcSeriesModelChange = (mcSeriesModelId) => {
  getPartCategory(mcSeriesModelId)
  changeMcSeriesModelId(mcSeriesModelId)
}

const mcSeriesModelTypeNames = (ids) => {
  if (!ids || !ids.length) return ''
  return ids.map(id => mcSeriesModelTypeMap[id] ? mcSeriesModelTypeMap[id].name : '').filter(Boolean).join('、')
}

// 适配合并列：车型·车款 / 品牌·分类
const fitLine1 = (row) => [row.mcSeriesModel ? row.mcSeriesModel.seriesModel : '', mcSeriesModelTypeNames(row.mcSeriesModelTypeIds)].filter(Boolean).join(' · ')
const fitLine2 = (row) => [getBrandLabel(row.brand), row.partCategory ? row.partCategory.categoryName : ''].filter(Boolean).join(' · ')

// 已应用筛选 chips（数据来自当前 searchForm；可点 × 移除，等价于清除该条件后重新查询）
const appliedFilters = ref([])
// pendingOnly=true：只计算不应用（列表请求成功后才替换 chips，失败时 chips 与仍在显示的旧结果一致）
const refreshAppliedFilters = (pendingOnly) => {
  const f = searchForm
  const chips = []
  if (f.searchKey) chips.push({key: 'searchKey', text: '配件：' + f.searchKey, removable: true})
  // 品牌下拉不可清空（必选），其 chip 不提供移除，保持与原下拉一致
  if (f.brand !== undefined && f.brand !== null && f.brand !== '') chips.push({key: 'brand', text: '品牌：' + getBrandLabel(f.brand), removable: false})
  if (f.mcSeriesModelId) chips.push({key: 'model', text: '车型：' + (mcSeriesModelMap[f.mcSeriesModelId]?.seriesModel || f.mcSeriesModelId), removable: true})
  if (f.mcSeriesModelTypeId) chips.push({key: 'type', text: '车款：' + (mcSeriesModelTypeMap[f.mcSeriesModelTypeId]?.name || f.mcSeriesModelTypeId), removable: true})
  if (f.categoryId) chips.push({key: 'category', text: '分类：' + (partCategoryMap[f.categoryId]?.categoryName || f.categoryId), removable: true})
  if (f.status !== undefined && f.status !== null && f.status !== '') chips.push({key: 'status', text: '状态：' + (f.status ? '启用' : '停用'), removable: true})
  if (f.creditLimit !== undefined && f.creditLimit !== null && f.creditLimit !== '') chips.push({key: 'credit', text: '授信额度购买：' + (f.creditLimit ? '支持' : '不支持'), removable: true})
  if (!pendingOnly) appliedFilters.value = chips
  return chips
}

// 折叠区内已生效的条件数（徽标）
const foldedActive = computed(() => {
  const f = searchForm
  let n = 0
  if (f.mcSeriesModelId) n++
  if (f.mcSeriesModelTypeId) n++
  if (f.categoryId) n++
  if (f.creditLimit !== undefined && f.creditLimit !== null && f.creditLimit !== '') n++
  return n
})

const removeChip = (chip) => {
  const f = searchForm
  if (chip.key === 'searchKey') f.searchKey = undefined
  else if (chip.key === 'model') {
    f.mcSeriesModelId = undefined
    handleMcSeriesModelChange(undefined) // 与下拉清空等价：同时清车款、分类
  } else if (chip.key === 'type') f.mcSeriesModelTypeId = undefined
  else if (chip.key === 'category') f.categoryId = undefined
  else if (chip.key === 'status') f.status = undefined
  else if (chip.key === 'credit') f.creditLimit = undefined
  else return
  search()
}

// 列表加载失败：保留最后一次成功的行与 chips，表格上方显示可重试的失败提示（事项168 整改 F6）
const listError = ref('')
let listRetry = null
const errText = (e, fallback) => {
  const m = e && (e.apsMessage || e.message || (typeof e === 'string' ? e : ''))
  return m || fallback || '请求失败'
}
const retryList = () => {
  const fn = listRetry || getList
  fn()
}

// 返回 true=已采用本次结果；false=失败（已显示提示）；null=被更新的查询取代
const getList = async () => {
  const nextChips = refreshAppliedFilters(true)
  // 首次加载还没有任何结果可“保留”，chips 立即显示（与骨架同时就位，避免数据到位时 chips 行插入造成布局偏移）
  if (firstLoad.value) appliedFilters.value = nextChips
  const params = {
    ...searchForm,
    order: "created_time desc",
    excludeTypes: ["Sa", "PartLabour", "PartPartsDto", "PartRelationDto", "PartLog"].join(',')
  }
  // 接口请求
  const {curPage, pageSize} = paging
  const s = ++listSeq
  loading.value = true
  try {
    const {data} = await pageQueryPart({
      ...params,
      curPage,
      pageSize
    }, {silentErrorToast: true, apsNoShield: true})
    if (s !== listSeq) return null // 只采用最新一次查询的结果，避免快速翻页时旧响应覆盖
    tableData.value = data.list || []
    paging.total = +data.total || 0
    totalStamp++
    lastOk.curPage = curPage
    lastOk.pageSize = pageSize
    appliedFilters.value = nextChips
    listError.value = ''
    listRetry = null
    return true
  } catch (e) {
    if (s !== listSeq) return null
    // 页码/每页条数回滚到与仍在显示的旧结果一致（只改 v-model 绑定值，分页组件不会因此再发请求）
    paging.curPage = lastOk.curPage
    paging.pageSize = lastOk.pageSize
    listError.value = '配件列表加载失败：' + errText(e) + '。当前显示的是上一次成功加载的结果'
    listRetry = getList
    return false
  } finally {
    if (s === listSeq) {
      loading.value = false
      firstLoad.value = false
    }
  }
}

// 翻页/改每页条数：数据到位后，如卡片顶部已滚出视口则滚回顶
const onPagingChange = async () => {
  await getList()
  await nextTick()
  const el = tableCardRef.value
  if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({block: 'start', behavior: 'auto'})
}

// reqConfig：第一批抽屉（变动日志）传 {apsNoShield: true}；仍是对话框的总成/关联/工时保持旧的锁屏语义
const getByPartId = async (id, type, type2, type3, type4, reqConfig) => {
  const params = {
    //...searchForm,
    //order: "created_time desc",
    excludeTypes:
        ["Sa", "PartLabour", "PartCategory", "McSeriesModel", "PartPartsDto", "PartRelationDto", "PartLog", "mcSeriesModelTypeIds"]
            .join(',')
            .replaceAll(type, "ignore")
            .replaceAll(type2, "ignore")
            .replaceAll(type3, "ignore")
            .replaceAll(type4, "ignore")
  }
  params.includeIds = [id].join(",")
  const {data} = await pageQueryPart({...params, curPage: 1, pageSize: 1}, reqConfig || {})
  return data.list[0]
}

const search = () => {
  paging.curPage = 1
  getList()
}
const reset = () => {
  searchRef.value.resetFields()
  searchForm.mcSeriesModelTypeId = undefined
  searchForm.categoryId = undefined
  mcSeriesModelTypes.value = []
  partCategorys.value = []
  search()
}

// ---- 焦点与来源行
const markSource = (id) => {
  clearTimeout(sourceTimer)
  sourceId.value = id
}
const releaseSource = () => {
  clearTimeout(sourceTimer)
  sourceTimer = setTimeout(() => {
    sourceId.value = null
  }, 800)
}
const focusRowAct = (id, act) => {
  if (id === null || id === undefined) return false
  const el = document.querySelector('.aps-row-' + id + ' [data-act="' + act + '"]')
  if (el && !el.disabled) {
    el.focus({preventScroll: true})
    return true
  }
  return false
}
const restoreFocus = () => {
  if (focusRowAct(trigger.id, trigger.act)) return
  if (trigger.act === 'add' && addBtnRef.value) {
    const el = addBtnRef.value.$el || addBtnRef.value
    el.focus({preventScroll: true})
    return
  }
  // 行已不存在（筛选/删除）：回到添加按钮
  const el = addBtnRef.value && (addBtnRef.value.$el || addBtnRef.value)
  if (el) el.focus({preventScroll: true})
}
const anyDrawerOpen = () => showDialogCreatePart.value || showDialogCreatePartLog.value

// 抽屉关闭：来源行高亮保持 800ms 再淡出；焦点在离场动画结束（@closed，EP 焦点陷阱已释放）后还原
watch(showDialogCreatePart, (v) => {
  if (!v) releaseSource()
})
watch(showDialogCreatePartLog, (v) => {
  if (!v) releaseSource()
})
const onDrawerClosed = () => {
  if (anyDrawerOpen()) return
  restoreFocus()
}

const createPart = () => {
  trigger.id = null
  trigger.act = 'add'
  dialogCreatePart.value.initData({defaultRequiresFactoryReturn: true, defaultPerVehicleUsage: 1})
  showDialogCreatePart.value = true
}
const editPart = (m) => {
  trigger.id = m.id
  trigger.act = 'edit'
  markSource(m.id)
  dialogCreatePart.value.initData(JSON.parse(JSON.stringify(m)))
  showDialogCreatePart.value = true
}
const onPartSaved = async (id, payload) => {
  // 先把刚保存的内容合并进当前行，避免列表刷新完成前再次打开时拿到旧快照
  const row = (id !== undefined && id !== null) ? tableData.value.find(x => x.id === id) : null
  if (row && payload) Object.assign(row, payload)
  await getList()
  await nextTick()
  if (id !== undefined && id !== null) rf.flash(id)
  // 后台完成（抽屉已关闭或已换成别的）时不抢焦点
  if (!anyDrawerOpen() && (!document.activeElement || document.activeElement === document.body)) restoreFocus()
}
const editPartLabours = async (m) => {
  let part = await getByPartId(m.id, "PartLabour", "PartCategory", "McSeriesModel");
  dialogCreatePartLabours.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartLabours.value = true
}
const editPartParts = async (m) => {
  let part = await getByPartId(m.id, "PartPartsDto");
  dialogCreatePartParts.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartParts.value = true
}
const editPartRelation = async (m) => {
  let part = await getByPartId(m.id, "PartRelationDto");
  dialogCreatePartRelation.value.initData(JSON.parse(JSON.stringify(part)))
  showDialogCreatePartRelation.value = true
}
let logSeq = 0
const openPartLog = async (m) => {
  const s = ++logSeq
  trigger.id = m.id
  trigger.act = 'more'
  markSource(m.id)
  // 抽屉先出现并显示骨架，数据到位后再填充；请求本身（getByPartId）与原先一致
  dialogCreatePartLog.value.setLoading(m.partName)
  showDialogCreatePartLog.value = true
  try {
    let part = await getByPartId(m.id, "PartLog", undefined, undefined, undefined, {apsNoShield: true});
    if (s !== logSeq || !showDialogCreatePartLog.value) return
    dialogCreatePartLog.value.initData(JSON.parse(JSON.stringify(part)))
  } catch (e) {
    if (s !== logSeq || !showDialogCreatePartLog.value) return
    dialogCreatePartLog.value.setError('变动日志加载失败', () => openPartLog(m))
  }
}

// ---- 删除：锚点气泡确认 → 请求中 → 失败保留原行并恢复焦点 → 成功才移除（原型设定，见开发报告）
const del = reactive({visible: false, row: null, anchor: null})
const delCancelRef = ref(null)
let delOutside = null
const closeDeletePop = () => {
  del.visible = false
  if (delOutside) {
    document.removeEventListener('pointerdown', delOutside, true)
    delOutside = null
  }
}
const askDelete = (row) => {
  const anchor = document.querySelector('.aps-row-' + row.id + ' [data-act="more"]')
  if (!anchor) return
  del.row = row
  del.anchor = anchor
  del.visible = true
  nextTick(() => {
    const btn = delCancelRef.value && (delCancelRef.value.$el || delCancelRef.value)
    if (btn) btn.focus({preventScroll: true})
  })
  if (delOutside) document.removeEventListener('pointerdown', delOutside, true)
  delOutside = (e) => {
    if (e.target && e.target.closest && e.target.closest('.aps-del-pop')) return
    cancelDelete()
  }
  document.addEventListener('pointerdown', delOutside, true)
}
const cancelDelete = () => {
  const row = del.row
  closeDeletePop()
  if (row) nextTick(() => focusRowAct(row.id, 'more'))
}
const busyMessage = (id) => '该配件的' + (OP_LABEL[lockedBy(id)] || '上一次操作') + '仍在进行，请稍候'
const delPart = async (m) => {
  if (deletedIds.has(m.id)) return
  if (!tryLock(m.id, 'delete')) {
    ElMessage({message: busyMessage(m.id), type: 'warning', duration: 3000})
    return
  }
  const idx = tableData.value.findIndex(x => x.id === m.id)
  const label = m.partName || ''
  deleting[m.id] = true
  try {
    // 与原逻辑一致：提交 deleted=true 的整行；不修改本地行对象，失败时原行保持原样
    await updatePart({...m, deleted: true}, {silentErrorToast: true, apsNoShield: true})
  } catch (e) {
    release(m.id, false)
    delete deleting[m.id]
    rf.shake(m.id)
    ElMessage({message: '删除失败：' + label + '，已保留原行。' + errText(e, ''), type: 'warning', duration: 6000})
    await nextTick()
    focusRowAct(m.id, 'more')
    return
  }
  // 删除已成功（QA0930 P0-4/P1-2）：
  // - 淡出与本地移除完成前保持操作锁与 deleting（状态开关等全部禁用），并记入 deletedIds，之后对该行的任何操作都拒绝；
  // - 作废删除成功前发出、仍在途的列表请求（它们可能仍含已删行，晚到会把行“复活”或覆盖 total）；
  // - 只有删除后没有新的列表结果设置过 total 时才本地扣减 1，避免与并发筛选重复扣减；
  // - 本页删空且不在第 1 页时先回到前一页再刷新，页码与 total 保持一致；刷新失败只提示刷新，不再报“删除失败”。
  deletedIds.add(m.id)
  const stamp = totalStamp
  listSeq++
  loading.value = false
  removing[m.id] = true
  await sleep(prefersReduce() ? 0 : 180)
  const had = tableData.value.some(x => x.id === m.id)
  tableData.value = tableData.value.filter(x => x.id !== m.id)
  if (had && totalStamp === stamp) {
    if (tableData.value.length === 0 && paging.curPage > 1) {
      paging.curPage -= 1
      lastOk.curPage = paging.curPage
    }
    paging.total = Math.max(0, paging.total - 1)
  }
  delete removing[m.id]
  delete deleting[m.id]
  release(m.id, true)
  ElMessage.success({message: '已删除：' + label, duration: 2000})
  const refreshed = await getList()
  if (refreshed === false) listError.value = '已删除「' + label + '」，但列表刷新失败：当前列表可能不是最新，可重试'
  await nextTick()
  const rows = tableData.value
  const target = rows[Math.min(idx, rows.length - 1)]
  if (!(target && focusRowAct(target.id, 'edit'))) restoreFocusToAdd()
}
const restoreFocusToAdd = () => {
  const el = addBtnRef.value && (addBtnRef.value.$el || addBtnRef.value)
  if (el) el.focus({preventScroll: true})
}
const confirmDelete = () => {
  const row = del.row
  closeDeletePop()
  if (row) delPart(row)
}

// ---- 状态开关：before-change + loading；成功才切换（行高亮），失败保持原位并抖动
// 同一配件的保存/删除进行中时拒绝切换（避免用旧行快照覆盖刚保存的数据）
const beforeStatusChange = (row) => {
  if (switching[row.id]) return Promise.resolve(false)
  // QA0930 P0-4：删除中、淡出中或已删除的行不允许切换（避免以 deleted:false 的旧行回写使记录复活）
  if (deleting[row.id] || removing[row.id] || deletedIds.has(row.id)) return Promise.resolve(false)
  if (!tryLock(row.id, 'status')) {
    rf.shake('s' + row.id)
    ElMessage({message: busyMessage(row.id), type: 'warning', duration: 3000})
    return Promise.resolve(false)
  }
  const next = !row.status
  switching[row.id] = true
  let ok = false
  return updatePart({...row, status: next}, {silentErrorToast: true, apsNoShield: true}).then((res) => {
    ok = true
    row.status = next
    ElMessage.success({message: res && res.message ? res.message : '操作成功', duration: 2000})
    rf.flash(row.id)
    return true
  }).catch((e) => {
    rf.shake('s' + row.id)
    ElMessage({message: '状态切换失败：' + (row.partName || '') + '。' + errText(e, ''), type: 'warning', duration: 6000})
    return false
  }).finally(() => {
    release(row.id, ok)
    delete switching[row.id]
  })
}

const selectionChange = (val) => {
  multipleSelection.value = val
}
const clearSelection = () => {
  if (multipleTableRef.value) multipleTableRef.value.clearSelection()
}
// 事项168 B-1：行内“更多”菜单按需挂载（只挂当前用过的那一行），见模板注释。
// moreMounted 是按 id 的响应式表：只有被改动的那一行重新渲染，其它 99 行不受影响。
const moreMounted = reactive({})
let moreMountedId = null
let moreDropdown = null
const setMoreDropdown = (el) => { if (el) moreDropdown = el }
// 与 el-dropdown 默认 trigger-keys 一致：Enter / NumpadEnter / Space / ArrowDown
const MORE_KEYS = ['Enter', 'NumpadEnter', 'Space', 'ArrowDown']
const openMore = async (row, keyCode) => {
  if (deleting[row.id]) return
  if (moreMountedId !== null && moreMountedId !== row.id) delete moreMounted[moreMountedId]
  moreMountedId = row.id
  moreDropdown = null
  moreMounted[row.id] = true
  await nextTick()
  // 新挂上的触发器替换了刚才的按钮：焦点放回触发器（与原来点击后焦点在“更多”上一致），再打开菜单
  focusRowAct(row.id, 'more')
  if (keyCode) {
    // 键盘打开：把同一个按键交给 el-dropdown 自己的触发器处理（打开并把焦点移进菜单），与原来完全一致
    const el = document.querySelector('.aps-row-' + row.id + ' [data-act="more"]')
    if (el) el.dispatchEvent(new KeyboardEvent('keydown', {key: keyCode === 'Space' ? ' ' : keyCode, code: keyCode, bubbles: true, cancelable: true}))
    return
  }
  if (moreDropdown && typeof moreDropdown.handleOpen === 'function') moreDropdown.handleOpen()
}
const moreKeydown = (e, row) => {
  if (!MORE_KEYS.includes(e.code)) return
  e.preventDefault()
  openMore(row, e.code)
}// 行点击不再切换选中（B1：仅复选框列选中，避免误触）
const moreCommand = (command, row) => {
  if (command === 'parts') editPartParts(row)
  else if (command === 'relation') editPartRelation(row)
  else if (command === 'log') openPartLog(row)
  else if (command === 'delete') askDelete(row)
}
const rowClass = ({row}) => {
  const c = ['aps-row-' + row.id]
  if (sourceId.value === row.id) c.push('is-source')
  if (rf.isFlashing(row.id)) c.push('is-flash')
  if (rf.isShaking(row.id)) c.push('is-shake')
  if (deleting[row.id]) c.push('is-deleting')
  if (removing[row.id]) c.push('is-removing')
  return c.join(' ')
}
const printPartLabel = (part) => {
  const partIdList = []
  if (part && part.id) {
    partIdList.push(part.id)
  } else {
    if (multipleSelection.value.length === 0) {
      ElMessageBox.alert('请选择需要打印的配件？', '提示', {confirmButtonText: '确定', type: 'warning',})
      return
    }
    for (const po of multipleSelection.value) {
      partIdList.push(po.id)
    }
  }
  partLabelRef.value.initData({partIdList})
}
const downloadPrintPartLabelTemplate = () => {
  window.open('https://benda-motor-resource.oss-cn-hangzhou.aliyuncs.com/servicetest/PartLabelExcelTemplate/2024-03-15/5a39c8575cbb4a709be4cea5f60e5999PartLabelTemplate.xlsx', '_blank');
}
const batchPrintPartLabel = async (params) => {
  const formData = new FormData();
  formData.append('file', params.file);
  const {data} = await uploadPartLabel(formData);
  if (data.length === 0) return
  partLabelRef.value.initData({partLabelList: data})
}

const initData = async () => {
  try {
    partTypes.value = (await listPartTypes(undefined, {apsNoShield: true})).data
    for (const o of partTypes.value) {
      partTypeMap[o.id] = o
    }
    searchForm.brand = BRAND_OPTIONS[0].id
    await loadMcSeriesModels(BRAND_OPTIONS[0].id)
  } catch (e) {
    firstLoad.value = false
    listError.value = '配件页初始化失败：' + errText(e) + '。可重试'
    listRetry = initData
    return
  }
  getList()
}

let initTimer = null
onMounted(() => {
  // G3 未确认前保留原 1s 延时（见开发报告）；骨架在延时期间已经显示
  initTimer = setTimeout(initData, 1000)
})
onBeforeUnmount(() => {
  clearTimeout(initTimer)
  clearTimeout(sourceTimer)
  closeDeletePop()
})

</script>
<template>
  <div class="aps-part-page">
    <section class="aps-card aps-filter">
      <el-form ref="searchRef" :inline="true" :model="searchForm" class="aps-filter-form">
        <el-form-item label="配件" prop="searchKey">
          <el-input v-model="searchForm.searchKey" placeholder="配件名称/配件编号" clearable/>
        </el-form-item>
        <el-form-item label="品牌" prop="brand">
          <el-select v-model="searchForm.brand" placeholder="品牌" @change="changeBrand">
            <el-option v-for="item in BRAND_OPTIONS" :key="item.id" :label="item.name" :value="item.id"/>
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="searchForm.status" placeholder="选择" clearable filterable>
            <el-option label="启用" :value="true"/>
            <el-option label="停用" :value="false"/>
          </el-select>
        </el-form-item>

        <el-form-item class="aps-filter-actions">
          <el-button type="primary" icon="search" @click="search" v-if="has(p.pageQueryPart)">筛选</el-button>
          <el-button icon="RefreshRight" @click="reset" v-if="has(p.pageQueryPart)">重置</el-button>
          <button type="button" class="aps-more-toggle" :aria-expanded="moreOpen ? 'true' : 'false'"
                  aria-controls="aps-filter-more" @click="moreOpen = !moreOpen">
            更多筛选<span class="aps-more-badge" v-if="foldedActive">{{ foldedActive }}</span>
            <svg class="aps-more-caret" :class="{'is-open': moreOpen}" viewBox="0 0 12 12" width="12" height="12"
                 aria-hidden="true">
              <path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5"
                    stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </el-form-item>

        <div id="aps-filter-more" class="aps-more" :class="{'is-open': moreOpen}">
          <div class="aps-more-inner" :inert="moreOpen ? undefined : ''">
            <el-form-item label="车型" prop="mcSeriesModelId">
              <el-select v-model="searchForm.mcSeriesModelId" placeholder="选择" clearable filterable
                         @change="handleMcSeriesModelChange(searchForm.mcSeriesModelId)">
                <el-option v-for="item in mcSeriesModels" :key="item.id" :label="item.seriesModel" :value="item.id"/>
              </el-select>
            </el-form-item>
            <el-form-item label="车款" prop="mcSeriesModelTypeId">
              <el-select v-model="searchForm.mcSeriesModelTypeId"
                         :placeholder="searchForm.mcSeriesModelId ? '选择' : '请先选车型'"
                         clearable filterable :disabled="!searchForm.mcSeriesModelId">
                <el-option v-for="item in mcSeriesModelTypes" :key="item.id" :label="item.name" :value="item.id"/>
              </el-select>
            </el-form-item>
            <el-form-item label="分类" prop="categoryId">
              <el-select v-model="searchForm.categoryId" :placeholder="searchForm.mcSeriesModelId ? '选择' : '请先选车型'"
                         clearable filterable :disabled="!searchForm.mcSeriesModelId">
                <el-option v-for="item in partCategorys" :key="item.id" :label="item.categoryName" :value="item.id"/>
              </el-select>
            </el-form-item>
            <el-form-item label="授信额度购买" prop="creditLimit">
              <el-select v-model="searchForm.creditLimit" placeholder="选择" clearable filterable>
                <el-option label="支持" :value="true"/>
                <el-option label="不支持" :value="false"/>
              </el-select>
            </el-form-item>
          </div>
        </div>
      </el-form>

      <!-- 事项168 B-1（CLS）：首次加载时先占住 chips 行的位置，chips 到位不再把下方工具栏和表格顶下去 -->
      <div class="aps-applied" v-if="appliedFilters.length">
        <span class="aps-applied-title">已应用筛选</span>
        <span class="aps-chip" v-for="chip in appliedFilters" :key="chip.key">
          {{ chip.text }}
          <button v-if="chip.removable" type="button" class="aps-chip-x" :aria-label="'移除筛选：' + chip.text"
                  @click="removeChip(chip)">×</button>
        </span>
      </div>
      <div class="aps-applied aps-applied-reserve" v-else-if="firstLoad" aria-hidden="true">
        <span class="aps-chip">&nbsp;</span>
      </div>
    </section>

    <section class="aps-card aps-toolbar">
      <div class="aps-toolbar-main">
        <el-button ref="addBtnRef" type="primary" icon="Plus" @click="createPart" v-if="has(p.updatePart)">添加配件
        </el-button>
        <el-button icon="Printer" @click="printPartLabel" v-if="has(p.printPart)">打印标签</el-button>
        <el-upload
            class="upload-demo"
            action="action"
            ref="mainImageRef"
            accept=".xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            :limit="1"
            :auto-upload="true"
            :http-request="batchPrintPartLabel"
            :show-file-list="false"
        >
          <el-button slot="trigger" icon="Printer"
                     @click="batchPrintPartLabel" v-if="has(p.printPart)">批量打印标签
          </el-button>
        </el-upload>
        <el-button icon="Download" @click="downloadPrintPartLabelTemplate" v-if="has(p.printPart)">
          下载模版
        </el-button>
      </div>
      <Transition name="aps-bar">
        <span class="aps-selected" v-if="multipleSelection.length">
          已选 <ApsNumber :value="multipleSelection.length"/> 项
          <button type="button" class="aps-link" @click="clearSelection">取消选择</button>
        </span>
      </Transition>
    </section>

    <section ref="tableCardRef" class="aps-card aps-table" :class="{'is-loading': loading && !firstLoad}"
             v-if="has(p.pageQueryPart)" :aria-busy="loading ? 'true' : 'false'">
      <div class="aps-list-error" v-if="listError" role="alert">
        <span>{{ listError }}</span>
        <el-button size="small" @click="retryList">重试</el-button>
      </div>
      <el-table ref="multipleTableRef" :data="tableData" :row-class-name="rowClass"
                @selection-change="selectionChange" header-cell-class-name="aps-th">
        <template #empty>
          <!-- 事项168 B-1（CLS）：骨架行数与行高对齐首屏真实表格（默认每页 10 行、行高 52px），数据到位时分页条不再被顶下去 -->
          <ApsSkeletonRows v-if="firstLoad" :rows="paging.pageSize" :row-height="52"/>
          <div class="aps-empty" v-else-if="listError">
            <div class="aps-empty-title">列表未能加载，请重试</div>
            <el-button size="small" @click="retryList">重试</el-button>
          </div>
          <div class="aps-empty" v-else>
            <div class="aps-empty-title">{{ appliedFilters.length > 1 ? '没有符合条件的配件' : '暂无配件数据' }}</div>
            <el-button v-if="appliedFilters.length > 1" size="small" @click="reset">清空筛选</el-button>
          </div>
        </template>
        <el-table-column type="selection" width="48" align="center"/>
        <!-- 事项168 B-2 P2-1：最小列宽之和（原 1088px）大于 1280 宽下表格可用宽度（约 967px），单价列被压在右侧固定的“操作”列下面，
             右对齐的长数字只露出几像素字符边缘。把最小列宽之和收到 948px，1280 宽下不再横向溢出；更窄时仍可横向滚动 -->
        <el-table-column label="配件" min-width="160">
          <template #default="scope">
            <div class="aps-main-cell">
              <span class="aps-name" :title="scope.row.partName">{{ scope.row.partName }}</span>
              <span class="aps-sub aps-num" :title="scope.row.partNumber">{{ scope.row.partNumber }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="适配" min-width="160">
          <template #default="scope">
            <div class="aps-main-cell">
              <span class="aps-fit1" :title="fitLine1(scope.row)">{{ fitLine1(scope.row) }}</span>
              <span class="aps-sub" :title="fitLine2(scope.row)">{{ fitLine2(scope.row) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型" min-width="80">
          <template #default="scope">
            <span class="aps-ellipsis">{{ partTypeMap[scope.row.partTypeId] ? partTypeMap[scope.row.partTypeId].name : "" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="图解序号" prop="diagramNum" min-width="80" class-name="aps-num"></el-table-column>
        <el-table-column label="ID" prop="id" width="80" class-name="aps-num aps-id"></el-table-column>
        <el-table-column label="单价" prop="purchasePriceCny" min-width="90" align="right"
                         class-name="aps-num"></el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="scope">
            <el-switch
                :model-value="scope.row.status"
                :loading="!!switching[scope.row.id]"
                :before-change="() => beforeStatusChange(scope.row)"
                :class="{'aps-shake': rf.isShaking('s' + scope.row.id)}"
                :disabled="!has(p.updatePart) || !!deleting[scope.row.id] || !!removing[scope.row.id]"
            >
            </el-switch>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="170" fixed="right">
          <!-- 权限判断放进插槽内部：插槽本身保持稳定，列表页其它状态变化时不强制整表重渲染（事项168 性能整改） -->
          <template #default="scope">
            <div class="aps-row-actions" v-if="has(p.updatePart)" :aria-busy="deleting[scope.row.id] ? 'true' : 'false'">
              <el-button size="small" type="primary" link data-act="edit"
                         :disabled="!!deleting[scope.row.id] || isLocked(scope.row.id)"
                         :title="isLocked(scope.row.id) ? busyMessage(scope.row.id) : undefined"
                         @click="editPart(scope.row)">编辑
              </el-button>
              <el-button size="small" type="primary" link @click="printPartLabel(scope.row)" v-if="has(p.printPart)"
                         :disabled="!!deleting[scope.row.id]">
                打印
              </el-button>
              <!-- 事项168 B-1：每行常驻一个 el-dropdown（tooltip + popper + 触发器 + 菜单）是 100 行翻页补丁的最大头。
                   平时只放一个外观相同的“更多”按钮；第一次点击（或键盘 Enter/Space）时才为这一行挂上 el-dropdown 并立即打开。
                   菜单项、命令、禁用条件与原来一致；:persistent="false" 让菜单内容只在打开时渲染 -->
              <el-dropdown v-if="moreMounted[scope.row.id]" :ref="setMoreDropdown" trigger="click" :persistent="false"
                           :disabled="!!deleting[scope.row.id]"
                           @command="(cmd) => moreCommand(cmd, scope.row)">
                <el-button size="small" type="primary" link data-act="more" :disabled="!!deleting[scope.row.id]">更多<el-icon
                    class="el-icon--right"><arrow-down/></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="parts">配置总成</el-dropdown-item>
                    <el-dropdown-item command="relation">关联配件</el-dropdown-item>
                    <el-dropdown-item command="log">变动日志</el-dropdown-item>
                    <el-dropdown-item command="delete" divided class="aps-danger">删除配件</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
              <el-button v-else size="small" type="primary" link data-act="more" :disabled="!!deleting[scope.row.id]"
                         aria-haspopup="menu" @click="openMore(scope.row)" @keydown="(e) => moreKeydown(e, scope.row)">更多<el-icon
                  class="el-icon--right"><arrow-down/></el-icon>
              </el-button>
              <el-button v-if="false" size="small" @click="editPartLabours(scope.row)">绑定工时</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="paging" v-if="has(p.pageQueryPart)">
        <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
                       :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
                       :total="paging.total"
                       @current-change="onPagingChange" @size-change="onPagingChange"/>
      </div>
    </section>
  </div>
  <el-popover v-if="del.anchor" :visible="del.visible" :virtual-ref="del.anchor" virtual-triggering placement="bottom-end" :width="260"
              popper-class="aps-del-pop" :show-arrow="true">
    <div class="aps-del" role="alertdialog" aria-label="确认删除" @keydown.esc.stop.prevent="cancelDelete">
      <div class="aps-del-title">确认删除「{{ del.row ? del.row.partName : '' }}」？</div>
      <div class="aps-del-actions">
        <el-button ref="delCancelRef" size="small" @click="cancelDelete">取消</el-button>
        <el-button size="small" type="danger" @click="confirmDelete">删除</el-button>
      </div>
    </div>
  </el-popover>
  <Part ref="dialogCreatePart" v-model:showDialog="showDialogCreatePart" @refresh="onPartSaved"
        @closed="onDrawerClosed"/>
  <PartLabours ref="dialogCreatePartLabours" v-model:showDialog="showDialogCreatePartLabours" @refresh="getList"/>
  <PartParts ref="dialogCreatePartParts" v-model:showDialog="showDialogCreatePartParts" @refresh="getList"/>
  <PartRelation ref="dialogCreatePartRelation" v-model:showDialog="showDialogCreatePartRelation" @refresh="getList"/>
  <PartLog ref="dialogCreatePartLog" v-model:showDialog="showDialogCreatePartLog"
           @closed="onDrawerClosed"></PartLog>
  <PartLabel ref="partLabelRef"></PartLabel>
</template>
<style lang="less" scoped>
.aps-part-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  background: var(--aps-page-bg);
  color: var(--aps-text);
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  font-size: 13px;
}

.aps-card {
  background: var(--aps-surface);
  border: 1px solid var(--aps-border);
  border-radius: 8px;
  padding: 12px 16px;
}

.aps-filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 0;

  :deep(.el-form-item) {
    margin-bottom: 8px;
    margin-right: 16px;
  }

  :deep(.el-form-item__label) {
    color: var(--aps-text-2);
  }

  :deep(.el-select),
  :deep(.el-input) {
    width: 200px;
  }
}

.aps-filter-actions {
  :deep(.el-form-item__content) {
    gap: 8px;
  }
}

.aps-more-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 6px;
  border: 0;
  background: transparent;
  color: var(--aps-primary);
  font-size: 13px;
  cursor: pointer;
  border-radius: 6px;

  &:focus-visible {
    outline: 2px solid var(--aps-focus);
    outline-offset: 2px;
  }
}

.aps-more-badge {
  min-width: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--aps-primary);
  color: var(--aps-surface);
  font-size: 11px;
  line-height: 16px;
  text-align: center;
}

.aps-more-caret {
  transition: transform var(--aps-dur-fast) var(--aps-ease-inout);

  &.is-open {
    transform: rotate(180deg);
  }
}

/* 更多筛选：grid-template-rows 0fr↔1fr 折叠（高度过渡 140ms），不动 height */
.aps-more {
  width: 100%;
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--aps-dur-fast) var(--aps-ease-inout);

  &.is-open {
    grid-template-rows: 1fr;
  }
}

.aps-more-inner {
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-wrap: wrap;
  visibility: hidden;
  transition: visibility 0s linear var(--aps-dur-fast);
}

.aps-more.is-open .aps-more-inner {
  visibility: visible;
  overflow: visible;
  transition: visibility 0s, overflow 0s linear var(--aps-dur-fast);
}

.aps-applied {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px dashed var(--aps-border);
}

.aps-applied-title {
  color: var(--aps-text-3);
  font-size: 12px;
}

/* 首次加载占位：与真实 chips 行同高（含上边框与内边距），但不可见 */
.aps-applied-reserve {
  visibility: hidden;
}

.aps-chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 8px;
  font-size: 12px;
  color: var(--aps-primary);
  background: var(--aps-chip-bg);
  border: 1px solid var(--aps-chip-border);
  border-radius: 10px;
}

.aps-chip-x {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-size: 14px;
  line-height: 16px;
  cursor: pointer;
  transition: background-color var(--aps-dur-instant) var(--aps-ease-out);

  &:hover {
    background: var(--aps-primary-12);
  }

  &:focus-visible {
    outline: 2px solid var(--aps-focus);
    outline-offset: 1px;
  }
}

.aps-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 56px;
}

.aps-toolbar-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.aps-selected {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--aps-primary);
}

.aps-link {
  margin-left: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--aps-primary);
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
}

.aps-bar-enter-active {
  transition: opacity var(--aps-dur-fast) var(--aps-ease-out), transform var(--aps-dur-fast) var(--aps-ease-out);
}

.aps-bar-leave-active {
  transition: opacity var(--aps-dur-instant) var(--aps-ease-in);
}

.aps-bar-enter-from {
  opacity: 0;
  transform: translateY(calc(var(--aps-shift-md) * -1));
}

.aps-bar-leave-to {
  opacity: 0;
}

.aps-list-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--aps-danger-bg);
  color: var(--aps-danger);
  font-size: 13px;
}

.aps-table {
  position: relative;

  :deep(.aps-th) {
    background: var(--aps-surface-2);
    color: var(--aps-text-2);
    font-weight: 600;
  }

  :deep(.aps-num .cell) {
    font-variant-numeric: tabular-nums;
  }

  :deep(.aps-id .cell) {
    color: var(--aps-text-4);
    font-size: 12px;
  }

  :deep(.el-table__body-wrapper) {
    transition: opacity var(--aps-dur-fast) var(--aps-ease-out);
  }

  &.is-loading :deep(.el-table__body-wrapper) {
    opacity: 0.6;
  }

  /* 无竖线 */
  :deep(.el-table__cell) {
    border-right: 0;
    transition: background-color var(--aps-dur-instant) var(--aps-ease-out);
  }

  :deep(.el-table__empty-block) {
    min-height: 60px;
    width: 100% !important;
  }

  :deep(.el-table__empty-text) {
    width: 100%;
    line-height: normal;
  }

  :deep(.el-table__row) {
    height: 52px;
  }

  :deep(.el-table__row.is-source > td.el-table__cell) {
    background-color: var(--aps-primary-8);
  }

  :deep(.el-table__row.is-flash > td.el-table__cell) {
    animation: aps-flash var(--aps-dur-flash) var(--aps-ease-out);
  }

  :deep(.el-table__row.is-shake > td.el-table__cell) {
    animation: aps-shake-x var(--aps-dur-shake) var(--aps-ease-out);
  }

  :deep(.el-table__row.is-deleting) {
    pointer-events: none;
    opacity: 0.5;
  }

  :deep(.el-table__row.is-removing) {
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--aps-dur-row-exit) var(--aps-ease-inout);
  }
}

.aps-main-cell {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}

.aps-name,
.aps-fit1,
.aps-sub,
.aps-ellipsis {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aps-name {
  font-weight: 600;
  color: var(--aps-text);
}

.aps-fit1 {
  color: var(--aps-text-2);
}

.aps-sub {
  font-size: 12px;
  color: var(--aps-text-3);
}

.aps-row-actions {
  display: flex;
  align-items: center;
  gap: 12px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.aps-empty {
  padding: 24px 0;
  color: var(--aps-text-3);
}

.aps-empty-title {
  margin-bottom: 8px;
}

.paging {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
}

/* 状态开关：启用=主色，停用=中性灰（红色只表示危险/失败） */
.aps-table :deep(.el-switch) {
  --el-switch-on-color: var(--aps-primary);
  --el-switch-off-color: var(--aps-text-4);
}

/* <768px：表格转卡片行（只是呈现，列与数据不变） */
@media (max-width: 767px) {
  .aps-part-page {
    padding: 8px;
  }

  .aps-filter-form :deep(.el-form-item) {
    width: 100%;
    margin-right: 0;
  }

  .aps-filter-form :deep(.el-select),
  .aps-filter-form :deep(.el-input) {
    width: 100%;
  }

  .aps-table {
    :deep(.el-table__header-wrapper) {
      display: none;
    }

    :deep(.el-table__inner-wrapper::before) {
      display: none;
    }

    :deep(table.el-table__body) {
      display: block;
      width: 100% !important;
    }

    :deep(table.el-table__body colgroup) {
      display: none;
    }

    :deep(table.el-table__body tbody) {
      display: block;
    }

    :deep(.el-table__row) {
      display: grid;
      grid-template-columns: 32px minmax(0, 1fr) auto;
      grid-template-areas: "sel main price" "sel fit status" "ops ops ops";
      gap: 2px 8px;
      align-items: center;
      height: auto;
      padding: 10px 4px;
      border-bottom: 1px solid var(--aps-border);
    }

    :deep(.el-table__row > td.el-table__cell) {
      display: block;
      min-width: 0;
      padding: 0 !important;
      border: 0 !important;
      position: static !important;
      width: auto !important;
    }

    :deep(.el-table__row > td:nth-child(1)) { grid-area: sel; }
    :deep(.el-table__row > td:nth-child(2)) { grid-area: main; }
    :deep(.el-table__row > td:nth-child(3)) { grid-area: fit; }
    :deep(.el-table__row > td:nth-child(4)),
    :deep(.el-table__row > td:nth-child(5)),
    :deep(.el-table__row > td:nth-child(6)) { display: none; }
    :deep(.el-table__row > td:nth-child(7)) { grid-area: price; text-align: right; }
    :deep(.el-table__row > td:nth-child(8)) { grid-area: status; justify-self: end; }
    :deep(.el-table__row > td:nth-child(9)) { grid-area: ops; padding-top: 6px !important; }

    :deep(.el-table__row .cell) {
      padding: 0 4px;
    }

    :deep(.el-table__fixed-right-patch),
    :deep(.el-table-fixed-column--right::before) {
      display: none;
    }
  }

  .paging {
    justify-content: center;
    overflow-x: auto;
  }
}
</style>
<style lang="less">
.aps-danger.el-dropdown-menu__item {
  color: var(--aps-danger);
}

.aps-del-pop.el-popper {
  padding: 12px;
}

.aps-del-pop .aps-del-title {
  margin-bottom: 10px;
  font-size: 13px;
  color: var(--aps-text);
  word-break: break-all;
}

.aps-del-pop .aps-del-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
