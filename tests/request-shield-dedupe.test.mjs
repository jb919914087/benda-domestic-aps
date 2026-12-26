// 事项168 QA0930 P0-1 / R-1226-01：
// - request.js 默认不合并任何写请求（独立的相同写请求必须真的发两次）；只有 config.dedupe === true 才合并，且不跨身份、不合并带取消信号的请求。
// - 第一批以外页面保留旧锁屏语义：普通请求在途时 shieldPending > 0；第一批调用点 apsNoShield: true 不锁屏；silentLoading 两者都不计。
// - 第一批配件三页的“真实连点只发一次”由 useOpLock 保证。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const S = (globalThis.__apsShieldMock = { calls: [], pending: 0, shield: 0, shieldHistory: [], defers: [] })
const mocks = {
  'mock:auth': 'export const getToken = () => null',
  'mock:utils': `export const getDebugId = () => null
    export const getTokenFromUrl = () => null
    export const getUrlParam = () => null`,
  'mock:store': `export const useAppStore = () => ({
      indms: true,
      setPending(n) { globalThis.__apsShieldMock.pending = n },
      setShieldPending(n) {
        if (globalThis.__apsShieldMock.shieldThrows) throw new Error('store not ready')
        globalThis.__apsShieldMock.shield = n; globalThis.__apsShieldMock.shieldHistory.push(n)
      },
    })`,
  'mock:axios': `
    const base = (cfg) => {
      globalThis.__apsShieldMock.calls.push(cfg)
      return new Promise((resolve, reject) => globalThis.__apsShieldMock.defers.push({ cfg, resolve, reject }))
    }
    const axios = {
      defaults: { headers: {}, adapter: ['xhr'] },
      getAdapter: () => base,
      create() {
        const inst = { defaults: { adapter: undefined }, interceptors: {
          request: { use(ok, err) { globalThis.__apsShieldMock.reqOk = ok; globalThis.__apsShieldMock.reqErr = err } },
          response: { use(ok, err) { globalThis.__apsShieldMock.resOk = ok; globalThis.__apsShieldMock.resErr = err } } } }
        globalThis.__apsShieldMock.instance = inst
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
const flush = () => new Promise(r => setTimeout(r, 0))
const settleAll = () => { for (const d of S.defers.splice(0)) d.resolve({ data: '{"code":"1"}', status: 200, config: d.cfg }) }

test('default: two independent identical POSTs are both sent (no global merge)', async () => {
  S.calls = []
  const mk = () => ({ method: 'post', url: '/partLabel/print', data: '{"partIdList":[1]}', headers: { token: 'A' } })
  const p = [adapter(mk()), adapter(mk())]
  await flush()
  assert.equal(S.calls.length, 2, 'each independent business action must reach the server')
  settleAll()
  const r = await Promise.all(p)
  assert.equal(r.length, 2)
})

test('opt-in dedupe merges only same identity / same responseType / no AbortSignal', async () => {
  S.calls = []
  const mk = (token, extra = {}) => ({ method: 'post', url: '/x', data: '{}', headers: { token }, dedupe: true, ...extra })
  const a = [adapter(mk('A')), adapter(mk('A'))]
  await flush()
  assert.equal(S.calls.length, 1, 'opted-in identical request with same token is merged')
  settleAll(); await Promise.all(a)
  const b = [adapter(mk('A')), adapter(mk('B'))]
  await flush()
  assert.equal(S.calls.length, 3, 'different token must not share a response')
  const c = [adapter(mk('A', { responseType: 'blob' })), adapter(mk('A', { responseType: 'json' }))]
  await flush()
  assert.equal(S.calls.length, 5, 'different responseType must not be merged')
  const ac1 = new AbortController(); const ac2 = new AbortController()
  const d = [adapter(mk('A', { signal: ac1.signal })), adapter(mk('A', { signal: ac2.signal }))]
  await flush()
  assert.equal(S.calls.length, 7, 'requests carrying an AbortSignal are never merged')
  // 每个请求拿到的是发给它自己的身份的响应
  for (const x of S.defers) x.resolve({ data: x.cfg.headers.token, status: 200, config: x.cfg })
  S.defers.length = 0
  const rb = await Promise.all(b)
  assert.equal(rb[0].data, 'A')
  assert.equal(rb[1].data, 'B')
  await Promise.all([...c, ...d])
})

test('shield: plain requests lock the page (old mask semantics); apsNoShield and silentLoading do not', async () => {
  S.shield = 0; S.shieldHistory = []
  const c1 = S.reqOk({ headers: {}, url: '/co/coAudit', method: 'get' })
  assert.equal(S.shield, 1, 'legacy request in flight -> page locked')
  const cNo = S.reqOk({ headers: {}, url: '/part/pageQueryPart', method: 'get', apsNoShield: true })
  assert.equal(S.shield, 1, 'batch-1 request does not add to the lock')
  assert.equal(S.pending, 2, 'but still counted for the top progress line')
  const cSilent = S.reqOk({ headers: {}, url: '/s', silentLoading: true })
  assert.equal(S.shield, 1)
  S.resOk({ config: cNo, data: { code: '1' }, request: {} })
  assert.equal(S.shield, 1, 'finishing a batch-1 request must not unlock a legacy request')
  S.resOk({ config: cSilent, data: { code: '1' }, request: {} })
  assert.equal(S.shield, 1)
  await assert.rejects(() => S.resErr({ config: c1, message: 'Network Error' }))
  assert.equal(S.shield, 0, 'unlocked once the legacy request settles')
  await assert.rejects(() => S.resErr({ config: c1, message: 'Network Error' }))
  assert.equal(S.shield, 0, 'duplicate settle does not go negative')
  await assert.rejects(() => S.resErr({ message: 'timeout' }))
  assert.equal(S.shield, 0)
  assert.ok(S.shieldHistory.every(n => n >= 0))
})

test('useOpLock: a second action on the same entity is refused until the first releases', async () => {
  const lock = await import(pathToFileURL(path.join(ROOT, 'src/components/Aps/useOpLock.js')).href)
  assert.equal(lock.tryLock(101, 'save'), true)
  assert.equal(lock.tryLock(101, 'status'), false, 'rapid second click / other op on the same part is refused')
  assert.equal(lock.lockedBy(101), 'save')
  assert.equal(lock.tryLock(102, 'save'), true, 'other parts are independent')
  lock.release(101, true)
  assert.equal(lock.isLocked(101), false)
  assert.equal(lock.tryLock(101, 'delete'), true)
  lock.release(101, true); lock.release(102, false)
})

// 审核 a3d656a P1-1：无 config 的异常（超时/取消/拦截器错误）只在不知道属于谁的情况下发生，
// 不能把仍在途的普通请求的整页锁定提前解除。
test('P1-1: a config-less error during plain + apsNoShield concurrency does not unlock the page early', async () => {
  S.shield = 0; S.shieldHistory = []; S.pending = 0
  const cLegacy = S.reqOk({ headers: {}, url: '/part/updateParts', method: 'post' })
  const cNo = S.reqOk({ headers: {}, url: '/part/pageQueryPart', method: 'get', apsNoShield: true })
  assert.equal(S.shield, 1)
  assert.equal(S.pending, 2)
  // R-1226-13：无法归因的异常不扣减任何计数——既不提前解除整页锁屏，也不提前关闭顶部进度线
  await assert.rejects(() => S.resErr({ message: 'timeout of 600000ms exceeded' }))
  assert.equal(S.pending, 2, 'progress line not closed early by an unattributable error')
  assert.equal(S.shield, 1, 'legacy request still in flight -> page must stay locked')
  await assert.rejects(() => S.reqErr(new Error('interceptor failure')))
  assert.equal(S.pending, 2)
  assert.equal(S.shield, 1)
  assert.deepEqual(S.shieldHistory, [1], 'nothing written for unattributable errors')
  // 各自按身份结算：noShield 先结束不解屏，普通请求结束才解屏
  S.resOk({ config: cNo, data: { code: '1' }, request: {} })
  assert.equal(S.pending, 1)
  assert.equal(S.shield, 1)
  S.resOk({ config: cLegacy, data: { code: '1' }, request: {} })
  assert.equal(S.pending, 0)
  assert.equal(S.shield, 0)
  // 同一请求重复结算不会让计数变负或再次写入
  const before = S.shieldHistory.length
  S.resOk({ config: cLegacy, data: { code: '1' }, request: {} })
  await assert.rejects(() => S.resErr({ config: cNo, message: 'Network Error' }))
  assert.equal(S.shield, 0)
  assert.equal(S.pending, 0)
  assert.equal(S.shieldHistory.length, before, 'no extra setShieldPending writes after settling to 0')
  assert.deepEqual(S.shieldHistory, [1, 0])
})
// ---------- 审核 a3d656a P1-2：锁屏功能级覆盖（清单第 1-6 项） ----------
const fresh = () => { S.shield = 0; S.shieldHistory = []; S.pending = 0; S.shieldThrows = false }
const ok = (config) => S.resOk({ config, data: { code: '1', message: 'ok' }, request: {} })

test('P1-2 #1: concurrent plain requests share one lock until the last settles (exact trajectory, success and failure)', async () => {
  fresh()
  const c1 = S.reqOk({ headers: {}, url: '/a', method: 'post' })
  const c2 = S.reqOk({ headers: {}, url: '/b', method: 'post' })
  assert.equal(S.shield, 2)
  ok(c1)
  assert.equal(S.shield, 1, 'first one done -> still locked')
  await assert.rejects(() => S.resErr({ config: c1, message: 'Network Error' }))
  assert.equal(S.shield, 1, 'duplicate settle of c1 does not unlock c2')
  await assert.rejects(() => S.resErr({ config: c2, message: 'Network Error' }))
  assert.equal(S.shield, 0)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
  // success path
  fresh()
  const d1 = S.reqOk({ headers: {}, url: '/a', method: 'post' })
  const d2 = S.reqOk({ headers: {}, url: '/b', method: 'post' })
  ok(d2); ok(d1)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('P1-2 #2: a plain request finishing before an apsNoShield one unlocks at once while the progress line stays', () => {
  fresh()
  const cLegacy = S.reqOk({ headers: {}, url: '/co/coAudit', method: 'get' })
  const cNo = S.reqOk({ headers: {}, url: '/part/pageQueryPart', method: 'get', apsNoShield: true })
  ok(cLegacy)
  assert.equal(S.shield, 0)
  assert.equal(S.pending, 1, 'top progress still running for the batch-1 request')
  ok(cNo)
  assert.equal(S.pending, 0)
  assert.deepEqual(S.shieldHistory, [1, 0], 'settling the apsNoShield request writes nothing to the lock')
})

test('P1-2 #3: reqErr with a config releases exactly that request; config-less reqErr is a no-op when idle', async () => {
  fresh()
  await assert.rejects(() => S.reqErr(new Error('idle failure')))
  assert.deepEqual(S.shieldHistory, [], 'idle config-less error writes nothing')
  const c1 = S.reqOk({ headers: {}, url: '/a', method: 'post' })
  const c2 = S.reqOk({ headers: {}, url: '/b', method: 'post' })
  await assert.rejects(() => S.reqErr({ config: c1 }))
  assert.equal(S.shield, 1)
  await assert.rejects(() => S.reqErr({ config: c1 }))
  assert.equal(S.shield, 1, 'duplicate')
  ok(c2)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('P1-2 #4: the lock is released on success, business error, 401, blob responses and network errors', async () => {
  const cases = [
    ['ok', (c) => S.resOk({ config: c, data: { code: '1' }, request: {} })],
    ['business error', (c) => assert.rejects(() => S.resOk({ config: c, data: { code: '0', message: 'x' }, request: {} }))],
    ['401', (c) => assert.rejects(() => S.resOk({ config: c, data: { code: '401', message: 'expired' }, request: {} }))],
    ['blob', (c) => S.resOk({ config: c, data: new Uint8Array(1), request: { responseType: 'blob' } })],
    ['arraybuffer', (c) => S.resOk({ config: c, data: new Uint8Array(1), request: { responseType: 'arraybuffer' } })],
    ['network', (c) => assert.rejects(() => S.resErr({ config: c, message: 'Network Error' }))],
    ['timeout', (c) => assert.rejects(() => S.resErr({ config: c, message: 'timeout of 1ms exceeded' }))],
  ]
  for (const [name, settle] of cases) {
    fresh()
    const c = S.reqOk({ headers: {}, url: '/x/' + name, method: 'post' })
    assert.equal(S.shield, 1, name + ': locked')
    await settle(c)
    assert.equal(S.shield, 0, name + ': unlocked')
    assert.equal(S.pending, 0, name + ': progress done')
    assert.deepEqual(S.shieldHistory, [1, 0], name + ': exact trajectory')
  }
})

test('P1-2 #5: standalone apsNoShield and standalone silentLoading never touch the lock (ok and error)', async () => {
  fresh()
  const a = S.reqOk({ headers: {}, url: '/n1', apsNoShield: true })
  assert.equal(S.pending, 1)
  ok(a)
  const b = S.reqOk({ headers: {}, url: '/n2', apsNoShield: true })
  await assert.rejects(() => S.resErr({ config: b, message: 'Network Error' }))
  assert.equal(S.pending, 0)
  const s1 = S.reqOk({ headers: {}, url: '/s1', silentLoading: true })
  assert.equal(S.pending, 0, 'silent is not counted')
  ok(s1)
  const s2 = S.reqOk({ headers: {}, url: '/s2', silentLoading: true })
  await assert.rejects(() => S.resErr({ config: s2, message: 'Network Error' }))
  assert.equal(S.shield, 0)
  assert.deepEqual(S.shieldHistory, [])
})

test('P1-2 #6: setShieldPending throwing (store not ready) neither breaks the request nor leaks the lock count', async () => {
  fresh()
  S.shieldThrows = true
  const cThrow = S.reqOk({ headers: {}, url: '/t', method: 'post' })
  assert.ok(cThrow, 'request still goes out')
  S.shieldThrows = false
  await assert.rejects(() => S.resErr({ config: cThrow, message: 'Network Error' }))
  assert.equal(S.shield, 0)
  const lenAfterFirst = S.shieldHistory.length
  await assert.rejects(() => S.resErr({ config: cThrow, message: 'Network Error' }))
  assert.equal(S.shieldHistory.length, lenAfterFirst, 'second settle of the same config is a no-op')
  const cNext = S.reqOk({ headers: {}, url: '/next', method: 'post' })
  assert.equal(S.shield, 1, 'count did not leak to 2')
  ok(cNext)
  assert.equal(S.shield, 0)
  assert.deepEqual(S.shieldHistory, [0, 1, 0])
})