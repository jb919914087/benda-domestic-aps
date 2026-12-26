// 事项168 C0：去掉全屏遮罩后防重复提交（src/api/inflight.js）
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const { createDedupeAdapter, requestKey } = await import(pathToFileURL(path.join(ROOT, 'src/api/inflight.js')).href)

const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const makeBase = () => {
  const calls = []
  const base = (config) => {
    const d = deferred()
    calls.push({ config, d })
    return d.promise
  }
  return { base, calls }
}

test('requestKey: GET/HEAD/OPTIONS, FormData and allowDuplicate are never merged', () => {
  assert.equal(requestKey({ method: 'get', url: '/a' }), null)
  assert.equal(requestKey({ method: 'HEAD', url: '/a' }), null)
  assert.equal(requestKey({ method: 'options', url: '/a' }), null)
  assert.equal(requestKey({ method: 'post', url: '/a', data: '{}', allowDuplicate: true }), null)
  if (typeof FormData !== 'undefined') {
    const fd = new FormData(); fd.append('file', 'x')
    assert.equal(requestKey({ method: 'post', url: '/upload', data: fd }), null)
  }
  assert.notEqual(requestKey({ method: 'post', url: '/a', data: '{"id":1}' }), null)
  assert.notEqual(requestKey({ method: 'post', url: '/a', data: '{"id":1}' }), requestKey({ method: 'post', url: '/a', data: '{"id":2}' }))
  assert.notEqual(requestKey({ method: 'post', url: '/a', data: '{}' }), requestKey({ method: 'post', url: '/b', data: '{}' }))
})

test('identical in-flight POSTs are sent once and each caller gets its own response copy', async () => {
  const { base, calls } = makeBase()
  const adapter = createDedupeAdapter(base)
  const c1 = { method: 'post', url: '/part/updatePart', data: '{"id":1,"price":"9"}' }
  const c2 = { method: 'post', url: '/part/updatePart', data: '{"id":1,"price":"9"}' }
  const p1 = adapter(c1)
  const p2 = adapter(c2)
  await Promise.resolve()
  assert.equal(calls.length, 1, 'second identical submit must not hit the network')
  calls[0].d.resolve({ data: '{"code":"1"}', status: 200, config: c1 })
  const [r1, r2] = await Promise.all([p1, p2])
  assert.equal(r1.config, c1)
  assert.equal(r2.config, c2, 'each caller sees its own config (keeps request.js loading slots balanced)')
  assert.notEqual(r1, r2)
  assert.equal(adapter.inflight.size, 0, 'entry removed after settle')
})

test('a different body or a later identical request is sent normally', async () => {
  const { base, calls } = makeBase()
  const adapter = createDedupeAdapter(base)
  const p1 = adapter({ method: 'post', url: '/x', data: '{"a":1}' })
  const p2 = adapter({ method: 'post', url: '/x', data: '{"a":2}' })
  await Promise.resolve()
  assert.equal(calls.length, 2)
  calls[0].d.resolve({ data: 'ok' }); calls[1].d.resolve({ data: 'ok' })
  await Promise.all([p1, p2])
  const p3 = adapter({ method: 'post', url: '/x', data: '{"a":1}' })
  await Promise.resolve()
  assert.equal(calls.length, 3, 'after settle, the same request can be sent again')
  calls[2].d.resolve({ data: 'ok' })
  await p3
})

test('a failing shared request rejects every caller with its own error copy and clears the entry', async () => {
  const { base, calls } = makeBase()
  const adapter = createDedupeAdapter(base)
  const c1 = { method: 'post', url: '/y', data: '{}' }
  const c2 = { method: 'post', url: '/y', data: '{}' }
  const p1 = adapter(c1)
  const p2 = adapter(c2)
  await Promise.resolve()
  assert.equal(calls.length, 1)
  const err = new Error('Network Error'); err.config = c1; err.response = { status: 500, config: c1 }
  calls[0].d.reject(err)
  const e1 = await p1.catch(e => e)
  const e2 = await p2.catch(e => e)
  assert.equal(e1.message, 'Network Error')
  assert.equal(e2.message, 'Network Error')
  assert.ok(e2 instanceof Error)
  assert.equal(e1.config, c1)
  assert.equal(e2.config, c2)
  assert.equal(e2.response.config, c2)
  assert.equal(adapter.inflight.size, 0)
})

test('GET requests are always passed through (paging / list refresh unaffected)', async () => {
  const { base, calls } = makeBase()
  const adapter = createDedupeAdapter(base)
  const p1 = adapter({ method: 'get', url: '/part/pageQueryPart', params: { curPage: 1 } })
  const p2 = adapter({ method: 'get', url: '/part/pageQueryPart', params: { curPage: 1 } })
  await Promise.resolve()
  assert.equal(calls.length, 2)
  calls.forEach(c => c.d.resolve({ data: 'ok' }))
  await Promise.all([p1, p2])
})
