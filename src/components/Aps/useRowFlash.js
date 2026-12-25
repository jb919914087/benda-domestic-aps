import {reactive} from 'vue'

/**
 * 行级瞬时状态：成功高亮（800ms）、失败抖动。
 * 只切 class，动画由 CSS（motion.less 的 aps-flash / aps-shake-x）完成。
 */
export function useRowFlash(duration = 800) {
  const flashing = reactive({})
  const shaking = reactive({})
  const timers = {}

  const mark = (bucket, key, ms) => {
    bucket[key] = true
    clearTimeout(timers[bucket === flashing ? 'f' + key : 's' + key])
    timers[bucket === flashing ? 'f' + key : 's' + key] = setTimeout(() => {
      delete bucket[key]
    }, ms)
  }

  const flash = (id) => mark(flashing, id, duration)
  const shake = (id) => mark(shaking, id, 260)
  const isFlashing = (id) => !!flashing[id]
  const isShaking = (id) => !!shaking[id]

  return {flash, shake, isFlashing, isShaking}
}