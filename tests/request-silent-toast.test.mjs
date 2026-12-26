// 事项168 C0：request.js 的 silentErrorToast 选项只抑制通用错误 toast，不改变拒绝行为与 401 处理；并接入防重复提交适配器
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const S = (globalThis.__apsSilentMock = { messages: [], adapterSet: null, indms: true, urlParams: {}, deferredOf: new Map() })
const mocks = {
  'mock:auth': 'export const getToken = () => null',
  'mock:utils': `export const getDebugId = () => null
    export const getTokenFromUrl = () => null
    export const getUrlParam = (n) => globalThis.__apsSilentMock.urlParams[n] ?? null`,
  // 审核 a3d656a P2-2：补 setShieldPending，避免 request.js 的 syncShield 抛 TypeError 后被吞掉
  'mock:store': `export const useAppStore = () => ({ indms: globalThis.__apsSilentMock.indms, setPending() {}, setShieldPending(n) { globalThis.__apsSilentMock.shield = n } })`,
  'mock:axios': `
    // R-1226-25：受控适配器（S3），测试决定何时返回，能证明 401 用例确实入过槽
    const base = (cfg) => new Promise((resolve, reject) => { globalThis.__apsSilentMock.deferredOf.set(cfg, { resolve, reject, settled: false }) })
    const axios = {
      defaults: { headers: {}, adapter: ['xhr'] },
      getAdapter: () => base,
      create() {
        const inst = { defaults: { adapter: undefined }, interceptors: {
          request: { use(ok, err) { globalThis.__apsSilentMock.reqOk = ok } },
          response: { use(ok, err) { globalThis.__apsSilentMock.resOk = ok; globalThis.__apsSilentMock.resErr = err } } } }
        globalThis.__apsSilentMock.instance = inst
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

globalThis.ElMessage = Object.assign((o) => { S.messages.push(o) }, { error: (m) => { S.messages.push({ type: 'error', message: m }) } })

await import(pathToFileURL(path.join(ROOT, 'src/api/request.js')).href + '?t=' + Date.now())

// R-1226-25：真实派发 harness（请求拦截器→适配器→响应拦截器）；flushThen 只用微任务（M3）
const flushThen = async (fn) => { await Promise.resolve(); await Promise.resolve(); return fn() }
const dispatch = (config) => { const cfg = S.reqOk(config); S.instance.defaults.adapter(cfg).catch(() => {}); return cfg }
const serverOk = (res) => {
  const d = S.deferredOf.get(res.config); if (d && !d.settled) { d.settled = true; d.resolve({ ...res }) }
  return flushThen(() => S.resOk(res))
}

test('request.js installs the in-flight dedupe adapter on the service instance', () => {
  assert.equal(typeof S.instance.defaults.adapter, 'function')
  assert.ok(S.instance.defaults.adapter.inflight instanceof Map)
})

test('business error (code !== 1): toast by default, suppressed only with silentErrorToast; always rejects', async () => {
  // 只断言 toast 与 apsMessage：直接调用拦截器，不经适配器（config 没有 adapter 键，拦截器不会误调 getAdapter，M1）
  S.messages = []
  const c = S.reqOk({ headers: {}, url: '/a' })
  await assert.rejects(() => S.resOk({ config: c, data: { code: '0', message: '保存失败：配件编号已存在' }, request: {} }), /配件编号已存在/)
  assert.equal(S.messages.length, 1)

  S.messages = []
  const cs = S.reqOk({ headers: {}, url: '/a', silentErrorToast: true })
  await assert.rejects(() => S.resOk({ config: cs, data: { code: '0', message: '保存失败：配件编号已存在' }, request: {} }), /配件编号已存在/)
  assert.equal(S.messages.length, 0)
})

test('network error: toast by default, suppressed with silentErrorToast; translated text exposed as apsMessage', async () => {
  // 同上：只断言 toast 与 apsMessage，直接调用拦截器
  S.messages = []
  const c = S.reqOk({ headers: {}, url: '/n' })
  const e1 = await S.resErr({ config: c, message: 'Network Error' }).catch(e => e)
  assert.equal(S.messages.length, 1)
  assert.equal(e1.apsMessage, '后端接口连接异常')

  S.messages = []
  const cs = S.reqOk({ headers: {}, url: '/n', silentErrorToast: true })
  const e2 = await S.resErr({ config: cs, message: 'Network Error' }).catch(e => e)
  assert.equal(S.messages.length, 0)
  assert.equal(e2.apsMessage, '后端接口连接异常')
})

test('401 handling is unchanged by silentErrorToast (still shows message, still rejects)', async () => {
  S.messages = []
  // R-1226-25：经真实派发 harness，断言期望与原用例一致；结算前加一拍 shield 1（S3，证明确实入过槽）
  const c = dispatch({ headers: {}, url: '/401', silentErrorToast: true })
  assert.equal(S.shield, 1, 'request took a page-lock slot at dispatch')
  await assert.rejects(() => serverOk({ config: c, data: { code: '401', message: 'expired' }, request: {} }))
  assert.equal(S.messages.length, 1)
  assert.equal(S.shield, 0, 'page lock released after the 401 path')
})
