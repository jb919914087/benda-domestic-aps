// 事项168 R-1226-13 第 1 点：请求计数按可归因的身份（config 对象）结算，不做全局盲减；
// 整页锁屏与顶部进度线都要防提前关闭、重复结算；超期只做诊断提示，不强制解锁。
// R-1226-25：计数入口在适配器（真实派发边界），本文件经真实派发 harness（请求拦截器→适配器→响应拦截器）驱动，断言期望与原用例一致。
import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const S = (globalThis.__apsAttrMock = { pending: 0, shield: 0, pendingHistory: [], shieldHistory: [], deferredOf: new Map() })
const mocks = {
  'mock:auth': 'export const getToken = () => null',
  'mock:utils': `export const getDebugId = () => null
    export const getTokenFromUrl = () => null
    export const getUrlParam = () => null`,
  'mock:store': `export const useAppStore = () => ({
      indms: true,
      setPending(n) { globalThis.__apsAttrMock.pending = n; globalThis.__apsAttrMock.pendingHistory.push(n) },
      setShieldPending(n) { globalThis.__apsAttrMock.shield = n; globalThis.__apsAttrMock.shieldHistory.push(n) },
      setShieldStuck(n) { globalThis.__apsAttrMock.stuck = n },
    })`,
  'mock:axios': `
    // R-1226-25：受控适配器，测试决定服务器何时、以什么结果返回
    const base = (cfg) => new Promise((resolve, reject) => { globalThis.__apsAttrMock.deferredOf.set(cfg, { resolve, reject, settled: false }) })
    const axios = {
      defaults: { headers: {} },
      getAdapter: () => base,
      create() {
        const inst = { defaults: {}, interceptors: {
          request: { use(ok, err) { globalThis.__apsAttrMock.reqOk = ok; globalThis.__apsAttrMock.reqErr = err } },
          response: { use(ok, err) { globalThis.__apsAttrMock.resOk = ok; globalThis.__apsAttrMock.resErr = err } } } }
        globalThis.__apsAttrMock.instance = inst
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

const reset = () => { S.pendingHistory = []; S.shieldHistory = []; S.deferredOf.clear() }
// R-1226-25：真实派发 harness——请求拦截器 → 适配器（入槽，返回由测试控制的 Promise）→ 响应拦截器。
// deferredOf 只适用于“同一 config 不并发”的用例（S3）；flushThen 只用微任务（M3：下面看门狗用例开了 mock timers，严禁 setTimeout）。
const adapter = S.instance.defaults.adapter
const flushThen = async (fn) => { await Promise.resolve(); await Promise.resolve(); return fn() }
const dispatch = (config) => { const cfg = S.reqOk(config); adapter(cfg).catch(() => {}); return cfg }
const serverOk = (res) => {
  const d = S.deferredOf.get(res.config); if (d && !d.settled) { d.settled = true; d.resolve({ ...res }) }
  return flushThen(() => S.resOk(res))
}
const serverErr = (err) => {
  const cfg = err && (err.config || (err.response && err.response.config)) // M2：也认 err.response.config
  const d = cfg && S.deferredOf.get(cfg); if (d && !d.settled) { d.settled = true; d.reject(err) }
  return flushThen(() => S.resErr(err))
}
const plain = (url) => dispatch({ headers: {}, url, method: 'post' })
const noShield = (url) => dispatch({ headers: {}, url, method: 'get', apsNoShield: true })
const ok = (config) => serverOk({ config, data: { code: '1' }, request: {} })

test('plain request ends first: lock released, progress line keeps running for the batch-1 request', async () => {
  reset()
  const a = plain('/a'); const b = noShield('/b')
  await ok(a)
  assert.equal(S.shield, 0); assert.equal(S.pending, 1)
  await ok(b)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('noShield request ends first: page stays locked until the plain request ends', async () => {
  reset()
  const a = plain('/a'); const b = noShield('/b')
  await ok(b)
  assert.equal(S.shield, 1); assert.equal(S.pending, 1)
  await ok(a)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('unknown error (no config anywhere) decrements nothing: neither lock nor progress line close early', async () => {
  reset()
  const a = plain('/a'); const b = noShield('/b')
  await assert.rejects(() => S.resErr({ message: 'timeout' }))
  await assert.rejects(() => S.resErr(new Error('boom')))
  await assert.rejects(() => S.reqErr(new Error('interceptor')))
  assert.equal(S.pending, 2); assert.equal(S.shield, 1)
  assert.deepEqual(S.pendingHistory, [1, 2]); assert.deepEqual(S.shieldHistory, [1])
  await ok(a); await ok(b)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('an error carrying the config only on response is attributed to that request', async () => {
  reset()
  const a = plain('/a'); const b = plain('/b')
  await assert.rejects(() => serverErr({ message: 'Request failed with status code 500', response: { status: 500, config: a } }))
  assert.equal(S.shield, 1, 'only a was released')
  await ok(b)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('the same request failing repeatedly is settled once', async () => {
  reset()
  const a = plain('/a'); const b = plain('/b')
  for (let i = 0; i < 3; i++) await assert.rejects(() => serverErr({ config: a, message: 'Network Error' }))
  await assert.rejects(() => S.reqErr({ config: a }))
  await ok(a)
  assert.equal(S.shield, 1); assert.equal(S.pending, 1)
  await ok(b)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

// R-1226-25：在新架构下，重入请求拦截器本身不入槽，只有适配器调用入槽；重试是一次新的适配器调用，计为新的 attempt。
test('re-entering the request interceptor with an in-flight config does not double count; a retried config counts again', async () => {
  reset()
  const a = plain('/a')
  S.reqOk(a) // 只重入拦截器，不派发
  assert.equal(S.shield, 1); assert.equal(S.pending, 1)
  await ok(a)
  dispatch(a) // 重试：同一个 config 对象重新发出（新的适配器调用）
  assert.equal(S.shield, 1)
  await ok(a)
  assert.deepEqual(S.shieldHistory, [1, 0, 1, 0])
})

// 第 3 次修复：Dot R-1226-14 #1 否决“看门狗强制结算”。本用例原断言“timeout+10s 时被看门狗释放”，
// 与已批准决策相反，改为断言相反（更严）的行为：看门狗只标记“长时间未返回”，锁屏与进度线保持到真实结算。
// R3-P2-2：用例名随之更正（断言不变）。
test('watchdog never force-settles: an unsettled slot stays locked past timeout + 10s and is only marked stuck until real settle', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    reset()
    const lost = dispatch({ headers: {}, url: '/lost', method: 'post', timeout: 1000 })
    const other = noShield('/other')
    assert.equal(S.shield, 1)
    mock.timers.tick(1000 + 9999)
    assert.equal(S.shield, 1, 'not before timeout + 10s')
    assert.notEqual(S.stuck, 1, 'not marked before timeout + 10s')
    mock.timers.tick(1)
    assert.equal(S.shield, 1, 'R-1226-14: the watchdog never force-settles; the page stays locked')
    assert.equal(S.stuck, 1, 'R-1226-14: only marked as not returning (diagnostic)')
    assert.equal(S.pending, 2, 'progress line not closed by the watchdog either')
    await ok(other)
    await ok(lost) // the real settle releases it
    assert.equal(S.stuck, 0)
    assert.deepEqual(S.shieldHistory, [1, 0])
    assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  } finally {
    mock.timers.reset()
  }
})

test('settling clears the diagnostic timer (no late stuck mark on a subsequent request)', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    reset()
    const a = dispatch({ headers: {}, url: '/a', method: 'post', timeout: 1000 })
    await ok(a)
    const b = dispatch({ headers: {}, url: '/b', method: 'post', timeout: 60000 })
    mock.timers.tick(11000) // a's watchdog would have fired here if it were still armed
    assert.equal(S.shield, 1, 'b is still locked')
    assert.notEqual(S.stuck, 1, 'a settled, so it is not reported as stuck')
    await ok(b)
    assert.deepEqual(S.shieldHistory, [1, 0, 1, 0])
  } finally {
    mock.timers.reset()
  }
})

