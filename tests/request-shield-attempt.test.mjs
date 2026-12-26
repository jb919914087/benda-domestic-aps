// 事项168 shield 第 3 次修复 R2-P1-1（Dot R-1226-14 / R-1226-19）：
// - 每次 attempt 独立身份，在适配器边界按真实 resolve / reject / abort / axios timeout 结算；
// - 同一 config 被复用时，旧 attempt 晚到的响应不得结算新 attempt；
// - 看门狗只做诊断（标记“长时间未返回”），绝不强制结算、不清在途请求；timeout: 0 不被兜底解锁；
// - 无法归属的异常不盲减。
import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const S = (globalThis.__apsAttemptMock = { pending: 0, shield: 0, stuck: 0, pendingHistory: [], shieldHistory: [], stuckHistory: [], defers: [] })
const mocks = {
  'mock:auth': 'export const getToken = () => null',
  'mock:utils': `export const getDebugId = () => null
    export const getTokenFromUrl = () => null
    export const getUrlParam = () => null`,
  'mock:store': `export const useAppStore = () => ({
      indms: true,
      setPending(n) { globalThis.__apsAttemptMock.pending = n; globalThis.__apsAttemptMock.pendingHistory.push(n) },
      setShieldPending(n) { globalThis.__apsAttemptMock.shield = n; globalThis.__apsAttemptMock.shieldHistory.push(n) },
      setShieldStuck(n) { globalThis.__apsAttemptMock.stuck = n; globalThis.__apsAttemptMock.stuckHistory.push(n) },
    })`,
  'mock:axios': `
    const base = (cfg) => new Promise((resolve, reject) => globalThis.__apsAttemptMock.defers.push({ cfg, resolve, reject }))
    const axios = {
      defaults: { headers: {}, adapter: ['xhr'] },
      getAdapter: () => base,
      create() {
        const inst = { defaults: { adapter: undefined }, interceptors: {
          request: { use(ok, err) { globalThis.__apsAttemptMock.reqOk = ok; globalThis.__apsAttemptMock.reqErr = err } },
          response: { use(ok, err) { globalThis.__apsAttemptMock.resOk = ok; globalThis.__apsAttemptMock.resErr = err } } } }
        globalThis.__apsAttemptMock.instance = inst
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
const flush = () => new Promise(r => setImmediate(r))

// 模拟 axios 真实流水线：请求拦截器 -> 适配器 -> 响应拦截器（成功或失败）
const send = (config) => {
  const cfg = S.reqOk(config)
  const p = adapter(cfg).then(
    (res) => S.resOk({ ...res, config: cfg, request: res.request || {} }),
    (err) => S.resErr(err),
  )
  return { cfg, p, attemptIndex: S.defers.length - 1 }
}
const reset = () => { S.pendingHistory = []; S.shieldHistory = []; S.stuckHistory = []; S.defers = [] }

test('watchdog never force-settles: an unanswered write keeps the lock past timeout + 10s and is only marked stuck', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    reset()
    const a = send({ headers: {}, url: '/co/coAudit', method: 'post', timeout: 5000 })
    a.p.catch(() => {})
    assert.equal(S.shield, 1)
    mock.timers.tick(5000 + 10000 + 1)
    assert.equal(S.shield, 1, 'still locked: the write may already have run on the server')
    assert.equal(S.pending, 1, 'progress line still on')
    assert.equal(S.stuck, 1, 'diagnostic: marked as not returning')
    S.defers[a.attemptIndex].resolve({ data: { code: '1' }, status: 200 })
    await a.p; await flush()
    assert.equal(S.shield, 0)
    assert.equal(S.pending, 0)
    assert.equal(S.stuck, 0, 'diagnostic cleared once really settled')
  } finally {
    mock.timers.reset()
  }
})

test('timeout: 0 (never times out in axios) is not unlocked by a fallback 10 min + 10 s timer', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    reset()
    const a = send({ headers: {}, url: '/po/poPrintFaceOrder', method: 'get', timeout: 0 })
    a.p.catch(() => {})
    mock.timers.tick(610000 + 1)
    assert.equal(S.shield, 1, 'timeout 0 request still in flight -> still locked')
    S.defers[a.attemptIndex].resolve({ data: { code: '1' }, status: 200 })
    await a.p; await flush()
    assert.equal(S.shield, 0)
  } finally {
    mock.timers.reset()
  }
})

test('reused config: a late response of the old attempt does not settle the new attempt', async () => {
  reset()
  const shared = { headers: {}, url: '/part/updateParts', method: 'post' }
  const first = send(shared)
  const second = send(shared) // the same config object sent again while the first is still in flight
  assert.equal(S.shield, 2, 'two attempts, two slots')
  S.defers[first.attemptIndex].resolve({ data: { code: '1' }, status: 200 })
  await first.p; await flush()
  assert.equal(S.shield, 1, 'only the first attempt settled; the second is still locked')
  S.defers[second.attemptIndex].reject(Object.assign(new Error('Network Error'), { config: shared }))
  await second.p.catch(() => {}); await flush()
  assert.equal(S.shield, 0)
  assert.equal(S.pending, 0)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('abort and axios timeout settle at the adapter boundary (exact attempt)', async () => {
  reset()
  const ac = new AbortController()
  const a = send({ headers: {}, url: '/a', method: 'post', signal: ac.signal })
  const b = send({ headers: {}, url: '/b', method: 'post', timeout: 1000 })
  const cancel = Object.assign(new Error('canceled'), { code: 'ERR_CANCELED', __CANCEL__: true, config: a.cfg })
  S.defers[a.attemptIndex].reject(cancel)
  await a.p.catch(() => {}); await flush()
  assert.equal(S.shield, 1)
  const tmo = Object.assign(new Error('timeout of 1000ms exceeded'), { code: 'ECONNABORTED', config: b.cfg })
  S.defers[b.attemptIndex].reject(tmo)
  await b.p.catch(() => {}); await flush()
  assert.equal(S.shield, 0)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('the response interceptor alone cannot settle an attempt that the adapter owns (no double settle)', async () => {
  reset()
  const a = send({ headers: {}, url: '/a', method: 'post' })
  const b = send({ headers: {}, url: '/b', method: 'post' })
  // stray/duplicated interceptor calls for a dispatched attempt are ignored
  S.resOk({ config: a.cfg, data: { code: '1' }, request: {} })
  assert.equal(S.shield, 2)
  S.defers[a.attemptIndex].resolve({ data: { code: '1' }, status: 200 })
  await a.p; await flush()
  assert.equal(S.shield, 1)
  S.defers[b.attemptIndex].resolve({ data: { code: '1' }, status: 200 })
  await b.p; await flush()
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('settledConfigs dead code removed (R2-P2-1)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/api/request.js'), 'utf8')
  assert.doesNotMatch(src, /settledConfigs/)
  assert.doesNotMatch(src, /setTimeout\(\(\) => stopLoading/, 'no timer may call stopLoading')
})

test('stuck diagnostic is display-only: store field with clamp, shield shows a note but stays locked', async () => {
  const { createPinia, setActivePinia } = await import('pinia')
  setActivePinia(createPinia())
  const { useAppStore } = await import(pathToFileURL(path.join(ROOT, 'src/Stores/App.js')).href)
  const s = useAppStore()
  assert.equal(s.shieldStuck, 0)
  s.setShieldStuck(1); assert.equal(s.shieldStuck, 1)
  s.setShieldStuck(-2); assert.equal(s.shieldStuck, 0)
  const shield = fs.readFileSync(path.join(ROOT, 'src/components/Aps/ApsRequestShield.vue'), 'utf8')
  assert.match(shield, /const stuck = computed\(\(\) => store\.shieldStuck > 0\)/)
  assert.match(shield, /<p v-if="stuck" class="aps-request-shield-note" role="status">/)
  assert.match(shield, /const on = computed\(\(\) => store\.shieldPending > 0\)/, 'lock still depends only on shieldPending')
})