/**
 * ApsRequestShield 的键盘与滚动拦截（审核 a3d656a P1-3）。
 * 整页锁定期间：
激活控件的按键：Enter / NumpadEnter（任何位置，含输入框回车提交），Space（文本输入框与多行文本内除外，
 *   这样已聚焦的按钮、链接、开关、复选框不会被键盘重复触发）；其他按键（输入文字、Tab 等）不受影响，和原遮罩一致。“激活”控件的按键：Enter / NumpadEnter（任何位置，含输入框回车提交），Space（文本输入框与多行文本内除外，
 *   这样已聚焦的按钮、链接、开关、复选框不会被键盘重复触发）；其他按键（输入文字、Tab 等）不受影响，和原遮罩一致。
 * - 锁定文档滚动（与原 ElLoading lock: true 给 body 加 overflow hidden 的做法一致）。
 * 纯函数 + 可注入 document，便于单测。
 */
const TEXT_INPUT_TYPES = ['text', 'search', 'email', 'number', 'password', 'tel', 'url', '']
const SCROLL_KEYS = ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']
// 需要一并锁定与恢复的内部滚动容器（主布局 Layout/components/Main.vue 的 el-main）
const INNER_SCROLLERS = '.el-main'

export const isTextEntry = (el) => {
    if (!el || !el.tagName) return false
    const tag = String(el.tagName).toUpperCase()
    if (tag === 'TEXTAREA') return true
    if (tag === 'INPUT') return TEXT_INPUT_TYPES.includes(String(el.type || '').toLowerCase())
    return el.isContentEditable === true
}

// 多行文本与富文本：Enter 是换行，不是提交（R2-P1-2）
export const isEditableArea = (el) => {
    if (!el || !el.tagName) return false
    if (String(el.tagName).toUpperCase() === 'TEXTAREA') return true
    if (el.isContentEditable === true) return true
    if (typeof el.closest === 'function' && el.closest('[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]')) return true
    return false
}

// 输入法正在选字（中文 IME 回车确认候选词）
export const isImeKey = (e) => !!(e && (e.isComposing === true || e.keyCode === 229 || e.key === 'Process'))

export const shouldBlockKey = (e) => {
    if (!e) return false
    // R2-P1-2：输入法选字、多行文本、contenteditable 一律放行
    if (isImeKey(e)) return false
    if (isEditableArea(e.target)) return false
    const key = e.key
    const code = e.code
    // 单行输入框的隐式提交 / 已聚焦控件的激活
    if (key === 'Enter' || code === 'Enter' || code === 'NumpadEnter') return true
    if (key === ' ' || key === 'Spacebar' || code === 'Space') return !isTextEntry(e.target)
    // P2（R2-P2-2）：主内容区 .el-main 是内部滚动容器，body 锁不住它；锁屏期间拦截键盘滚动键（文本框、下拉内除外，保留光标移动）
    if (SCROLL_KEYS.includes(key)) {
        const tag = e.target && e.target.tagName ? String(e.target.tagName).toUpperCase() : ''
        return !isTextEntry(e.target) && tag !== 'SELECT'
    }
    return false
}

export const SCROLL_LOCK_CLASS = 'aps-shield-scroll-lock'

export const lockScroll = (doc = typeof document !== 'undefined' ? document : null) => {
    if (doc && doc.body && doc.body.classList) doc.body.classList.add(SCROLL_LOCK_CLASS)
}

export const unlockScroll = (doc = typeof document !== 'undefined' ? document : null) => {
    if (doc && doc.body && doc.body.classList) doc.body.classList.remove(SCROLL_LOCK_CLASS)
}

export const keyHandler = (e) => {
    if (shouldBlockKey(e)) {
        e.preventDefault()
        e.stopPropagation()
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
    }
}

// 锁屏期间记住的焦点与滚动位置（R-1226-13 第 2 点：解锁后恢复）
let active = false
let savedFocus = null
let savedScroll = null
let scrollWin = null
let savedInner = []

const winOf = (doc) => (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null)

