import test from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const readRepoFile = (relPath) =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8')

// Shared mutable mock state used by module load hooks for real src/ modules
const mockState = {
  brand: null,
  brandsApiResult: [],
  permissions: null,
  token: null,
  tokenFromUrl: null,
  urlParams: {},
  debugId: null,
  indms: false,
  loadingOpenCalls: 0,
  loadingCloseCalls: 0,
  loadingOpenThrows: false,
  pending: 0,
  pendingHistory: [],
  pendingThrows: false,
  shield: 0,
  shieldHistory: [],
  messages: [],
  axiosConfig: null,
  requestInterceptor: null,
  requestErrorInterceptor: null,
  responseInterceptor: null,
  responseErrorInterceptor: null,
  // R-1226-25：受控适配器登记的 deferred（config -> {resolve, reject, settled}）
  deferred: new Map(),
  instance: null,
}

const mockModules = {
  'mock:auth': `
    export const getBrand = () => globalThis.__apsMock.brand
    export const permissions = () => globalThis.__apsMock.permissions
    export const getToken = () => globalThis.__apsMock.token
  `,
  'mock:brand-api': `
    export const getBrands = () => Promise.resolve({ data: globalThis.__apsMock.brandsApiResult })
  `,
  'mock:utils': `
    export const getDebugId = () => globalThis.__apsMock.debugId
    export const getTokenFromUrl = () => globalThis.__apsMock.tokenFromUrl
    export const getUrlParam = (name) => globalThis.__apsMock.urlParams[name] ?? null
  `,
  'mock:store': `
    export const useAppStore = () => ({
      indms: globalThis.__apsMock.indms,
      get pending() { return globalThis.__apsMock.pending },
      setPending(n) {
        if (globalThis.__apsMock.pendingThrows) throw new Error('store not ready')
        globalThis.__apsMock.pending = n
        globalThis.__apsMock.pendingHistory.push(n)
      },
      // 审核 a3d656a P2-2：e67b4ae 之后 request.js 会同步整页锁屏计数，mock 必须提供，不能靠 try/catch 吞掉 TypeError
      setShieldPending(n) {
        globalThis.__apsMock.shield = n
        globalThis.__apsMock.shieldHistory.push(n)
      },
    })
  `,
  'mock:axios': `
    const axios = {
      defaults: { headers: {} },
      // R-1226-25：受控适配器 harness，测试决定服务器何时、以什么结果返回
      getAdapter: () => (cfg) => new Promise((resolve, reject) => { globalThis.__apsMock.deferred.set(cfg, { resolve, reject, settled: false }) }),
      create(cfg) {
        globalThis.__apsMock.axiosConfig = cfg
        const inst = {
          defaults: {},
          interceptors: {
            request: {
              use(ok, err) {
                globalThis.__apsMock.requestInterceptor = ok
                globalThis.__apsMock.requestErrorInterceptor = err
              }
            },
            response: {
              use(ok, err) {
                globalThis.__apsMock.responseInterceptor = ok
                globalThis.__apsMock.responseErrorInterceptor = err
              }
            }
          }
        }
        globalThis.__apsMock.instance = inst
        return inst
      }
    }
    export default axios
  `,
}

globalThis.__apsMock = mockState

if (!globalThis.__apsHooksRegistered) {
  module.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === '@/utils/auth.js' || specifier === '@/utils/auth') {
        return { url: 'mock:auth', shortCircuit: true }
      }
      if (specifier === '@/api/brand.js') {
        return { url: 'mock:brand-api', shortCircuit: true }
      }
      if (specifier === '@/utils') {
        return { url: 'mock:utils', shortCircuit: true }
      }
      if (specifier === '@/Stores/App') {
        return { url: 'mock:store', shortCircuit: true }
      }
      if (specifier === 'axios') {
        return { url: 'mock:axios', shortCircuit: true }
      }
      return nextResolve(specifier, context)
    },
    load(url, context, nextLoad) {
      if (url.startsWith('mock:')) {
        return { format: 'module', source: mockModules[url], shortCircuit: true }
      }
      if (url.includes('/src/api/request.js')) {
        const filePath = fileURLToPath(url)
        const source = fs.readFileSync(filePath, 'utf8')
          .replace('import.meta.env.VITE_APP_BASE_API', '"/test-api"')
        return { format: 'module', source, shortCircuit: true }
      }
      return nextLoad(url, context)
    },
  })
  globalThis.__apsHooksRegistered = true
}

