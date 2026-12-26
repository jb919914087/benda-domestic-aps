// 事项168 shield 第 4 步（Dot R-1226-25 路径 B / R-1226-26）：入槽只在真实派发边界（adapter 调用）发生。
// 真实 axios@1.10.0 + 真实 src/api/request.js + 本地隔离 HTTP 服务（127.0.0.1 随机端口）。
// - 派发前失败（token、DebugId、transformRequest、预取消、非法 adapter 名）不入槽、不发出、不遗留；
// - 已派发的请求在 adapter 返回时结算一次；永不返回的请求不被强制解锁；
// - 调用方自带 adapter（函数 / 名称 / 名称数组 / null / false / '' / undefined）都在派发边界计数，falsy 不绕过 service 链；
// - dedupe 只在 opt-in 时合并；silentLoading 不计数；apsNoShield 只计进度线不锁屏。
// 所有等待只用 await（真实 HTTP 往返或微任务），不用 setTimeout 驱动断言时序。
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

// ---------- 本地隔离 HTTP 服务 ----------
let hits = 0
const hitWaiters = []
const gates = new Map() // name -> { open, queue: [reply] }
const hung = []
const gateOf = (name) => {
  if (!gates.has(name)) gates.set(name, { open: false, queue: [] })
  return gates.get(name)
}
const release = (name) => {
  const g = gateOf(name)
  g.open = true
  for (const reply of g.queue.splice(0)) reply()
}
const waitHits = (n) => new Promise((resolve) => {
  if (hits >= n) resolve()
  else hitWaiters.push({ n, resolve })
})
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://local')
  req.on('data', () => {})
  req.on('end', () => {
    hits += 1
    for (const w of hitWaiters.splice(0)) {
      if (hits >= w.n) w.resolve()
      else hitWaiters.push(w)
    }
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    const reply = () => {
      if (u.pathname.endsWith('/500')) return send(500, { code: '1' })
      if (u.pathname.endsWith('/biz0')) return send(200, { code: '0', message: 'biz failed' })
      if (u.pathname.endsWith('/biz401')) return send(200, { code: '401', message: 'expired' })
      return send(200, { code: '1', message: 'ok' })
    }
    if (u.searchParams.get('hang')) { hung.push(res); return }
    const gate = u.searchParams.get('gate')
    if (gate && !gateOf(gate).open) { gateOf(gate).queue.push(reply); return }
    reply()
  })
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const BASE = 'http://127.0.0.1:' + server.address().port
after(() => {
  for (const r of hung) r.destroy()
  server.closeAllConnections()
  server.close()
})

// ---------- 只 mock auth / utils / store；axios 与 request.js 都是真实的 ----------
const S = (globalThis.__apsDispatchMock = {
  pending: 0, shield: 0, stuck: 0, pendingHistory: [], shieldHistory: [], messages: [],
  tokenThrows: null, urlTokenThrows: null, debugThrows: null,
})
const mocks = {
  'mock:auth': `export const getToken = () => { const e = globalThis.__apsDispatchMock.tokenThrows; if (e) throw e; return null }`,
  'mock:utils': `export const getDebugId = () => { const e = globalThis.__apsDispatchMock.debugThrows; if (e) throw e; return null }
    export const getTokenFromUrl = () => { const e = globalThis.__apsDispatchMock.urlTokenThrows; if (e) throw e; return null }
    export const getUrlParam = () => null`,
  'mock:store': `export const useAppStore = () => ({
      indms: true,
      setPending(n) { globalThis.__apsDispatchMock.pending = n; globalThis.__apsDispatchMock.pendingHistory.push(n) },
      setShieldPending(n) { globalThis.__apsDispatchMock.shield = n; globalThis.__apsDispatchMock.shieldHistory.push(n) },
      setShieldStuck(n) { globalThis.__apsDispatchMock.stuck = n },
    })`,
}
module.registerHooks({
  resolve(spec, ctx, next) {
    if (spec === '@/utils/auth') return { url: 'mock:auth', shortCircuit: true }
    if (spec === '@/utils') return { url: 'mock:utils', shortCircuit: true }
    if (spec === '@/Stores/App') return { url: 'mock:store', shortCircuit: true }
    return next(spec, ctx)
  },
  load(url, ctx, next) {
    if (url.startsWith('mock:')) return { format: 'module', source: mocks[url], shortCircuit: true }
    if (url.includes('/src/api/request.js')) {
      const source = fs.readFileSync(fileURLToPath(url), 'utf8').replace('import.meta.env.VITE_APP_BASE_API', JSON.stringify(BASE))
      return { format: 'module', source, shortCircuit: true }
    }
    return next(url, ctx)
  },
})
globalThis.ElMessage = Object.assign((o) => { S.messages.push(o) }, { error: (m) => { S.messages.push({ type: 'error', message: m }) } })
console.log = () => {} // request.js 的拦截器会打印完整错误对象，这里静音

