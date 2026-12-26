// 事项168 R-1226-13 第 1 点：请求计数按可归因的身份（config 对象）结算，不做全局盲减；
// 整页锁屏与顶部进度线都要防提前关闭、重复结算、永久锁死。
import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const S = (globalThis.__apsAttrMock = { pending: 0, shield: 0, pendingHistory: [], shieldHistory: [] })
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
    const axios = {
      defaults: { headers: {} },
      create() {
        return { defaults: {}, interceptors: {
          request: { use(ok, err) { globalThis.__apsAttrMock.reqOk = ok; globalThis.__apsAttrMock.reqErr = err } },
          response: { use(ok, err) { globalThis.__apsAttrMock.resOk = ok; globalThis.__apsAttrMock.resErr = err } } } }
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

const reset = () => { S.pendingHistory = []; S.shieldHistory = [] }
const plain = (url) => S.reqOk({ headers: {}, url, method: 'post' })
const noShield = (url) => S.reqOk({ headers: {}, url, method: 'get', apsNoShield: true })
const ok = (config) => S.resOk({ config, data: { code: '1' }, request: {} })

test('plain request ends first: lock released, progress line keeps running for the batch-1 request', () => {
  reset()
  const a = plain('/a'); const b = noShield('/b')
  ok(a)
  assert.equal(S.shield, 0); assert.equal(S.pending, 1)
  ok(b)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('noShield request ends first: page stays locked until the plain request ends', () => {
  reset()
  const a = plain('/a'); const b = noShield('/b')
  ok(b)
  assert.equal(S.shield, 1); assert.equal(S.pending, 1)
  ok(a)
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
  ok(a); ok(b)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 0])
})

test('an error carrying the config only on response is attributed to that request', async () => {
  reset()
  const a = plain('/a'); const b = plain('/b')
  await assert.rejects(() => S.resErr({ message: 'Request failed with status code 500', response: { status: 500, config: a } }))
  assert.equal(S.shield, 1, 'only a was released')
  ok(b)
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('the same request failing repeatedly is settled once', async () => {
  reset()
  const a = plain('/a'); const b = plain('/b')
  for (let i = 0; i < 3; i++) await assert.rejects(() => S.resErr({ config: a, message: 'Network Error' }))
  await assert.rejects(() => S.reqErr({ config: a }))
  ok(a)
  assert.equal(S.shield, 1); assert.equal(S.pending, 1)
  ok(b)
  assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  assert.deepEqual(S.shieldHistory, [1, 2, 1, 0])
})

test('re-entering the request interceptor with an in-flight config does not double count; a retried config counts again', () => {
  reset()
  const a = plain('/a')
  S.reqOk(a)
  assert.equal(S.shield, 1); assert.equal(S.pending, 1)
  ok(a)
  S.reqOk(a) // 重试：同一个 config 对象重新发出
  assert.equal(S.shield, 1)
  ok(a)
  assert.deepEqual(S.shieldHistory, [1, 0, 1, 0])
})

// 第 3 次修复：Dot R-1226-14 #1 否决“看门狗强制结算”。本用例原断言“timeout+10s 时被看门狗释放”，
// 与已批准决策相反，改为断言相反（更严）的行为：看门狗只标记“长时间未返回”，锁屏与进度线保持到真实结算。
test('no permanent lock: a slot that is never settled is released by its watchdog (timeout + 10s)', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    reset()
    const lost = S.reqOk({ headers: {}, url: '/lost', method: 'post', timeout: 1000 })
    const other = noShield('/other')
    assert.equal(S.shield, 1)
    mock.timers.tick(1000 + 9999)
    assert.equal(S.shield, 1, 'not before timeout + 10s')
    assert.notEqual(S.stuck, 1, 'not marked before timeout + 10s')
    mock.timers.tick(1)
    assert.equal(S.shield, 1, 'R-1226-14: the watchdog never force-settles; the page stays locked')
    assert.equal(S.stuck, 1, 'R-1226-14: only marked as not returning (diagnostic)')
    assert.equal(S.pending, 2, 'progress line not closed by the watchdog either')
    ok(other)
    ok(lost) // the real settle releases it
    assert.equal(S.stuck, 0)
    assert.deepEqual(S.shieldHistory, [1, 0])
    assert.deepEqual(S.pendingHistory, [1, 2, 1, 0])
  } finally {
    mock.timers.reset()
  }
})

test('settling clears the watchdog (no late release of a new request)', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    reset()
    const a = S.reqOk({ headers: {}, url: '/a', method: 'post', timeout: 1000 })
    ok(a)
    const b = S.reqOk({ headers: {}, url: '/b', method: 'post', timeout: 60000 })
    mock.timers.tick(11000) // a's watchdog would have fired here if it were still armed
    assert.equal(S.shield, 1, 'b is still locked')
    assert.notEqual(S.stuck, 1, 'a settled, so it is not reported as stuck')
    ok(b)
    assert.deepEqual(S.shieldHistory, [1, 0, 1, 0])
  } finally {
    mock.timers.reset()
  }
})
