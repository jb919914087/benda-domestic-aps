<script setup>
/**
 * 通用右侧抽屉（封装 el-drawer，direction=rtl）。
 * - 自绘头部（标题 / 副标题 / 关闭），底栏吸底（footer 插槽）。
 * - loading=true 时显示骨架覆盖层，内容区保持同尺寸（不改变抽屉尺寸）。
 * - dirty=true 时遮罩 / Esc / 关闭按钮不立即关闭：轻抖 + 行内确认（继续编辑 / 放弃）；
 *   确认条展开时再按 Esc 等同「继续编辑」。
 * - 打开并加载完成后，焦点落到第一个可编辑控件；关闭后的焦点还原由调用方按行 id 处理。
 * 本组件只负责呈现与关闭拦截，不含任何业务请求。
 */
import {computed, nextTick, ref, watch} from 'vue'

const props = defineProps({
  modelValue: {type: Boolean, default: false},
  title: {type: String, default: ''},
  subtitle: {type: String, default: ''},
  size: {type: String, default: 'min(720px, 100vw)'},
  loading: {type: Boolean, default: false},
  dirty: {type: Boolean, default: false},
  confirmText: {type: String, default: '有未保存的修改'}
})
const emit = defineEmits(['update:modelValue', 'opened', 'closed', 'discard'])

const bodyRef = ref(null)
const confirmOpen = ref(false)
const shaking = ref(false)
const keepRef = ref(null)
const closeRef = ref(null)
const rootRef = ref(null)
let lastFocus = null

const doClose = () => {
  confirmOpen.value = false
  emit('update:modelValue', false)
}

const shake = () => {
  shaking.value = false
  // 下一帧再加，保证连续触发时动画可重播
  requestAnimationFrame(() => {
    shaking.value = true
  })
}

const focusFirstEditable = () => {
  const root = bodyRef.value
  if (!root) return false
  // 优先文本输入框（下拉框会拦截 Esc，且禁用态的下拉输入框不可聚焦），其次其它可聚焦控件；以实际聚焦成功为准
  const groups = [
    '.el-input:not(.is-disabled) input.el-input__inner:not([disabled]):not([readonly]), .el-textarea:not(.is-disabled) textarea:not([disabled])',
    'input:not([disabled]):not([type=hidden]):not([readonly]), textarea:not([disabled]), button:not([disabled]), [tabindex="0"]'
  ]
  for (const sel of groups) {
    for (const el of root.querySelectorAll(sel)) {
      if (el.closest('.is-disabled')) continue
      el.focus({preventScroll: true})
      if (document.activeElement === el) return true
    }
  }
  return false
}

const requestClose = () => {
  if (confirmOpen.value) {
    // 第二次关闭请求（Esc/遮罩）= 继续编辑
    keepEditing()
    return
  }
  if (props.dirty) {
    lastFocus = document.activeElement
    confirmOpen.value = true
    shake()
    nextTick(() => keepRef.value?.focus({preventScroll: true}))
    return
  }
  doClose()
}

const keepEditing = () => {
  confirmOpen.value = false
  nextTick(() => {
    if (lastFocus && lastFocus.isConnected && bodyRef.value?.contains(lastFocus)) lastFocus.focus({preventScroll: true})
    else if (!focusFirstEditable()) closeRef.value?.focus()
  })
}

const discard = () => {
  emit('discard')
  doClose()
}

const onBeforeClose = () => {
  requestClose()
}

const onOpened = () => {
  emit('opened')
  onAutoFocus()
}

// EP 焦点陷阱先把焦点放到抽屉容器（点击瞬间即进入抽屉）；随后若数据已到位，再交给第一个可编辑控件
const onAutoFocus = () => {
  // EP 在派发该事件后才把焦点放到容器，这里排到下一个任务再接管
  setTimeout(() => {
    if (props.modelValue && !props.loading) focusFirstEditable()
  }, 0)
}

// 数据到位后（loading 由 true → false）把焦点交给第一个可编辑控件
watch(() => props.loading, (now, was) => {
  if (was && !now && props.modelValue) nextTick(focusFirstEditable)
})

watch(() => props.modelValue, (v) => {
  if (!v) confirmOpen.value = false
})

const innerStyle = computed(() => ({}))

defineExpose({requestClose, shake, bodyRef})
</script>

