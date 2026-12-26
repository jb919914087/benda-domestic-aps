// 事项168 R-1226-13 第 2 点：键盘与滚动拦截只在整页锁屏实际生效期间启用；解锁后恢复原焦点与滚动位置；
// 第一批 apsNoShield 页面（配件三页）不受影响。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const guard = await import(pathToFileURL(path.join(ROOT, 'src/components/Aps/shieldGuard.js')).href)

const makeEnv = () => {
  const listeners = []
  const classes = new Set()
  const win = { scrollX: 0, scrollY: 0, scrollToCalls: [], scrollTo(x, y) { this.scrollToCalls.push([x, y]); this.scrollX = x; this.scrollY = y } }
  const body = { tagName: 'BODY', classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } }
  const doc = {
    body, defaultView: win, activeElement: body, listeners, classes,
    addEventListener: (t, fn, cap) => listeners.push({ t, fn, cap }),
    removeEventListener: (t, fn, cap) => { const i = listeners.findIndex(l => l.t === t && l.fn === fn && l.cap === cap); if (i >= 0) listeners.splice(i, 1) },
    dispatch: (t, e) => { for (const l of listeners.filter(x => x.t === t)) l.fn(e) },
  }
  const el = (name) => {
    const e = { tagName: 'BUTTON', name, isConnected: true, focusCalls: 0, focus() { this.focusCalls++; doc.activeElement = this } }
    return e
  }
  return { doc, win, el }
}
const key = (k, target) => {
  const e = { key: k, code: k === ' ' ? 'Space' : k, target, prevented: false }
  e.preventDefault = () => { e.prevented = true }
  e.stopPropagation = () => {}
  e.stopImmediatePropagation = () => {}
  return e
}

test('restores focus lost during the lock and the document scroll position on unlock', () => {
  const { doc, win, el } = makeEnv()
  const submit = el('submit')
  doc.activeElement = submit
  win.scrollY = 320
  guard.setGuard(true, doc)
  assert.equal(guard.isGuardActive(), true)
  // during the request the focused button got blurred / re-rendered and the document jumped to the top
  doc.activeElement = doc.body
  win.scrollY = 0
  guard.setGuard(false, doc)
  assert.equal(guard.isGuardActive(), false)
  assert.equal(submit.focusCalls, 1, 'focus back on the original control')
  assert.deepEqual(win.scrollToCalls, [[0, 320]], 'scroll position restored')
})

test('does not override focus the business code moved on purpose, nor focus a removed element', () => {
  const a = makeEnv()
  const submit = a.el('submit'); const next = a.el('next')
  a.doc.activeElement = submit
  guard.setGuard(true, a.doc)
  a.doc.activeElement = next // e.g. dialog closed and focus moved to the list row
  guard.setGuard(false, a.doc)
  assert.equal(submit.focusCalls, 0)
  assert.equal(a.doc.activeElement, next)
  assert.deepEqual(a.win.scrollToCalls, [], 'scroll untouched when it did not change')

  const b = makeEnv()
  const gone = b.el('gone')
  b.doc.activeElement = gone
  guard.setGuard(true, b.doc)
  gone.isConnected = false
  b.doc.activeElement = b.doc.body
  guard.setGuard(false, b.doc)
  assert.equal(gone.focusCalls, 0, 'element no longer in the document is not focused')
})

test('nested lock calls keep the first saved state; only the final unlock restores', () => {
  const { doc, win, el } = makeEnv()
  const first = el('first')
  doc.activeElement = first; win.scrollY = 50
  guard.setGuard(true, doc)
  doc.activeElement = doc.body; win.scrollY = 10
  guard.setGuard(true, doc) // still locked (another legacy request)
  assert.equal(doc.listeners.length, 3)
  guard.setGuard(false, doc)
  assert.equal(first.focusCalls, 1)
  assert.deepEqual(win.scrollToCalls, [[0, 50]])
})

test('batch-1 pages (no shield): unlocking without a lock is a no-op and keys pass through', () => {
  const { doc, win, el } = makeEnv()
  const btn = el('part-save')
  doc.activeElement = btn
  assert.equal(guard.setGuard(false, doc), false)
  assert.equal(btn.focusCalls, 0)
  assert.deepEqual(win.scrollToCalls, [])
  assert.equal(doc.listeners.length, 0, 'no key interception registered')
  assert.equal(doc.classes.size, 0, 'no scroll lock class')
  const e = key('Enter', btn)
  doc.dispatch('keydown', e)
  assert.equal(e.prevented, false)
})

test('the component only turns the guard on while shieldPending > 0 (apsNoShield traffic never reaches it)', () => {
  const shield = fs.readFileSync(path.join(ROOT, 'src/components/Aps/ApsRequestShield.vue'), 'utf8')
  assert.match(shield, /const on = computed\(\(\) => store\.shieldPending > 0\)/)
  assert.match(shield, /watch\(on, \(v\) => \{\s*setGuard\(v\)\s*\}, \{immediate: true\}\)/)
  assert.doesNotMatch(shield.replace(/watch\(on[\s\S]*?\{immediate: true\}\)/, '').replace(/onBeforeUnmount[\s\S]*?\}\)/, ''), /setGuard\(/, 'setGuard is called nowhere else')
  // request layer: an apsNoShield request never raises shieldPending (covered functionally in request-shield-*.test.mjs)
  const req = fs.readFileSync(path.join(ROOT, 'src/api/request.js'), 'utf8')
  assert.match(req, /shield: config\.apsNoShield !== true/)
})
