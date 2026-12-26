// 事项168 审核 a3d656a P1-3：整页锁屏期间拦截键盘激活键（Enter/Space）并锁定文档滚动。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const guardPath = path.join(ROOT, 'src/components/Aps/shieldGuard.js')

const ev = (key, target, code) => {
  const e = { key, code: code || (key === ' ' ? 'Space' : key), target, prevented: false, stopped: false, immediate: false }
  e.preventDefault = () => { e.prevented = true }
  e.stopPropagation = () => { e.stopped = true }
  e.stopImmediatePropagation = () => { e.immediate = true }
  return e
}
const el = (tagName, extra = {}) => ({ tagName, ...extra })

const fakeDoc = () => {
  const listeners = []
  const classes = new Set()
  return {
    listeners,
    classes,
    body: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } },
    addEventListener: (t, fn, cap) => listeners.push({ t, fn, cap }),
    removeEventListener: (t, fn, cap) => {
      const i = listeners.findIndex(l => l.t === t && l.fn === fn && l.cap === cap)
      if (i >= 0) listeners.splice(i, 1)
    },
    dispatch: (t, e) => { for (const l of listeners.filter(x => x.t === t)) l.fn(e) },
  }
}

test('P1-3: shieldGuard exists (fails on 6f01988 where the shield only blocked pointer events)', () => {
  assert.ok(fs.existsSync(guardPath), 'src/components/Aps/shieldGuard.js')
})

test('P1-3: Enter / NumpadEnter are always blocked; Space is blocked on buttons, links and switches', async () => {
  const { shouldBlockKey } = await import(pathToFileURL(guardPath).href)
  assert.equal(shouldBlockKey(ev('Enter', el('BUTTON'))), true)
  assert.equal(shouldBlockKey(ev('Enter', el('INPUT', { type: 'text' }))), true, 'Enter in a text box can submit a form')
  assert.equal(shouldBlockKey(ev('Enter', el('DIV'), 'NumpadEnter')), true)
  assert.equal(shouldBlockKey(ev(' ', el('BUTTON'))), true)
  assert.equal(shouldBlockKey(ev(' ', el('A'))), true)
  assert.equal(shouldBlockKey(ev(' ', el('INPUT', { type: 'checkbox' }))), true)
  assert.equal(shouldBlockKey(ev(' ', el('DIV', { isContentEditable: false }))), true)
  // typing is not blocked (same as the old mask)
  assert.equal(shouldBlockKey(ev(' ', el('INPUT', { type: 'text' }))), false)
  assert.equal(shouldBlockKey(ev(' ', el('TEXTAREA'))), false)
  assert.equal(shouldBlockKey(ev('a', el('BUTTON'))), false)
  assert.equal(shouldBlockKey(ev('Tab', el('BUTTON'))), false)
})

test('P1-3: while locked, a focused button cannot be re-triggered by keyboard and the document cannot scroll; unlock restores both', async () => {
  const { setGuard, SCROLL_LOCK_CLASS } = await import(pathToFileURL(guardPath).href)
  const doc = fakeDoc()
  setGuard(true, doc)
  assert.ok(doc.classes.has(SCROLL_LOCK_CLASS), 'scroll locked')
  assert.deepEqual(doc.listeners.map(l => l.t + ':' + l.cap).sort(), ['keydown:true', 'keypress:true', 'keyup:true'])
  const btn = el('BUTTON')
  for (const k of ['Enter', ' ']) {
    for (const t of ['keydown', 'keypress', 'keyup']) {
      const e = ev(k, btn)
      doc.dispatch(t, e)
      assert.ok(e.prevented && e.stopped && e.immediate, `${t} ${JSON.stringify(k)} blocked in capture phase`)
    }
  }
  const typing = ev('x', el('INPUT', { type: 'text' }))
  doc.dispatch('keydown', typing)
  assert.equal(typing.prevented, false)
  // idempotent: locking twice does not register twice
  setGuard(true, doc)
  assert.equal(doc.listeners.length, 3)
  setGuard(false, doc)
  assert.equal(doc.listeners.length, 0)
  assert.equal(doc.classes.has(SCROLL_LOCK_CLASS), false)
  const after = ev('Enter', btn)
  doc.dispatch('keydown', after)
  assert.equal(after.prevented, false, 'nothing blocked after unlock')
})

test('P1-3: ApsRequestShield wires the guard immediately, cleans up on unmount, blocks wheel/touch and locks body scroll', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/Aps/ApsRequestShield.vue'), 'utf8')
  assert.match(src, /import \{setGuard\} from '@\/components\/Aps\/shieldGuard'/)
  assert.match(src, /watch\(on, \(v\) => \{\s*setGuard\(v\)\s*\}, \{immediate: true\}\)/)
  assert.match(src, /onBeforeUnmount\(\(\) => \{\s*setGuard\(false\)\s*\}\)/)
  for (const h of ['@click.stop.prevent', '@mousedown.stop.prevent', '@pointerdown.stop.prevent', '@dblclick.stop.prevent', '@contextmenu.stop.prevent', '@wheel.stop.prevent', '@touchmove.stop.prevent']) {
    assert.ok(src.includes(h), h)
  }
  assert.match(src, /body\.aps-shield-scroll-lock\s*\{\s*overflow: hidden !important;/)
})
