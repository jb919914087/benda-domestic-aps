// 事项168 shield 第 3 次修复 P2（R2-P2-2）：滚动锁与恢复覆盖 .el-main 内部滚动容器，不只是 body；
// 不聚焦已隐藏（v-show）的原控件。
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const guard = await import(pathToFileURL(path.join(ROOT, 'src/components/Aps/shieldGuard.js')).href)

const ev = (key, target) => {
  const e = { key, code: key === ' ' ? 'Space' : key, target, prevented: false }
  e.preventDefault = () => { e.prevented = true }
  e.stopPropagation = () => {}
  e.stopImmediatePropagation = () => {}
  return e
}
const makeEnv = () => {
  const listeners = []
  const winListeners = []
  const win = { scrollX: 0, scrollY: 0, innerHeight: 800, scrollToCalls: [], scrollTo(x, y) { this.scrollToCalls.push([x, y]) },
    addEventListener: (t, fn, cap) => winListeners.push({ t, fn, cap }),
    removeEventListener: (t, fn, cap) => { const i = winListeners.findIndex(l => l.t === t && l.fn === fn && l.cap === cap); if (i >= 0) winListeners.splice(i, 1) },
    dispatch: (t, e) => { for (const l of winListeners.filter(x => x.t === t)) l.fn(e) } }
  const body = { tagName: 'BODY', classList: { add() {}, remove() {} } }
  const main = { tagName: 'MAIN', className: 'el-main aps-main', scrollTop: 600, scrollLeft: 0, scrollHeight: 5000, clientHeight: 700 }
  const doc = {
    body, defaultView: win, activeElement: body, scrollingElement: { scrollHeight: 800, clientHeight: 800 }, listeners,
    querySelectorAll: (sel) => (sel.includes('.el-main') ? [main] : []),
    addEventListener: (t, fn, cap) => listeners.push({ t, fn, cap }),
    removeEventListener: (t, fn, cap) => { const i = listeners.findIndex(l => l.t === t && l.fn === fn && l.cap === cap); if (i >= 0) listeners.splice(i, 1) },
    dispatch: (t, e) => { for (const l of listeners.filter(x => x.t === t)) l.fn(e) },
  }
  return { doc, win, main }
}

test('keyboard scrolling of .el-main is blocked while locked (PageDown / arrows / Home / End / Space on controls)', () => {
  const { doc } = makeEnv()
  guard.setGuard(true, doc)
  const btn = { tagName: 'BUTTON' }
  for (const k of ['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' ']) {
    const e = ev(k, btn)
    doc.dispatch('keydown', e)
    assert.equal(e.prevented, true, k + ' blocked')
  }
  const input = { tagName: 'INPUT', type: 'text' }
  for (const k of ['ArrowDown', 'Home', 'End']) {
    const e = ev(k, input)
    doc.dispatch('keydown', e)
    assert.equal(e.prevented, false, k + ' still moves the caret in a text box')
  }
  guard.setGuard(false, doc)
})

test('.el-main scroll position is restored after unlock when it was moved by something other than the business', () => {
  const { doc, win, main } = makeEnv()
  guard.setGuard(true, doc)
  main.scrollHeight = 650 // content emptied while reloading -> clamp to 0
  main.scrollTop = 0
  win.dispatch('scroll', { target: main })
  main.scrollHeight = 5000
  guard.setGuard(false, doc)
  assert.equal(main.scrollTop, 600)
})

test('.el-main business positioning during the lock is kept', () => {
  const { doc, win, main } = makeEnv()
  guard.setGuard(true, doc)
  main.scrollTop = 1800 // business scrollIntoView of the saved row
  win.dispatch('scroll', { target: main })
  guard.setGuard(false, doc)
  assert.equal(main.scrollTop, 1800)
})

test('focus is not restored to a control that became hidden (v-show dialog closed)', () => {
  const { doc } = makeEnv()
  const hiddenBtn = { tagName: 'BUTTON', isConnected: true, focusCalls: 0, focus() { this.focusCalls++ }, getClientRects: () => [] }
  doc.activeElement = hiddenBtn
  guard.setGuard(true, doc)
  doc.activeElement = doc.body
  guard.setGuard(false, doc)
  assert.equal(hiddenBtn.focusCalls, 0)
})
