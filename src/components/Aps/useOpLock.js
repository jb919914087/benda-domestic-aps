import {reactive} from 'vue'

/**
 * 按业务对象（如配件 id）共享的“操作进行中”锁（事项168 C1 整改）。
 * 同一 key 的保存、删除、状态切换互斥：前一个请求未结束时，后一个直接被拒绝，
 * 避免旧快照的整行提交覆盖新数据。纯前端保护，不新增后端规则。
 * 模块级单例：列表页与抽屉组件共用同一份状态。
 */
const locks = reactive({})
const results = reactive({})

const norm = (key) => (key === undefined || key === null || key === '' ? null : String(key))

export function tryLock(key, op) {
    const k = norm(key)
    if (k === null) return true
    if (locks[k]) return false
    locks[k] = op || 'busy'
    return true
}

export function release(key, ok) {
    const k = norm(key)
    if (k === null) return
    delete locks[k]
    if (ok !== undefined) results[k] = {ok: !!ok, at: Date.now()}
}

export function lockedBy(key) {
    const k = norm(key)
    return k === null ? '' : (locks[k] || '')
}

export function isLocked(key) {
    return !!lockedBy(key)
}

export function lastResult(key) {
    const k = norm(key)
    return k === null ? null : (results[k] || null)
}

export const OP_LABEL = {save: '保存', delete: '删除', status: '状态切换'}
