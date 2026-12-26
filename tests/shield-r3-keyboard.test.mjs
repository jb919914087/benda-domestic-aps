// 事项168 shield 第 3 次修复 R2-P1-2（Dot R-1226-14 #2 / R-1226-19）：
// Enter 拦截窄化——输入法选字（isComposing / keyCode 229 / key 'Process'）、多行文本、contenteditable 一律放行；
// 只拦单行输入框的隐式提交与激活控件；解锁时不覆盖业务在锁屏期间主动做的滚动定位。
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const guard = await import(pathToFileURL(path.join(ROOT, 'src/components/Aps/shieldGuard.js')).href)

const ev = (key, target, extra = {}) => {
  const e = { key, code: extra.code || (key === ' ' ? 'Space' : key), keyCode: extra.keyCode, isComposing: !!extra.isComposing, target, prevented: false }
  e.preventDefault = () => { e.prevented = true }
  e.stopPropagation = () => {}
  e.stopImmediatePropagation = () => {}
  return e
}
const el = (tagName, extra = {}) => ({ tagName, ...extra })

test('IME composition Enter is never blocked (isComposing / keyCode 229 / key Process)', () => {
  const input = el('INPUT', { type: 'text' })
  assert.equal(guard.shouldBlockKey(ev('Enter', input, { isComposing: true })), false)
  assert.equal(guard.shouldBlockKey(ev('Enter', input, { keyCode: 229 })), false)
  assert.equal(guard.shouldBlockKey(ev('Process', input, { code: 'Enter', keyCode: 229, isComposing: true })), false)
  assert.equal(guard.shouldBlockKey(ev(' ', el('BUTTON'), { isComposing: true })), false)
})

test('Enter in textarea and contenteditable passes (line breaks and rich text keep working)', () => {
  assert.equal(guard.shouldBlockKey(ev('Enter', el('TEXTAREA'))), false)
  assert.equal(guard.shouldBlockKey(ev('Enter', el('DIV', { isContentEditable: true }))), false)
  const insideEditor = el('P', { closest: (sel) => (sel.includes('contenteditable') ? {} : null) })
  assert.equal(guard.shouldBlockKey(ev('Enter', insideEditor)), false, 'node inside a contenteditable editor (WangEditor)')
  assert.equal(guard.shouldBlockKey(ev(' ', el('DIV', { isContentEditable: true }))), false)
})

test('still blocked: single-line input implicit submit and activating focused controls', () => {
  assert.equal(guard.shouldBlockKey(ev('Enter', el('INPUT', { type: 'text' }))), true)
  assert.equal(guard.shouldBlockKey(ev('Enter', el('INPUT', { type: 'search' }))), true)
  assert.equal(guard.shouldBlockKey(ev('Enter', el('BUTTON'))), true)
  assert.equal(guard.shouldBlockKey(ev(' ', el('BUTTON'))), true)
  assert.equal(guard.shouldBlockKey(ev('Enter', el('A'))), true)
})

const makeEnv = () => {
  const listeners = []
  const classes = new Set()
  const winListeners = []
  const win = { scrollX: 0, scrollY: 0, innerHeight: 800, scrollToCalls: [], scrollTo(x, y) { this.scrollToCalls.push([x, y]); this.scrollX = x; this.scrollY = y },
    addEventListener: (t, fn, cap) => winListeners.push({ t, fn, cap }),
    removeEventListener: (t, fn, cap) => { const i = winListeners.findIndex(l => l.t === t && l.fn === fn && l.cap === cap); if (i >= 0) winListeners.splice(i, 1) },
    dispatch: (t, e) => { for (const l of winListeners.filter(x => x.t === t)) l.fn(e) }, winListeners }
  const body = { tagName: 'BODY', classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } }
  const scrollingElement = { tagName: 'HTML', scrollHeight: 3000, clientHeight: 800 }
  const doc = {
    body, defaultView: win, activeElement: body, scrollingElement, documentElement: scrollingElement, listeners,
    addEventListener: (t, fn, cap) => listeners.push({ t, fn, cap }),
    removeEventListener: (t, fn, cap) => { const i = listeners.findIndex(l => l.t === t && l.fn === fn && l.cap === cap); if (i >= 0) listeners.splice(i, 1) },
    dispatch: (t, e) => { for (const l of listeners.filter(x => x.t === t)) l.fn(e) },
  }
  return { doc, win, scrollingElement }
}

test('business scrolling during the lock is not overridden on unlock', () => {
  const { doc, win } = makeEnv()
  win.scrollY = 480
  guard.setGuard(true, doc)
  // business success callback positions the page (e.g. back to top / to a row) while still locked
  win.scrollY = 0
  win.dispatch('scroll', { target: doc })
  guard.setGuard(false, doc)
  assert.deepEqual(win.scrollToCalls, [], 'no scroll back to 480')
  assert.equal(win.winListeners.length, 0, 'scroll listener removed on unlock')
  assert.equal(win.scrollY, 0)
})

test('a forced clamp (content shrank below the old position) is still restored after unlock', () => {
  const { doc, win, scrollingElement } = makeEnv()
  win.scrollY = 2000
  guard.setGuard(true, doc)
  scrollingElement.scrollHeight = 900 // list emptied while reloading -> browser clamps
  win.scrollY = 100
  win.dispatch('scroll', { target: doc })
  scrollingElement.scrollHeight = 3000 // reloaded
  guard.setGuard(false, doc)
  assert.deepEqual(win.scrollToCalls, [[0, 2000]])
})