<template>
  <el-drawer
      :model-value="modelValue"
      direction="rtl"
      :size="size"
      :with-header="false"
      :lock-scroll="false"
      :close-on-click-modal="true"
      :close-on-press-escape="true"
      :before-close="onBeforeClose"
      modal-class="aps-scrim"
      @opened="onOpened"
      @open-auto-focus="onAutoFocus"
      @closed="emit('closed')"
  >
    <div ref="rootRef" class="aps-drawer-root" :class="{'is-shaking': shaking}" tabindex="-1" :style="innerStyle"
         @animationend="shaking = false">
      <header class="aps-drawer-head">
        <div class="aps-drawer-titles">
          <h2 class="aps-drawer-title">{{ title }}</h2>
          <div class="aps-drawer-sub" v-if="subtitle">{{ subtitle }}</div>
        </div>
        <button ref="closeRef" type="button" class="aps-drawer-x" aria-label="关闭" @click="requestClose">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        </button>
      </header>
      <slot name="nav"></slot>
      <div ref="bodyRef" class="aps-drawer-body" :aria-busy="loading ? 'true' : 'false'">
        <div class="aps-drawer-content" :class="{'is-loading': loading}">
          <slot></slot>
        </div>
        <div class="aps-drawer-skeleton" v-if="loading" aria-hidden="true">
          <slot name="skeleton">
            <span class="aps-skeleton-bar" v-for="n in 8" :key="n" :style="{width: (n % 3 === 0 ? '40%' : '78%')}"></span>
          </slot>
        </div>
      </div>
      <div class="aps-drawer-confirm" :class="{'is-open': confirmOpen}" role="alert">
        <div class="aps-drawer-confirm-inner" :inert="confirmOpen ? undefined : ''">
          <span class="aps-drawer-confirm-text">{{ confirmText }}</span>
          <span class="aps-drawer-confirm-actions">
            <button ref="keepRef" type="button" class="aps-btn" @click="keepEditing">继续编辑</button>
            <button type="button" class="aps-btn is-danger" @click="discard">放弃修改</button>
          </span>
        </div>
      </div>
      <footer class="aps-drawer-foot" v-if="$slots.footer">
        <slot name="footer"></slot>
      </footer>
    </div>
  </el-drawer>
</template>

<style lang="less">
/* 非 scoped：el-drawer 会 teleport 到 body */
.aps-scrim .el-drawer {
  --el-drawer-padding-primary: 0;
  max-width: 100vw;
  outline: 0;
  contain: layout paint;
  background: #fff;
}

.aps-scrim .el-drawer__body {
  padding: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.aps-drawer-root {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  outline: 0;
  color: var(--aps-text);

  &.is-shaking {
    animation: aps-shake-x var(--aps-dur-shake) var(--aps-ease-out);
  }
}

.aps-drawer-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 20px 12px;
  border-bottom: 1px solid var(--aps-border);
}

.aps-drawer-titles {
  flex: 1;
  min-width: 0;
}

.aps-drawer-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.aps-drawer-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--aps-text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aps-drawer-x {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--aps-text-3);
  cursor: pointer;
  transition: background-color var(--aps-dur-instant) var(--aps-ease-out), color var(--aps-dur-instant) var(--aps-ease-out);

  &:hover {
    background: #f1f5f9;
    color: var(--aps-text);
  }

  &:focus-visible {
    outline: 2px solid var(--aps-focus);
    outline-offset: 2px;
  }
}

.aps-drawer-body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding: 16px 20px;
}

.aps-drawer-content {
  transition: opacity var(--aps-dur-fast) var(--aps-ease-out);

  &.is-loading {
    opacity: 0;
    pointer-events: none;
  }
}

.aps-drawer-skeleton {
  position: absolute;
  inset: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  animation: aps-fade-in var(--aps-dur-fast) var(--aps-ease-out);

  .aps-skeleton-bar {
    height: 14px;
  }
}

.aps-drawer-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid var(--aps-border);
  background: #fff;
}

.aps-drawer-confirm {
  flex: none;
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--aps-dur-fast) var(--aps-ease-inout);

  &.is-open {
    grid-template-rows: 1fr;
  }
}

.aps-drawer-confirm-inner {
  min-height: 0;
  overflow: hidden;
  visibility: hidden;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 20px;
  background: #fff7ed;
  border-top: 1px solid #fed7aa;
  color: #9a3412;
  font-size: 13px;
  transition: visibility 0s linear var(--aps-dur-fast);
}

.aps-drawer-confirm.is-open .aps-drawer-confirm-inner {
  visibility: visible;
  padding-top: 8px;
  padding-bottom: 8px;
  transition: visibility 0s;
}

.aps-drawer-confirm-actions {
  display: inline-flex;
  gap: 8px;
}

.aps-btn {
  height: 28px;
  padding: 0 12px;
  border: 1px solid var(--aps-border);
  border-radius: 6px;
  background: #fff;
  color: var(--aps-text-2);
  font-size: 13px;
  cursor: pointer;
  transition: background-color var(--aps-dur-instant) var(--aps-ease-out);

  &:hover {
    background: #f8fafc;
  }

  &.is-danger {
    border-color: #fecaca;
    color: var(--aps-danger);
  }

  &:focus-visible {
    outline: 2px solid var(--aps-focus);
    outline-offset: 2px;
  }
}
</style>
