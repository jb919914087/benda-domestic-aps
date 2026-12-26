/**
 * ApsRequestShield 的键盘与滚动拦截（审核 a3d656a P1-3）。
 * 整页锁定期间：
 * - 拦截会“激活”控件的按键：Enter / NumpadEnter（任何位置，含输入框回车提交），Space（文本输入框与多行文本内除外，
 *   这样已聚焦的按钮、链接、开关、复选框不会被键盘重复触发）；其他按键（输入文字、Tab 等）不受影响，和原遮罩一致。
 * - 锁定文档滚动（与原 ElLoading lock: true 给 body 加 overflow hidden 的做法一致）。
 * 纯函数 + 可注入 document，便于单测。
 */
const TEXT_INPUT_TYPES = ['text', 'search', 'email', 'number', 'password', 'tel', 'url', '']

export const isTextEntry = (el) => {
    if (!el || !el.tagName) return false
    const tag = String(el.tagName).toUpperCase()
    if (tag === 'TEXTAREA') return true
    if (tag === 'INPUT') return TEXT_INPUT_TYPES.includes(String(el.type || '').toLowerCase())
    return el.isContentEditable === true
}

export const shouldBlockKey = (e) => {
    if (!e) return false
    const key = e.key
    const code = e.code
    if (key === 'Enter' || code === 'Enter' || code === 'NumpadEnter') return true
    if (key === ' ' || key === 'Spacebar' || code === 'Space') return !isTextEntry(e.target)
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

const winOf = (doc) => (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null)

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
        savedScroll = win ? {x: win.scrollX || 0, y: win.scrollY || 0} : null
        for (const t of types) doc.addEventListener(t, keyHandler, true)
        lockScroll(doc)
        return true
    }
    if (!active) return false
    active = false
    for (const t of types) doc.removeEventListener(t, keyHandler, true)
    unlockScroll(doc)
    const win = winOf(doc)
    if (win && savedScroll && ((win.scrollX || 0) !== savedScroll.x || (win.scrollY || 0) !== savedScroll.y) && typeof win.scrollTo === 'function') {
        win.scrollTo(savedScroll.x, savedScroll.y)
    }
    const now = doc.activeElement
    if (savedFocus && savedFocus.isConnected !== false && (!now || now === doc.body) && typeof savedFocus.focus === 'function') {
        savedFocus.focus({preventScroll: true})
    }
    savedFocus = null
    savedScroll = null
    return false
}

export const isGuardActive = () => active