const importFresh = (relPath, tag) => {
  const fullPath = path.join(ROOT, relPath)
  const url = `${pathToFileURL(fullPath).href}?t=${tag}-${Date.now()}-${Math.random()}`
  return import(url)
}

const checkExactCasePath = (relPath) => {
  const parts = relPath.split('/').filter(Boolean)
  let current = ROOT
  for (const part of parts) {
    const entries = fs.readdirSync(current)
    if (!entries.includes(part)) return false
    current = path.join(current, part)
  }
  return true
}

const extractFunctionBody = (source, declPattern) => {
  const match = source.match(declPattern)
  assert.ok(match, `Could not find declaration matching ${declPattern}`)
  const start = match.index + match[0].length
  let depth = 1
  let i = start
  while (i < source.length && depth > 0) {
    if (source[i] === '{') depth++
    else if (source[i] === '}') depth--
    i++
  }
  assert.equal(depth, 0, `Unbalanced braces after ${declPattern}`)
  return source.slice(start, i - 1)
}

test('Part/index.vue imports match exact directory casing on disk (APS-IMPORT-001)', () => {
  const source = readRepoFile('src/views/Part/index.vue')
  assert.doesNotMatch(source, /@\/views\/part\//)
  const imports = [...source.matchAll(/from\s+["']@\/(views\/[^"']+)["']/g)].map(m => `src/${m[1]}`)
  assert.ok(imports.length >= 5, 'Expected view imports in Part/index.vue')
  for (const rel of imports) {
    assert.equal(checkExactCasePath(rel), true, `Case-sensitive path missing: ${rel}`)
  }
})

test('Full repo src/ imports and CSS @imports match exact git ls-files casing (P2-01)', () => {
  const repoRoot = path.resolve(__dirname, '..')
  const files = execSync('git ls-files src/', { cwd: repoRoot, encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean)
  const fileSet = new Set(files)
  const fileLower = new Map(files.map(f => [f.toLowerCase(), f]))
  const importRe = /(?:(?:import|export)\s+(?:[^'"`]+?\s+from\s+)?|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g
  const cssImportRe = /@import\s+(?:url\s*\(\s*)?['"]([^'"]+)['"]/g
  const exts = ['', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.vue', '.json', '.less', '.css', '/index.js', '/index.vue', '/index.ts']
  const mismatches = []

  const checkSpec = (file, lineNo, spec) => {
    if (!spec.startsWith('@/') && !spec.startsWith('./') && !spec.startsWith('../')) return
    const base = spec.startsWith('@/')
      ? path.posix.join('src', spec.slice(2))
      : path.posix.normalize(path.posix.join(path.posix.dirname(file), spec))
    let exact = false
    let found = null
    for (const ext of exts) {
      const cand = base + ext
      if (fileSet.has(cand)) { exact = true; break }
      if (!found && fileLower.has(cand.toLowerCase())) found = fileLower.get(cand.toLowerCase())
    }
    if (!exact && found) {
      mismatches.push(`${file}:${lineNo} imports "${spec}" (actual: "${found}")`)
    }
  }

  for (const f of files) {
    const fullPath = path.join(ROOT, f)
    if (!fs.existsSync(fullPath)) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const lines = content.split(/\r?\n/)
    if (/\.(js|mjs|cjs|ts|tsx|vue)$/.test(f)) {
      importRe.lastIndex = 0
      let m
      while ((m = importRe.exec(content)) !== null) {
        const lineNo = content.slice(0, m.index).split('\n').length
        if ((lines[lineNo - 1] || '').trim().startsWith('//')) continue
        checkSpec(f, lineNo, m[1])
      }
    }
    if (/\.(less|css|scss|vue)$/.test(f)) {
      cssImportRe.lastIndex = 0
      let m
      while ((m = cssImportRe.exec(content)) !== null) {
        const lineNo = content.slice(0, m.index).split('\n').length
        if ((lines[lineNo - 1] || '').trim().startsWith('//')) continue
        checkSpec(f, lineNo, m[1])
      }
    }
  }

  assert.deepEqual(mismatches, [], `Case-mismatched imports found:\n${mismatches.join('\n')}`)
})

test('brand.js filters brand "4" (发动机) and preserves "1"/"2"/"3" and labels (APS-BRAND-001)', async () => {
  const remoteBrands = [
    { id: 1, name: '奔达', logo: '' },
    { id: 2, name: '柠檬', logo: '' },
    { id: 3, name: '特种车', logo: '' },
    { id: 4, name: '发动机', logo: '' },
  ]
  mockState.brandsApiResult = remoteBrands

  for (const id of ['1', '2', '3', '4']) {
    mockState.brand = id
    const mod = await importFresh('src/utils/brand.js', `brand-${id}`)
    assert.deepEqual(
      mod.BRAND_OPTIONS.map(b => b.id),
      [Number(id)],
      `Sync BRAND_OPTIONS should filter to [${id}]`
    )
    // Wait for background getBrands().then(...) refresh
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(
      mod.BRAND_OPTIONS.map(b => b.id),
      [Number(id)],
      `Async refreshed BRAND_OPTIONS should filter to [${id}]`
    )
    assert.equal(mod.getBrandLabel(0), '不限制')
    assert.equal(mod.getBrandLabel(1), '奔达')
    assert.equal(mod.getBrandLabel(2), '柠檬')
    assert.equal(mod.getBrandLabel(3), '特种车')
    assert.equal(mod.getBrandLabel(4), '发动机')
    assert.equal(mod.getBrandLabel(99), '')
  }

  mockState.brand = null
  const allMod = await importFresh('src/utils/brand.js', 'brand-all')
  assert.deepEqual(allMod.BRAND_OPTIONS.map(b => b.id), [1, 2, 3, 4])
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(allMod.BRAND_OPTIONS.map(b => b.id), [1, 2, 3, 4])
})

test('Part/index.vue and PartCategory/index.vue changeBrand preserve 0 and clear empty values (APS-BRAND-002)', async () => {
  for (const file of ['src/views/Part/index.vue', 'src/views/PartCategory/index.vue']) {
    const source = readRepoFile(file)
    const body = extractFunctionBody(source, /const changeBrand\s*=\s*async\s*\(brand\)\s*=>\s*\{/)
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
    const received = []
    const searchForm = { mcSeriesModelId: 10, mcSeriesModelTypeId: 20, categoryId: 30 }
    const mcSeriesModelTypes = { value: [{ id: 1 }] }
    const partCategorys = { value: [{ id: 2 }] }
    const loadMcSeriesModels = async (b) => { received.push(b) }
    const fn = new AsyncFunction('brand', 'searchForm', 'mcSeriesModelTypes', 'partCategorys', 'loadMcSeriesModels', body)

    await fn(0, searchForm, mcSeriesModelTypes, partCategorys, loadMcSeriesModels)
    await fn('4', searchForm, mcSeriesModelTypes, partCategorys, loadMcSeriesModels)
    await fn('', searchForm, mcSeriesModelTypes, partCategorys, loadMcSeriesModels)
    await fn(null, searchForm, mcSeriesModelTypes, partCategorys, loadMcSeriesModels)
    await fn(undefined, searchForm, mcSeriesModelTypes, partCategorys, loadMcSeriesModels)

    assert.deepEqual(received, [0, '4', undefined, undefined, undefined], `${file} changeBrand mismatch`)
    assert.equal(searchForm.mcSeriesModelId, undefined)
    assert.equal(searchForm.mcSeriesModelTypeId, undefined)
    if (file === 'src/views/Part/index.vue') {
      assert.equal(searchForm.categoryId, undefined)
    }
  }
})

test('Part/index.vue changeMcSeriesModelId and reset clear categoryId', () => {
  const source = readRepoFile('src/views/Part/index.vue')

  const changeBody = extractFunctionBody(source, /const changeMcSeriesModelId\s*=\s*\(mcSeriesModelId\)\s*=>\s*\{/)
  const changeFn = new Function('mcSeriesModelId', 'searchForm', 'mcSeriesModelTypes', 'mcSeriesModelMap', changeBody)
  const form1 = { mcSeriesModelTypeId: 11, categoryId: 22 }
  const types1 = { value: [{ id: 1 }] }
  changeFn(5, form1, types1, { 5: { subList: [{ id: 9 }] } })
  assert.equal(form1.mcSeriesModelTypeId, undefined)
  assert.equal(form1.categoryId, undefined)
  assert.deepEqual(types1.value, [{ id: 9 }])

  const resetBody = extractFunctionBody(source, /const reset\s*=\s*\(\)\s*=>\s*\{/)
  const resetFn = new Function('searchRef', 'searchForm', 'mcSeriesModelTypes', 'partCategorys', 'search', resetBody)
  const form2 = { mcSeriesModelTypeId: 11, categoryId: 22 }
  const types2 = { value: [{ id: 1 }] }
  const cats2 = { value: [{ id: 3 }] }
  let searched = false
  resetFn({ value: { resetFields() {} } }, form2, types2, cats2, () => { searched = true })
  assert.equal(form2.mcSeriesModelTypeId, undefined)
  assert.equal(form2.categoryId, undefined)
  assert.deepEqual(types2.value, [])
  assert.deepEqual(cats2.value, [])
  assert.equal(searched, true)
})

test('request.js uses ref-counted loading, supports silentLoading, guards errors, checks indms on 401, and fixes timeout comment (APS-REQ-001/002)', async () => {
  const rawSource = readRepoFile('src/api/request.js')
  assert.match(rawSource, /\/\/\s*超时\s*10分钟/)
  assert.doesNotMatch(rawSource, /超时\s*60分钟/)

  mockState.loadingOpenCalls = 0
  mockState.loadingCloseCalls = 0
  mockState.loadingOpenThrows = false
  mockState.messages = []
  mockState.token = null
  mockState.tokenFromUrl = null
  mockState.urlParams = {}
  mockState.indms = false

  globalThis.ElLoading = {
    service() {
      if (mockState.loadingOpenThrows) throw new Error('loading init failed')
      mockState.loadingOpenCalls += 1
      return {
        close() {
          mockState.loadingCloseCalls += 1
        },
      }
    },
  }
  globalThis.ElMessage = Object.assign(
    (opts) => { mockState.messages.push(opts) },
    { error: (msg) => { mockState.messages.push({ type: 'error', message: msg }) } }
  )
  const origLocation = globalThis.location
  let hrefValue = 'https://aps.example.com/#/part'
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: {
      origin: 'https://aps.example.com',
      pathname: '/',
      get href() { return hrefValue },
      set href(v) { hrefValue = v },
    },
  })

  try {
    await importFresh('src/api/request.js', 'req')
    assert.equal(mockState.axiosConfig.timeout, 1000 * 60 * 10)

    const reqOk = mockState.requestInterceptor
    const reqErr = mockState.requestErrorInterceptor
    const resOk = mockState.responseInterceptor
    const resErr = mockState.responseErrorInterceptor

    // R-1226-25（Dot R-1226-26 批准，NEEDS_INDEPENDENT_REVIEW）：计数入口移到适配器（真实派发边界）。
    // 经真实派发 harness（请求拦截器→适配器→响应拦截器），只换调用方式与 await，断言期望与原用例一致。
    mockState.deferred.clear()
    const adapter = mockState.instance.defaults.adapter
    const flush = async () => { await Promise.resolve(); await Promise.resolve() } // 只用微任务（M3）
    const settle = (cfg, how, value) => {
      const d = cfg && mockState.deferred.get(cfg)
      if (d && !d.settled) { d.settled = true; d[how](value) }
    }
    const dispatch = (c) => { const cfg = reqOk(c); adapter(cfg).catch(() => {}); return cfg }
    const serverOk = async (res) => { settle(res.config, 'resolve', res); await flush(); return resOk(res) }
    const serverErr = async (err) => { const cfg = err && (err.config || (err.response && err.response.config)); settle(cfg, 'reject', err); await flush(); return resErr(err) } // M2

    // C0-2（事项168，NEEDS_INDEPENDENT_REVIEW）：全屏 ElLoading 已移除，计数改写入 useAppStore().pending。
    // 以下断言与改前一一对应：ElLoading 打开/关闭次数 → pending 计数与 setPending 历史；另断言 ElLoading 永不被调用。
    const pendingIs = (n, msg) => assert.equal(mockState.pending, n, msg)
    mockState.pending = 0
    mockState.pendingHistory = []
    mockState.pendingThrows = false
    mockState.shield = 0
    mockState.shieldHistory = []
    assert.doesNotMatch(rawSource, /ElLoading\s*\.\s*service/, 'request.js must not use the fullscreen ElLoading mask')

    // 1. Request error with nothing in flight must not throw, must reject, and must not touch the count
    await assert.rejects(() => reqErr(new Error('req fail')))
    pendingIs(0)
    assert.deepEqual(mockState.pendingHistory, [])

    // 2. Concurrent requests share one counter (single indicator) until the last settles
    const c1 = dispatch({ headers: {}, url: '/a' })
    const c2 = dispatch({ headers: {}, url: '/b' })
    const cSilent = dispatch({ headers: {}, url: '/c', silentLoading: true })
    pendingIs(2, 'two non-silent requests in flight; silentLoading is not counted')
    assert.deepEqual(mockState.pendingHistory, [1, 2])

    // Silent request completes first -> does not decrement active count
    await serverOk({ config: cSilent, data: { code: '1', message: 'ok' }, request: {} })
    pendingIs(2)
    assert.deepEqual(mockState.pendingHistory, [1, 2])

    // First active request completes -> still 1 active request
    await serverOk({ config: c1, data: { code: '1', message: 'ok' }, request: {} })
    pendingIs(1)

    // Duplicate error for already-settled c1 must not decrement c2's slot
    await assert.rejects(() => serverErr({ config: c1, message: 'Network Error' }))
    pendingIs(1)
    assert.deepEqual(mockState.pendingHistory, [1, 2, 1])

    // Last active request fails -> count returns to 0 exactly once
    await assert.rejects(() => serverErr({ config: c2, message: 'Network Error' }))
    pendingIs(0)
    assert.deepEqual(mockState.pendingHistory, [1, 2, 1, 0])

    // Extra error without config when count is 0 must not throw or go negative / re-emit
    await assert.rejects(() => resErr({ message: 'timeout' }))
    pendingIs(0)
    assert.deepEqual(mockState.pendingHistory, [1, 2, 1, 0])

    // 3. Standalone silentLoading never counts
    const cOnlySilent = dispatch({ headers: {}, url: '/silent', silentLoading: true })
    pendingIs(0)
    await serverOk({ config: cOnlySilent, data: { code: '1', message: 'ok' }, request: {} })
    pendingIs(0)
    assert.deepEqual(mockState.pendingHistory, [1, 2, 1, 0])

    // 3b. Store failure must not break the request nor leak the internal count (P2-03 equivalent)
    const cThrow = { headers: {}, url: '/throw' }
    mockState.pendingThrows = true
    assert.doesNotThrow(() => dispatch(cThrow))
    mockState.pendingThrows = false
    // Error cleanup for cThrow decrements the slot it took; count is back to 0
    await assert.rejects(() => serverErr({ config: cThrow, message: 'Network Error' }))
    pendingIs(0)
    // Second cleanup for the same config is a safe no-op
    await assert.rejects(() => serverErr({ config: cThrow, message: 'Network Error' }))
    pendingIs(0)
    // Next normal request counts 1 and returns to 0 (proves no leak)
    const cAfterThrow = dispatch({ headers: {}, url: '/after-throw' })
    pendingIs(1)
    await serverOk({ config: cAfterThrow, data: { code: '1', message: 'ok' }, request: {} })
    pendingIs(0)
    assert.deepEqual(mockState.pendingHistory.slice(-3), [0, 1, 0])
    // 审核 a3d656a P2-1：校验完整轨迹，能发现第二次 resErr(cThrow) 误写 setPending(0)（slice(-3) 发现不了）
    assert.deepEqual(mockState.pendingHistory, [1, 2, 1, 0, 0, 1, 0])
    // 整页锁屏计数轨迹（silentLoading 不计；store 的 setPending 抛错不影响锁屏计数）
    assert.deepEqual(mockState.shieldHistory, [1, 2, 1, 0, 1, 0, 1, 0])
    assert.equal(mockState.shield, 0)

    // The fullscreen mask is never opened in any of the above
    assert.equal(mockState.loadingOpenCalls, 0)
    assert.equal(mockState.loadingCloseCalls, 0)

    // 4. 401 redirect respects useAppStore().indms and url token
    mockState.indms = true
    hrefValue = 'https://aps.example.com/#/part'
    const c401Indms = dispatch({ headers: {}, url: '/401-indms' })
    await assert.rejects(() => serverOk({ config: c401Indms, data: { code: '401', message: 'expired' }, request: {} }))
    assert.equal(hrefValue, 'https://aps.example.com/#/part')

    mockState.indms = false
    mockState.urlParams = { token: 'dms-tok' }
    const c401Tok = dispatch({ headers: {}, url: '/401-tok' })
    await assert.rejects(() => serverOk({ config: c401Tok, data: { code: '401', message: 'expired' }, request: {} }))
    assert.equal(hrefValue, 'https://aps.example.com/#/part')

    mockState.indms = false
    mockState.urlParams = {}
    const c401Normal = dispatch({ headers: {}, url: '/401-normal' })
    await assert.rejects(() => serverOk({ config: c401Normal, data: { code: '401', message: 'expired' }, request: {} }))
    assert.equal(hrefValue, 'https://aps.example.com/#/login')
    // 审核 a3d656a P2-2：401 路径同样归零
    pendingIs(0)
    assert.equal(mockState.shield, 0)
  } finally {
    if (origLocation === undefined) delete globalThis.location
    else Object.defineProperty(globalThis, 'location', { configurable: true, value: origLocation })
  }
})

test('Constants.js and Login/index.vue contain no debugger statements (APS-CONST-001)', () => {
  assert.doesNotMatch(readRepoFile('src/api/Constants.js'), /\bdebugger\b/)
  assert.doesNotMatch(readRepoFile('src/views/Login/index.vue'), /\bdebugger\b/)
})

test('hasPermission performs exact boundary matching and rejects substring hits (APS-CONST-002)', async () => {
  const { hasPermission } = await importFresh('src/api/Constants.js', 'const')

  mockState.permissions = [
    'accessory:partDault:updatePartDault',
    'accessory:part:pageQueryPartCategory',
    'accessory:part:updatePartCategory',
  ]
  // Substring false positives must be rejected
  assert.equal(hasPermission('part'), false)
  assert.equal(hasPermission('accessory:part'), false)
  assert.equal(hasPermission('accessory:part:pageQueryPart'), false)
  assert.equal(hasPermission('accessory:part:updatePart'), false)
  // Exact hits must pass
  assert.equal(hasPermission('accessory:partDault:updatePartDault'), true)
  assert.equal(hasPermission('accessory:part:pageQueryPartCategory'), true)

  // Comma-separated formats (array entry and plain string)
  mockState.permissions = ['accessory:part:pageQueryPart, accessory:part:updatePartCategory']
  assert.equal(hasPermission('accessory:part:pageQueryPart'), true)
  assert.equal(hasPermission('accessory:part:updatePart'), false)

  mockState.permissions = 'service:co:coAudit,service:co:pageQueryCo'
  assert.equal(hasPermission('service:co:coAudit'), true)
  assert.equal(hasPermission('service:co:co'), false)

  // Defensive empty/invalid inputs
  mockState.permissions = null
  assert.equal(hasPermission('accessory:part:pageQueryPart'), false)
  mockState.permissions = ['accessory:part:pageQueryPart', null, 123]
  assert.equal(hasPermission(''), false)
  assert.equal(hasPermission(null), false)
  assert.equal(hasPermission('accessory:part:pageQueryPart'), true)
})

test('PartLog.vue getList safely guards missing mcSeriesModel (APS-LOG-001)', async () => {
  const source = readRepoFile('src/views/Part/PartLog.vue')
  const body = extractFunctionBody(source, /const getList\s*=\s*async\s*\(\)\s*=>\s*\{/)
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  const calls = []
  const pageQueryLabourDetail = async (params) => {
    calls.push(params)
    return { data: { list: [{ id: 1 }], total: '1' } }
  }
  const fn = new AsyncFunction('searchForm', 'part', 'paging', 'pageQueryLabourDetail', 'tableData', body)

  // Missing mcSeriesModel (PageQueryPart excludes McSeriesModel)
  const tableData1 = { value: [{ id: 99 }] }
  const paging1 = { curPage: 1, pageSize: 10, total: 5 }
  await fn({ searchKey: null }, { value: { id: 10 } }, paging1, pageQueryLabourDetail, tableData1)
  assert.equal(calls.length, 0)
  assert.deepEqual(tableData1.value, [])
  assert.equal(paging1.total, 0)

  // Undefined part
  await fn({ searchKey: null }, { value: undefined }, paging1, pageQueryLabourDetail, tableData1)
  assert.equal(calls.length, 0)

  // Present mcSeriesModel still calls API normally
  const tableData2 = { value: [] }
  const paging2 = { curPage: 1, pageSize: 10, total: 0 }
  await fn({ searchKey: 'abc' }, { value: { id: 10, mcSeriesModel: { id: 42 } } }, paging2, pageQueryLabourDetail, tableData2)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].mcSeriesModelId, 42)
  assert.deepEqual(tableData2.value, [{ id: 1 }])
  assert.equal(paging2.total, 1)
})

test('PartDaultDialog.vue retains :value aligned with locked element-plus 2.10.2 (APS-EP-001)', () => {
  const lock = JSON.parse(readRepoFile('package-lock.json'))
  assert.equal(lock.packages['node_modules/element-plus'].version, '2.10.2')
  const source = readRepoFile('src/views/PartDault/PartDaultDialog.vue')
  assert.match(source, /<el-radio\s+:value="true">启用<\/el-radio>/)
  assert.match(source, /<el-radio\s+:value="false">停用<\/el-radio>/)
})
