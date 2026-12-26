// 事项168 shield 第 4 步（Dot R-1226-25 / R-1226-26）P2 与结构护栏：
// - stuck 只统计参与 legacy shield 的 attempt（R3-P2-3）；
// - 提示文案提醒刷新前后核对业务结果（R3-P2-1）；attribution 用例名不再声称看门狗解锁（R3-P2-2）；shieldGuard 文件头无重复粘贴（R3-P2-4）；
// - 拦截器不计数、请求拦截器保持同步、enterAttempt 只在 wrapAdapter 内（S1、S2、S4）。
// mock 适配器 + mock timers，走完整派发 harness（请求拦截器 -> 适配器 -> 响应拦截器）。
import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const S = (globalThis.__apsR4P2Mock = { pending: 0, shield: 0, stuck: 0, stuckHistory: [], defers: [] })
const mocks = {
  'mock:auth': 'export const getToken = () => null',
  'mock:utils': `export const getDebugId = () => null
    export const getTokenFromUrl = () => null
    export const getUrlParam = () => null`,
  'mock:store': `export const useAppStore = () => ({
      indms: true,
      setPending(n) { globalThis.__apsR4P2Mock.pending = n },
      setShieldPending(n) { globalThis.__apsR4P2Mock.shield = n },
      setShieldStuck(n) { globalThis.__apsR4P2Mock.stuck = n; globalThis.__apsR4P2Mock.stuckHistory.push(n) },
    })`,
  'mock:axios': `
    const base = (cfg) => new Promise((resolve, reject) => globalThis.__apsR4P2Mock.defers.push({ cfg, resolve, reject }))
    const axios = {
      defaults: { headers: {}, adapter: ['xhr'] },
      getAdapter: () => base,
      create() {
        const inst = { defaults: { adapter: undefined }, interceptors: {
          request: { use(ok, err) { globalThis.__apsR4P2Mock.reqOk = ok; globalThis.__apsR4P2Mock.reqErr = err } },
          response: { use(ok, err) { globalThis.__apsR4P2Mock.resOk = ok; globalThis.__apsR4P2Mock.resErr = err } } } }
        globalThis.__apsR4P2Mock.instance = inst
        return inst
      }
    }
    export default axios`,
}
module.registerHooks({
  resolve(spec, ctx, next) {
    if (spec === '@/utils/auth') return { url: 'mock:auth', shortCircuit: true }
    if (spec === '@/utils') return { url: 'mock:utils', shortCircuit: true }
    if (spec === '@/Stores/App') return { url: 'mock:store', shortCircuit: true }
    if (spec === 'axios') return { url: 'mock:axios', shortCircuit: true }
    return next(spec, ctx)
  },
  load(url, ctx, next) {
    if (url.startsWith('mock:')) return { format: 'module', source: mocks[url], shortCircuit: true }
    if (url.includes('/src/api/request.js')) {
      const source = fs.readFileSync(fileURLToPath(url), 'utf8').replace('import.meta.env.VITE_APP_BASE_API', '"/test-api"')
      return { format: 'module', source, shortCircuit: true }
    }
    return next(url, ctx)
  },
})
globalThis.ElMessage = Object.assign(() => {}, { error: () => {} })
await import(pathToFileURL(path.join(ROOT, 'src/api/request.js')).href + '?t=' + Date.now())
const adapter = S.instance.defaults.adapter

// 完整派发 harness：请求拦截器 -> 适配器（入槽）-> 响应拦截器
const send = (config) => {
  const cfg = S.reqOk(config)
  const p = adapter(cfg).then(
    (res) => S.resOk({ ...res, config: cfg, request: res.request || {} }),
    (err) => S.resErr(err),
  )
  return { cfg, p, attemptIndex: S.defers.length - 1 }
}
const resolveAt = (i) => S.defers[i].resolve({ data: { code: '1' }, status: 200 })
const spyWarn = () => {
  const orig = console.warn
  const lines = []
  console.warn = (...args) => { lines.push(args.map(String).join(' ')) }
  return { lines, restore: () => { console.warn = orig } }
}