const { service } = await import(pathToFileURL(path.join(ROOT, 'src/api/request.js')).href)
const axios = (await import(pathToFileURL(path.join(ROOT, 'node_modules/axios/index.js')).href)).default

const reset = () => {
  S.pendingHistory = []; S.shieldHistory = []; S.messages = []
  S.tokenThrows = null; S.urlTokenThrows = null; S.debugThrows = null
}
const noLeft = (msg = '') => {
  assert.equal(S.pending, 0, 'no pending slot left ' + msg)
  assert.equal(S.shield, 0, 'no shield slot left ' + msg)
}
const notSent = async (send, matcher) => {
  reset()
  const before = hits
  await assert.rejects(send, matcher)
  assert.equal(hits, before, 'request must not reach the server')
  noLeft()
  assert.deepEqual(S.pendingHistory, [])
  assert.deepEqual(S.shieldHistory, [])
}
const okRes = (config) => ({ data: { code: '1', message: 'ok' }, status: 200, statusText: 'OK', headers: {}, config, request: {} })

// ---------- 派发前失败 ----------
test('pre-dispatch: getToken throws SecurityError -> not sent, no slot', async () => {
  await notSent(() => {
    S.tokenThrows = new DOMException('storage blocked', 'SecurityError')
    return service.post('/ok', { a: 1 })
  }, (e) => e.name === 'SecurityError')
})

test('pre-dispatch: getTokenFromUrl throws -> not sent, no slot', async () => {
  await notSent(() => {
    S.urlTokenThrows = new Error('url token failed')
    return service.post('/ok', { a: 1 })
  }, /url token failed/)
})

test('pre-dispatch: getDebugId throws SecurityError -> not sent, no slot', async () => {
  await notSent(() => {
    S.debugThrows = new DOMException('storage blocked', 'SecurityError')
    return service.post('/ok', { a: 1 })
  }, (e) => e.name === 'SecurityError')
})

test('pre-dispatch: default transformRequest BigInt -> not sent, no slot', async () => {
  await notSent(() => service.post('/ok', { n: 1n }), TypeError)
})

test('pre-dispatch: toJSON throws -> not sent, no slot', async () => {
  await notSent(() => service.post('/ok', { toJSON() { throw new Error('toJSON boom') } }), /toJSON boom/)
})

test('pre-dispatch: custom transformRequest throws -> not sent, no slot', async () => {
  await notSent(() => service.post('/ok', { a: 1 }, { transformRequest: [() => { throw new Error('transform boom') }] }), /transform boom/)
})

test('pre-dispatch: pre-cancelled CancelToken -> not sent, no slot', async () => {
  const src = axios.CancelToken.source()
  src.cancel('pre-cancelled')
  await notSent(() => service.post('/ok', { a: 1 }, { cancelToken: src.token }), (e) => axios.isCancel(e))
})

test('pre-dispatch: pre-aborted AbortSignal -> not sent, no slot', async () => {
  const ac = new AbortController()
  ac.abort()
  await notSent(() => service.post('/ok', { a: 1 }, { signal: ac.signal }), (e) => axios.isCancel(e))
})

