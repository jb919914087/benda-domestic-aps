// 事项168 审核 a3d656a P1-2（清单第 7-9 项）：锁屏的 Store / 组件 / 挂载 / ApsTopProgress 时序，以及 R-1226-01 调用点边界护栏。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

const bodyOf = (src, headerRe) => {
  const m = headerRe.exec(src)
  assert.ok(m, 'not found: ' + headerRe)
  let i = src.indexOf('{', m.index + m[0].length - 1)
  const start = i + 1
  let depth = 0
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i) }
  }
  throw new Error('unbalanced')
}

test('#7a real Pinia store: pending / shieldPending start at 0 and clamp negatives', async () => {
  const { createPinia, setActivePinia } = await import('pinia')
  setActivePinia(createPinia())
  const { useAppStore } = await import(pathToFileURL(path.join(ROOT, 'src/Stores/App.js')).href)
  const s = useAppStore()
  assert.equal(s.pending, 0)
  assert.equal(s.shieldPending, 0)
  s.setShieldPending(2); assert.equal(s.shieldPending, 2)
  s.setShieldPending(-1); assert.equal(s.shieldPending, 0)
  s.setPending(3); assert.equal(s.pending, 3)
  s.setPending(-5); assert.equal(s.pending, 0)
})

test('#7b App.vue mounts ApsTopProgress and ApsRequestShield once each', () => {
  const src = read('src/App.vue')
  assert.match(src, /import ApsTopProgress from '@\/components\/Aps\/ApsTopProgress\.vue'/)
  assert.match(src, /import ApsRequestShield from '@\/components\/Aps\/ApsRequestShield\.vue'/)
  assert.equal((src.match(/<ApsTopProgress\/>/g) || []).length, 1)
  assert.equal((src.match(/<ApsRequestShield\/>/g) || []).length, 1)
})

test('#7c ApsRequestShield locks immediately while shieldPending > 0, full-screen, above content, below the progress line', () => {
  const shield = read('src/components/Aps/ApsRequestShield.vue')
  const progress = read('src/components/Aps/ApsTopProgress.vue')
  assert.match(shield, /const on = computed\(\(\) => store\.shieldPending > 0\)/)
  assert.match(shield, /<div v-if="on" class="aps-request-shield" aria-busy="true"/)
  assert.doesNotMatch(shield, /setTimeout/, 'no show delay (same as the old mask)')
  const shieldCss = shield.slice(shield.indexOf('.aps-request-shield {'))
  assert.match(shieldCss, /position: fixed;/)
  assert.match(shieldCss, /inset: 0;/)
  assert.doesNotMatch(shieldCss.slice(0, shieldCss.indexOf('}')), /pointer-events:\s*none/)
  const zs = +/z-index: (\d+);/.exec(shieldCss)[1]
  const zp = +/z-index: (\d+);/.exec(progress)[1]
  assert.ok(zs < zp, `shield z-index ${zs} below progress ${zp}`)
  assert.ok(zs >= 9000, 'above Element Plus popups that start at 2000')
  assert.match(progress, /pointer-events: none;/, 'progress line never blocks clicks itself')
})

test('#8 ApsTopProgress: shows only after 150ms, cancels immediately on settle, cleans up on unmount', async () => {
  const src = read('src/components/Aps/ApsTopProgress.vue')
  assert.match(src, /const SHOW_DELAY = 150/)
  const watchBody = bodyOf(src, /watch\(pending, \(n\) => \{/)
  const unmountBody = bodyOf(src, /onBeforeUnmount\(\(\) => \{/)
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  const timers = new Map(); let seq = 0
  const scope = {
    SHOW_DELAY: 150,
    visible: { value: false },
    timer: null,
    store: { pending: 0 },
    setTimeout: (fn, ms) => { const id = ++seq; timers.set(id, { fn, ms }); return id },
    clearTimeout: (id) => { timers.delete(id) },
  }
  const onPending = new AsyncFunction('scope', 'n', 'with (scope) {' + watchBody + '}')
  const onUnmount = new AsyncFunction('scope', 'with (scope) {' + unmountBody + '}')
  const fire = () => { for (const [id, t] of [...timers]) { timers.delete(id); t.fn() } }

  // < 150ms: started then settled before the timer fires -> never visible
  scope.store.pending = 1; await onPending(scope, 1)
  assert.equal(timers.size, 1); assert.equal([...timers.values()][0].ms, 150)
  scope.store.pending = 0; await onPending(scope, 0)
  assert.equal(timers.size, 0, 'timer cancelled'); assert.equal(scope.visible.value, false)
  // >= 150ms: visible after the timer
  scope.store.pending = 1; await onPending(scope, 1)
  fire()
  assert.equal(scope.visible.value, true)
  // more requests while visible do not schedule another timer
  scope.store.pending = 2; await onPending(scope, 2)
  assert.equal(timers.size, 0)
  scope.store.pending = 0; await onPending(scope, 0)
  assert.equal(scope.visible.value, false, 'hidden as soon as the count reaches 0')
  // unmount with a pending timer clears it
  scope.store.pending = 1; await onPending(scope, 1)
  assert.equal(timers.size, 1)
  await onUnmount(scope)
  assert.equal(timers.size, 0)
})

// R-1226-01：只有第一批配件三页的调用点可以跳过整页锁定；API 层不得默认跳过；
// 仍是对话框的总成/关联/工时入口不得跳过。
test('#9 guardrail: apsNoShield: true appears only at batch-1 Part call sites', () => {
  const allowed = new Set(['src/views/Part/index.vue', 'src/views/Part/Part.vue', 'src/views/Part/PartLog.vue'])
  const hits = []
  const walk = (dir) => {
    for (const ent of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = dir + '/' + ent.name
      if (ent.isDirectory()) walk(rel)
      else if (/\.(js|vue|mjs|ts)$/.test(ent.name)) {
        const code = read(rel).replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')
        if (/apsNoShield\s*:\s*true/.test(code)) hits.push(rel)
      }
    }
  }
  walk('src')
  for (const h of hits) assert.ok(allowed.has(h), 'apsNoShield: true not allowed in ' + h)
  assert.ok(hits.length >= 3, 'the three batch-1 pages do opt out')
  const index = read('src/views/Part/index.vue')
  for (const t of ['PartPartsDto', 'PartRelationDto']) {
    const m = new RegExp('getByPartId\\(m\\.id, "' + t + '"[^)]*\\)').exec(index)
    assert.ok(m, t + ' call found')
    assert.doesNotMatch(m[0], /apsNoShield/, t + ' dialog keeps the page lock')
  }
  const labours = /getByPartId\(m\.id, "PartLabour"[^)]*\)/.exec(index)
  assert.ok(labours)
  assert.doesNotMatch(labours[0], /apsNoShield/)
  // the request layer must not opt out by default
  const req = read('src/api/request.js')
  assert.match(req, /if \(config\?\.apsNoShield !== true\)/, 'opt-out is per call, default is locked')
})