// R2-P1-2：锁屏期间的滚动事件如果发生时原位置仍然可达，说明是业务主动定位（scrollTo / scrollIntoView），解锁后不回滚；
// 原位置已不可达（内容变短被浏览器钳制）的滚动不算业务定位，解锁后仍恢复。
const docMaxY = (doc, win) => {
    const se = doc && (doc.scrollingElement || doc.documentElement)
    if (!se || typeof se.scrollHeight !== 'number') return null
    const vh = (win && win.innerHeight) || se.clientHeight || 0
    return se.scrollHeight - vh
}
const onScroll = (e) => {
    if (!active || !savedScroll) return
    const doc = scrollWin && scrollWin.document ? scrollWin.document : savedScroll.doc
    const target = e && e.target
    const inner = savedInner.find(s => s.el === target)
    if (inner) {
        if (inner.business) return
        const el = inner.el
        const maxTop = typeof el.scrollHeight === 'number' && typeof el.clientHeight === 'number' ? el.scrollHeight - el.clientHeight : null
        if (maxTop === null || maxTop >= inner.top) inner.business = true
        return
    }
    if (savedScroll.business) return
    const isDocument = !target || target === doc || target === (doc && doc.documentElement) || target === (doc && doc.body) || target === scrollWin
    if (!isDocument) return
    const maxY = docMaxY(savedScroll.doc, scrollWin)
    if (maxY === null || maxY >= savedScroll.y) savedScroll.business = true
}

/**
 * 开启/关闭拦截；只在整页锁屏实际生效期间开启（由 ApsRequestShield 按 shieldPending > 0 调用）。
 * 开启：捕获阶段拦截激活键、锁 body 滚动，并记住当前焦点与文档滚动位置。
 * 关闭：解除拦截与滚动锁；如果锁屏期间焦点丢失（落到 body 或为空）且原元素仍在文档中，焦点回到原元素；
 *       如果文档滚动位置被改变，恢复到锁屏前的位置。业务代码在请求完成后主动移动的焦点（落在别的元素上）不覆盖。
 * 从未开启时调用关闭是空操作（第一批 apsNoShield 页面不受任何影响）。
 */
export const setGuard = (on, doc = typeof document !== 'undefined' ? document : null) => {
    if (!doc) return false
    const types = ['keydown', 'keypress', 'keyup']
    if (on) {
        if (active) return true
        active = true
        const win = winOf(doc)
        const ae = doc.activeElement
        savedFocus = ae && ae !== doc.body ? ae : null
        savedScroll = win ? {x: win.scrollX || 0, y: win.scrollY || 0, business: false, doc} : {x: 0, y: 0, business: true, doc}
        const inner = typeof doc.querySelectorAll === 'function' ? Array.from(doc.querySelectorAll(INNER_SCROLLERS) || []) : []
        savedInner = inner.map(el => ({el, top: el.scrollTop || 0, left: el.scrollLeft || 0, business: false}))
        for (const t of types) doc.addEventListener(t, keyHandler, true)
        scrollWin = win && typeof win.addEventListener === 'function' ? win : null
        if (scrollWin) scrollWin.addEventListener('scroll', onScroll, true)
        lockScroll(doc)
        return true
    }
    if (!active) return false
    active = false
    for (const t of types) doc.removeEventListener(t, keyHandler, true)
    unlockScroll(doc)
    if (scrollWin) scrollWin.removeEventListener('scroll', onScroll, true)
    scrollWin = null
    const win = winOf(doc)
    if (win && savedScroll && !savedScroll.business && ((win.scrollX || 0) !== savedScroll.x || (win.scrollY || 0) !== savedScroll.y) && typeof win.scrollTo === 'function') {
        win.scrollTo(savedScroll.x, savedScroll.y)
    }
    for (const s of savedInner) {
        if (s.business) continue
        if ((s.el.scrollTop || 0) !== s.top) s.el.scrollTop = s.top
        if ((s.el.scrollLeft || 0) !== s.left) s.el.scrollLeft = s.left
    }
    savedInner = []
    const now = doc.activeElement
    // 已隐藏的控件（v-show 关闭的弹窗等，getClientRects 为空）不再聚焦
    const visible = !(savedFocus && typeof savedFocus.getClientRects === 'function' && savedFocus.getClientRects().length === 0)
    if (savedFocus && visible && savedFocus.isConnected !== false && (!now || now === doc.body) && typeof savedFocus.focus === 'function') {
        savedFocus.focus({preventScroll: true})
    }
    savedFocus = null
    savedScroll = null
    return false
}

export const isGuardActive = () => active