test('pre-dispatch failure does not release an in-flight plain request', async () => {
  reset()
  const pA = service.post('/ok?gate=pd-a', { a: 1 })
  await waitHits(hits + 1)
  assert.equal(S.shield, 1)
  S.tokenThrows = new DOMException('storage blocked', 'SecurityError')
  await assert.rejects(() => service.post('/ok', { b: 1 }))
  S.tokenThrows = null
  assert.equal(S.shield, 1, 'A still in flight, B never took a slot')
  release('pd-a')
  await pA
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('pre-dispatch failure during plain + apsNoShield concurrency touches neither count', async () => {
  reset()
  const start = hits
  const pA = service.post('/ok?gate=pd-c', { a: 1 })
  const pN = service.get('/ok?gate=pd-c', { apsNoShield: true })
  await waitHits(start + 2)
  assert.equal(S.pending, 2); assert.equal(S.shield, 1)
  await assert.rejects(() => service.post('/ok', { n: 1n }), TypeError)
  assert.equal(S.pending, 2, 'third request failed before dispatch: pending unchanged')
  assert.equal(S.shield, 1, 'third request failed before dispatch: shield unchanged')
  release('pd-c')
  await Promise.all([pA, pN])
  noLeft()
})

// ---------- 已派发请求的结算 ----------
test('dispatched outcomes settle exactly once: 200 / 500 / axios timeout / in-flight abort / ECONNREFUSED', async () => {
  const closed = http.createServer()
  await new Promise((resolve) => closed.listen(0, '127.0.0.1', resolve))
  const deadPort = closed.address().port
  await new Promise((resolve) => closed.close(resolve))
  const cases = [
    ['200', () => service.post('/ok', { a: 1 }), false],
    ['500', () => service.post('/500', { a: 1 }), true],
    ['axios timeout', () => service.post('/ok?hang=1', { a: 1 }, { timeout: 30 }), true],
    ['in-flight abort', async () => {
      const ac = new AbortController()
      const n = hits
      const p = service.post('/ok?hang=1', { a: 1 }, { signal: ac.signal })
      await waitHits(n + 1)
      ac.abort()
      return p
    }, true],
    ['ECONNREFUSED', () => service.post('/ok', { a: 1 }, { baseURL: 'http://127.0.0.1:' + deadPort }), true],
  ]
  for (const [name, run, rejects] of cases) {
    reset()
    if (rejects) await assert.rejects(run)
    else await run()
    noLeft(name)
    assert.deepEqual(S.shieldHistory, [1, 0], name)
    assert.deepEqual(S.pendingHistory, [1, 0], name)
  }
})

test('business code 0 / 401 settle at the adapter; interceptors only toast', async () => {
  reset()
  await assert.rejects(() => service.post('/biz0', { a: 1 }), /biz failed/)
  noLeft('biz0')
  assert.deepEqual(S.shieldHistory, [1, 0])
  assert.equal(S.messages.length, 1, 'business error toast still shown')
  reset()
  await assert.rejects(() => service.post('/biz401', { a: 1 }))
  noLeft('401')
  assert.deepEqual(S.shieldHistory, [1, 0])
  assert.equal(S.messages.length, 1, '401 message still shown')
})

test('same config object sent twice concurrently: two attempts, each settles itself', async () => {
  reset()
  const start = hits
  const shared = { url: '/ok?gate=same', method: 'post', data: { a: 1 } }
  const p1 = service(shared)
  const p2 = service(shared)
  await waitHits(start + 2)
  assert.equal(S.shield, 2)
  release('same')
  await Promise.all([p1, p2])
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('an unanswered dispatched request stays locked (no auto unlock)', async () => {
  reset()
  const n = hits
  const p = service.post('/ok?gate=unanswered', { a: 1 }, { timeout: 0 })
  await waitHits(n + 1)
  // 等若干次真实往返（不靠计时），锁屏仍在
  await service.get('/ok', { apsNoShield: true })
  await service.get('/ok', { apsNoShield: true })
  assert.equal(S.shield, 1, 'never force-unlocked while the write may still run')
  release('unanswered')
  await p
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('silentLoading request is dispatched but never counted', async () => {
  reset()
  const n = hits
  await service.post('/ok', { a: 1 }, { silentLoading: true })
  assert.equal(hits, n + 1)
  assert.deepEqual(S.pendingHistory, [])
  assert.deepEqual(S.shieldHistory, [])
})

test('dedupe default: two independent identical POSTs both reach the server and both count', async () => {
  reset()
  const n = hits
  const p = [service.post('/ok?gate=dd', { same: 1 }), service.post('/ok?gate=dd', { same: 1 })]
  await waitHits(n + 2)
  release('dd')
  await Promise.all(p)
  assert.equal(hits, n + 2, 'Dot: dedupe is off by default')
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('legacy GET write keeps the page lock until it settles', async () => {
  reset()
  const n = hits
  const p = service.get('/co/coAudit', { params: { gate: 'coaudit' } })
  await waitHits(n + 1)
  assert.equal(S.shield, 1, 'GET write without apsNoShield keeps the old lock')
  release('coaudit')
  await p
  noLeft()
})

// ---------- 调用方自带 adapter ----------
test('custom adapter function that rejects without config is counted and settled', async () => {
  reset()
  await assert.rejects(() => service.post('/ok', { a: 1 }, { adapter: () => Promise.reject(new Error('x')) }), /x/)
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('custom adapter function that throws synchronously is counted and settled', async () => {
  reset()
  await assert.rejects(() => service.post('/ok', { a: 1 }, { adapter: () => { throw new Error('sync') } }), /sync/)
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('custom adapter function that resolves is counted and settled', async () => {
  reset()
  await service.post('/ok', { a: 1 }, { adapter: (cfg) => Promise.resolve(okRes(cfg)) })
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test("adapter given as a valid name ('http') is wrapped", async () => {
  reset()
  const n = hits
  await service.post('/ok', { a: 1 }, { adapter: 'http' })
  assert.equal(hits, n + 1)
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test("adapter given as a name array (['http']) is wrapped", async () => {
  reset()
  const n = hits
  await service.post('/ok', { a: 1 }, { adapter: ['http'] })
  assert.equal(hits, n + 1)
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test("adapter null / false / '' falls back to the service chain and stays counted (no bypass)", async () => {
  // 签字提醒：dedupe 对 GET/HEAD/OPTIONS 返回 null key，必须用 POST 才会进入 inflight Map
  for (const [i, value] of [null, false, ''].entries()) {
    reset()
    const n = hits
    const gate = 'falsy-' + i
    const p = service.post('/ok?gate=' + gate, { falsy: i }, { adapter: value, dedupe: true })
    await waitHits(n + 1)
    assert.equal(service.defaults.adapter.inflight.size, 1, String(value) + ': in flight inside the service chain dedupe layer')
    release(gate)
    await p
    assert.equal(service.defaults.adapter.inflight.size, 0, String(value) + ': inflight entry removed after settle')
    noLeft(String(value))
    assert.deepEqual(S.shieldHistory, [1, 0], String(value))
  }
})

test('adapter explicitly undefined behaves like the default chain', async () => {
  reset()
  const n = hits
  await service.post('/ok', { a: 1 }, { adapter: undefined })
  assert.equal(hits, n + 1)
  noLeft()
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('invalid adapter name is rejected by axios before any slot', async () => {
  await notSent(() => service.post('/ok', { a: 1 }, { adapter: 'bad-adapter' }), /Unknown adapter 'bad-adapter'/)
})

test("pre-cancelled request with an invalid adapter keeps axios' error priority", async () => {
  const src = axios.CancelToken.source()
  src.cancel('pre-cancelled')
  await notSent(() => service.post('/ok', { a: 1 }, { cancelToken: src.token, adapter: 'bad' }), (e) => {
    assert.ok(axios.isCancel(e), 'CanceledError wins over Unknown adapter')
    return true
  })
})

// ---------- dedupe / silentLoading / apsNoShield 组合 ----------
test('dedupe: true (opt-in) on the default chain merges identical in-flight POSTs', async () => {
  reset()
  const n = hits
  const seen = []
  const tr = [function (data) { seen.push(this); return typeof data === 'string' ? JSON.parse(data) : data }]
  const p = [
    service.post('/ok?gate=dm', { same: 1 }, { dedupe: true, transformResponse: tr }),
    service.post('/ok?gate=dm', { same: 1 }, { dedupe: true, transformResponse: tr }),
  ]
  await waitHits(n + 1)
  const entries = [...service.defaults.adapter.inflight.values()]
  assert.equal(entries.length, 1)
  assert.equal(entries[0].joined, 1, 'second caller joined the in-flight entry before release')
  assert.deepEqual(S.shieldHistory, [1, 2])
  release('dm')
  const r = await Promise.all(p)
  assert.equal(hits, n + 1, 'merged: reached the server once')
  assert.equal(r.length, 2)
  assert.equal(seen.length, 2)
  assert.notEqual(seen[0], seen[1], 'each caller got a response bound to its own config')
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
  noLeft()
})

test('dedupe: true together with silentLoading merges but never counts', async () => {
  reset()
  const n = hits
  const p = [
    service.post('/ok?gate=dms', { same: 2 }, { dedupe: true, silentLoading: true }),
    service.post('/ok?gate=dms', { same: 2 }, { dedupe: true, silentLoading: true }),
  ]
  await waitHits(n + 1)
  assert.equal([...service.defaults.adapter.inflight.values()][0].joined, 1)
  release('dms')
  await Promise.all(p)
  assert.equal(hits, n + 1)
  assert.deepEqual(S.pendingHistory, [])
  assert.deepEqual(S.shieldHistory, [])
})

test('falsy adapter + dedupe: true really goes through service.defaults.adapter', async () => {
  for (const [i, value] of [null, false, ''].entries()) {
    reset()
    const n = hits
    const gate = 'fd-' + i
    const p = [
      service.post('/ok?gate=' + gate, { fd: i }, { adapter: value, dedupe: true }),
      service.post('/ok?gate=' + gate, { fd: i }, { adapter: value, dedupe: true }),
    ]
    await waitHits(n + 1)
    release(gate)
    await Promise.all(p)
    assert.equal(hits, n + 1, String(value) + ': merged by the service chain dedupe layer')
    assert.deepEqual(S.shieldHistory, [1, 2, 1, 0], String(value))
    noLeft(String(value))
  }
})

test('falsy adapter + silentLoading is dispatched but not counted', async () => {
  reset()
  const n = hits
  await service.post('/ok', { a: 1 }, { adapter: null, silentLoading: true })
  assert.equal(hits, n + 1)
  assert.deepEqual(S.pendingHistory, [])
  assert.deepEqual(S.shieldHistory, [])
})

test('falsy adapter + apsNoShield counts pending only', async () => {
  reset()
  await service.post('/ok', { a: 1 }, { adapter: false, apsNoShield: true })
  assert.deepEqual(S.pendingHistory, [1, 0])
  assert.deepEqual(S.shieldHistory, [])
})

test('custom function adapter + dedupe: true is not merged (custom adapters bypass createDedupeAdapter by design)', async () => {
  reset()
  const calls = []
  let bothCalled
  const twoCalls = new Promise((resolve) => { bothCalled = resolve })
  const fn = (cfg) => new Promise((resolve) => {
    calls.push(() => resolve(okRes(cfg)))
    if (calls.length === 2) bothCalled()
  })
  const p = [
    service.post('/ok', { same: 3 }, { adapter: fn, dedupe: true }),
    service.post('/ok', { same: 3 }, { adapter: fn, dedupe: true }),
  ]
  await twoCalls
  assert.equal(calls.length, 2)
  for (const r of calls) r()
  await Promise.all(p)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
  noLeft()
})

test("custom named adapter ('http') + dedupe: true is not merged", async () => {
  reset()
  const n = hits
  const p = [
    service.post('/ok?gate=hd', { same: 4 }, { adapter: 'http', dedupe: true }),
    service.post('/ok?gate=hd', { same: 4 }, { adapter: 'http', dedupe: true }),
  ]
  await waitHits(n + 2)
  release('hd')
  await Promise.all(p)
  assert.equal(hits, n + 2)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
  noLeft()
})

test('custom function adapter + silentLoading is called but never counted', async () => {
  reset()
  let called = 0
  await service.post('/ok', { a: 1 }, { adapter: (cfg) => { called += 1; return Promise.resolve(okRes(cfg)) }, silentLoading: true })
  assert.equal(called, 1)
  assert.deepEqual(S.pendingHistory, [])
  assert.deepEqual(S.shieldHistory, [])
})

test('custom function adapter + apsNoShield counts pending but never locks', async () => {
  reset()
  await service.post('/ok', { a: 1 }, { adapter: (cfg) => Promise.resolve(okRes(cfg)), apsNoShield: true })
  assert.deepEqual(S.pendingHistory, [1, 0])
  assert.deepEqual(S.shieldHistory, [])
})