test('stuck counts only legacy-shield attempts: a stuck apsNoShield request does not raise shieldStuck', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const warn = spyWarn()
  try {
    S.stuckHistory = []
    const n = send({ headers: {}, url: '/part/pageQueryPart', method: 'get', apsNoShield: true, timeout: 1000 })
    mock.timers.tick(1000 + 10000 + 1)
    assert.equal(S.stuck, 0, 'a stuck apsNoShield request never shows the lock note')
    assert.ok(!warn.lines.some((l) => l.includes('page lock kept')), 'no "page lock kept" warning for a request that does not lock')
    const p = send({ headers: {}, url: '/co/coAudit', method: 'post', timeout: 60000 })
    assert.equal(S.stuck, 0, 'a fresh plain request does not immediately show the note')
    resolveAt(n.attemptIndex); resolveAt(p.attemptIndex)
    await n.p; await p.p
    assert.equal(S.stuck, 0)
    assert.deepEqual(S.stuckHistory, [])
  } finally {
    warn.restore()
    mock.timers.reset()
  }
})

test('a stuck legacy request still raises shieldStuck', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const warn = spyWarn()
  try {
    S.stuckHistory = []
    const a = send({ headers: {}, url: '/co/coAudit', method: 'post', timeout: 1000 })
    assert.equal(S.shield, 1)
    mock.timers.tick(1000 + 10000 + 1)
    assert.equal(S.stuck, 1)
    assert.equal(S.shield, 1, 'still locked')
    resolveAt(a.attemptIndex)
    await a.p
    assert.equal(S.stuck, 0)
    assert.equal(S.shield, 0)
  } finally {
    warn.restore()
    mock.timers.reset()
  }
})

test('stuck note tells the user to check business results before and after refresh', () => {
  const shield = read('src/components/Aps/ApsRequestShield.vue')
  assert.ok(shield.includes('刷新前后请核对业务结果'))
  assert.ok(shield.includes('刷新也不保证请求没执行'))
})

test('attribution test titles and header no longer claim the watchdog releases the lock', () => {
  const src = read('tests/request-shield-attribution.test.mjs')
  assert.doesNotMatch(src, /released by its watchdog/)
  assert.doesNotMatch(src, /永久锁死/)
  assert.ok(src.includes('watchdog never force-settles: an unsettled slot stays locked past timeout + 10s and is only marked stuck until real settle'))
  assert.ok(src.includes('settling clears the diagnostic timer (no late stuck mark on a subsequent request)'))
})

test('shieldGuard header comment has no duplicated paste', () => {
  const src = read('src/components/Aps/shieldGuard.js')
  const header = src.slice(0, src.indexOf('*/') + 2)
  const hits = header.match(/[“"]?激活[”"]?控件的按键/g) || []
  assert.equal(hits.length, 1, 'the activation-key sentence appears exactly once in the file header')
})

test('interceptors do not count, are not async, and enterAttempt lives only in wrapAdapter', () => {
  const src = read('src/api/request.js')
  const reqStart = src.indexOf('service.interceptors.request.use(')
  const resStart = src.indexOf('service.interceptors.response.use(')
  assert.ok(reqStart > 0 && resStart > reqStart)
  const reqPart = src.slice(reqStart, resStart)
  const resPart = src.slice(resStart)
  const counting = /\b(enterAttempt|settleAttempt|startLoading|stopLoading|recount)\s*\(/
  assert.doesNotMatch(reqPart, counting, 'request interceptors do not count')
  assert.doesNotMatch(resPart, counting, 'response interceptors do not count')
  assert.doesNotMatch(reqPart, /\basync\b/, 'request interceptor stays synchronous')
  assert.doesNotMatch(reqPart, /\bawait\b/, 'request interceptor stays synchronous')
  const calls = [...src.matchAll(/\benterAttempt\s*\(/g)]
  assert.equal(calls.length, 1, 'enterAttempt is called in exactly one place')
  const wrapStart = src.indexOf('const wrapAdapter')
  const wrapEnd = src.indexOf('\n}\n', wrapStart)
  assert.ok(wrapStart > 0 && wrapEnd > wrapStart)
  assert.ok(calls[0].index > wrapStart && calls[0].index < wrapEnd, 'the only enterAttempt call is inside wrapAdapter')
  assert.match(src, /const wrappedAdapters = new WeakSet\(\)/)
})
