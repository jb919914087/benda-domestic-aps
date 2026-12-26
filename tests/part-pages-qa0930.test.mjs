// 事项168 QA0930：配件三页的级联门禁（P0-2/P0-3/P1-3/P2-1）与删除/列表一致性（P0-4/P1-1/P1-2）回归测试。
// 方法：从 .vue 源码抽取真实函数体，在受控作用域里执行（不依赖浏览器），断言行为。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const PART = read('src/views/Part/Part.vue')
const INDEX = read('src/views/Part/index.vue')

// 从 headerRe 匹配处之后的第一个 “{” 开始，按括号配对截取函数体
const bodyOf = (src, headerRe) => {
  const m = headerRe.exec(src)
  assert.ok(m, 'function not found: ' + headerRe)
  let i = src.indexOf('{', m.index + m[0].length - 1)
  const start = i + 1
  let depth = 0
  for (; i < src.length; i++) {
    const c = src[i]
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i) }
  }
  throw new Error('unbalanced')
}
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
// 用 with(scope) 让函数体里的自由变量（含 let 计数器的读写）落到可观测的 scope 上
const runIn = (body, argNames = []) => new AsyncFunction('scope', ...argNames, 'with (scope) {' + body + '}')

// ---------------- Part.vue ----------------
test('P1-3: clearing the category clears car-type options and selected car types', async () => {
  const body = bodyOf(PART, /const changeCategoryId = \(categoryId\) => \{/)
  const scope = {
    partCategoryMap: { 10: { mcSeriesModel: { subList: [{ id: 1001 }, { id: 1002 }] } } },
    mcSeriesModelTypes: { value: [] },
    ruleForm: { value: { mcSeriesModelTypeIds: [] } },
    triggerRef: () => {},
  }
  const fn = runIn(body, ['categoryId'])
  await fn(scope, 10)
  assert.deepEqual(scope.ruleForm.value.mcSeriesModelTypeIds, [1001, 1002], 'default select-all kept')
  await fn(scope, '')
  assert.deepEqual(scope.mcSeriesModelTypes.value, [])
  assert.deepEqual(scope.ruleForm.value.mcSeriesModelTypeIds, [])
  await fn(scope, 10)
  await fn(scope, 999) // unknown category
  assert.deepEqual(scope.mcSeriesModelTypes.value, [])
  assert.deepEqual(scope.ruleForm.value.mcSeriesModelTypeIds, [])
})

test('P0-2/P0-3: save is blocked when categories failed, category missing, or retry in flight', async () => {
  const body = bodyOf(PART, /const saveBlock = computed\(\(\) => \{/)
  const fn = runIn(body)
  const s = (catState, cascadeState, retrying) => fn({ catState: { value: catState }, cascadeState: { value: cascadeState }, retrying: { value: retrying } })
  assert.equal(await s('ok', 'ok', false), '')
  assert.equal(await s('ok', 'none', false), '', 'create / no category: not blocked by cascade')
  assert.match(await s('error', 'none', false), /暂不能保存/)
  assert.match(await s('error', 'error', false), /重试/)
  assert.match(await s('ok', 'missing', false), /暂不能保存/)
  assert.match(await s('ok', 'ok', true), /完成后才能保存/, 'retry in flight keeps save blocked')
  assert.match(await s('loading', 'error', true), /完成后才能保存/)
})

test('P0-2/P0-3: submitForm checks saveBlock before locking; Save button binds saveBlock', () => {
  const submit = bodyOf(PART, /const submitForm = async \(formEl\) => \{/)
  const iBlock = submit.indexOf('saveBlock.value')
  const iLock = submit.indexOf('tryLock(')
  const iReq = submit.indexOf('updatePart(')
  assert.ok(iBlock > -1 && iBlock < iLock && iLock < iReq, 'block check precedes lock and request')
  assert.match(PART, /:disabled="!ready \|\| busyOther \|\| !!saveBlock"/)
})

test('P0-2: every record open clears previous car-type options before applying its own cascade', () => {
  const init = bodyOf(PART, /const initData = \(data\) => \{/)
  const iClear = init.indexOf('mcSeriesModelTypes.value = []')
  const iApply = init.indexOf('applyCascade(')
  assert.ok(iClear > -1 && iClear < iApply)
  assert.doesNotMatch(init, /if \(!data\.categoryId\) mcSeriesModelTypes\.value = \[\]/, 'clear must not be limited to create mode')
  const closed = bodyOf(PART, /const onClosed = \(\) => \{/)
  assert.match(closed, /mcSeriesModelTypes\.value = \[\]/)
})

test('P0-3: retry keeps the error/blocked state until the reload finishes', async () => {
  const body = bodyOf(PART, /const retryCascade = async \(\) => \{/)
  const log = []
  const scope = {
    retrying: { value: false },
    ctx: { seq: 3 },
    loadCategories: async () => { log.push('load:' + scope.retrying.value) },
    applyCascade: async () => { log.push('apply:' + scope.retrying.value) },
  }
  await runIn(body)(scope)
  assert.deepEqual(log, ['load:true', 'apply:true'])
  assert.equal(scope.retrying.value, false)
})

test('P2-1: reloading categories rebuilds the id map (no stale categories)', () => {
  const body = bodyOf(PART, /const loadCategories = \(\) => \{/)
  assert.match(body, /for \(const k of Object\.keys\(partCategoryMap\)\) delete partCategoryMap\[k\]/)
})

// ---------------- index.vue ----------------
const makeDelScope = (over = {}) => {
  const locks = new Map()
  const scope = {
    tryLock: (k) => (locks.has(k) ? false : (locks.set(k, 1), true)),
    release: (k) => { locks.delete(k) },
    isLockedNow: (k) => locks.has(k),
    deletedIds: new Set(),
    busyMessage: () => 'busy',
    ElMessage: Object.assign(() => {}, { success: () => {} }),
    tableData: { value: [{ id: 1 }, { id: 2 }] },
    paging: { curPage: 1, total: 12, pageSize: 10 },
    lastOk: { curPage: 1, pageSize: 10 },
    totalStamp: 0,
    listSeq: 5,
    loading: { value: true },
    deleting: {},
    removing: {},
    rf: { shake: () => {} },
    errText: () => '',
    nextTick: async () => {},
    focusRowAct: () => true,
    restoreFocusToAdd: () => {},
    prefersReduce: () => true,
    listError: { value: '' },
    updatePart: async () => ({}),
    getListCalls: 0,
    getList: async () => { scope.getListCalls++; return true },
    sleep: async () => {},
    ...over,
  }
  return scope
}
const delBody = bodyOf(INDEX, /const delPart = async \(m\) => \{/)
const runDel = (scope, m) => runIn(delBody, ['m'])(scope, m)

test('P0-4: after delete succeeds, lock and deleting stay on through the fade-out; status toggle is refused', async () => {
  const seen = {}
  const scope = makeDelScope()
  scope.sleep = async () => {
    seen.locked = scope.isLockedNow(1)
    seen.deleting = !!scope.deleting[1]
    seen.removing = !!scope.removing[1]
    seen.deleted = scope.deletedIds.has(1)
  }
  await runDel(scope, { id: 1, partName: 'A' })
  assert.deepEqual(seen, { locked: true, deleting: true, removing: true, deleted: true })
  assert.equal(scope.isLockedNow(1), false, 'released only after local removal')
  assert.deepEqual(scope.tableData.value.map(x => x.id), [2])

  // status toggle on a deleted row never sends a request
  const stBody = bodyOf(INDEX, /const beforeStatusChange = \(row\) => \{/)
  let sent = 0
  const st = { ...scope, switching: {}, updatePart: async () => { sent++; return {} }, tryLock: () => true }
  for (const flags of [{ deleting: { 1: true } }, { removing: { 1: true } }, {}]) {
    const r = await runIn(stBody, ['row'])({ ...st, deleting: {}, removing: {}, ...flags }, { id: 1, status: true })
    assert.equal(r, false)
  }
  assert.equal(sent, 0)
})

test('P1-2: delete invalidates in-flight list requests and does not double-decrement total', async () => {
  // a) no newer list result during the fade-out -> total - 1 once
  const a = makeDelScope()
  await runDel(a, { id: 1 })
  assert.equal(a.listSeq, 6, 'older in-flight list responses are invalidated')
  assert.equal(a.paging.total, 11)
  // b) a concurrent filter landed during the fade-out (it already reflects the deletion) -> no extra decrement
  const b = makeDelScope()
  b.sleep = async () => { b.totalStamp++; b.paging.total = 11; b.tableData.value = [{ id: 2 }] }
  await runDel(b, { id: 1 })
  assert.equal(b.paging.total, 11)
  // c) second delete of the same id is ignored
  const before = a.getListCalls
  await runDel(a, { id: 1 })
  assert.equal(a.getListCalls, before)
})

test('P1-2: deleting the last row of a later page moves to the previous page before refreshing', async () => {
  const s = makeDelScope({ tableData: { value: [{ id: 111 }] }, paging: { curPage: 2, total: 11, pageSize: 10 }, lastOk: { curPage: 2, pageSize: 10 } })
  s.getList = async () => { s.getListCalls++; return false }
  await runDel(s, { id: 111, partName: 'X' })
  assert.equal(s.paging.curPage, 1)
  assert.equal(s.paging.total, 10)
  assert.equal(s.lastOk.curPage, 1, 'a failed refresh will not roll back to the emptied page')
  assert.equal(s.getListCalls, 1)
  assert.match(s.listError.value, /已删除「X」，但列表刷新失败/)
})

test('P1-1: a failed list request rolls page number and page size back to the last successful ones', async () => {
  const body = bodyOf(INDEX, /const getList = async \(\) => \{/)
  const scope = {
    refreshAppliedFilters: () => [],
    firstLoad: { value: false },
    appliedFilters: { value: [] },
    searchForm: {},
    paging: { curPage: 3, pageSize: 50, total: 25 },
    lastOk: { curPage: 1, pageSize: 10 },
    totalStamp: 0,
    listSeq: 0,
    loading: { value: false },
    tableData: { value: [{ id: 1 }] },
    listError: { value: '' },
    listRetry: null,
    errText: () => 'x',
    pageQueryPart: async () => { throw new Error('500') },
  }
  scope.getList = () => {}
  const r = await runIn(body)(scope)
  assert.equal(r, false)
  assert.equal(scope.paging.curPage, 1)
  assert.equal(scope.paging.pageSize, 10)
  assert.equal(scope.paging.total, 25, 'total unchanged with the old rows')
  assert.deepEqual(scope.tableData.value, [{ id: 1 }])
  // success updates the rollback point
  scope.pageQueryPart = async () => ({ data: { list: [{ id: 9 }], total: '30' } })
  scope.paging.curPage = 2
  assert.equal(await runIn(body)(scope), true)
  assert.deepEqual(scope.lastOk, { curPage: 2, pageSize: 10 })
  assert.equal(scope.totalStamp, 1)
})
