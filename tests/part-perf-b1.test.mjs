// 事项168 B-1（100 行翻页性能 + 进页 CLS）：Part/index.vue 的源码护栏与按需挂载逻辑的隔离单测。
// - CLS：首屏 chips 行占位；骨架行数 = 默认每页条数、行高与真实行一致（52px）。
// - 翻页渲染：行内“更多”el-dropdown 只在用到的那一行挂载，平时是外观相同的按钮；键盘按键与 el-dropdown 默认 trigger-keys 一致。
// - 不改默认每页条数、页大小选项、菜单项与命令。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')
const src = fs.readFileSync(path.join(ROOT, 'src/views/Part/index.vue'), 'utf8').replace(/\r\n/g, '\n')
const tpl = src.slice(src.indexOf('<template>'))

test('CLS: chips row space is reserved during the first load and hidden from assistive tech', () => {
  assert.match(tpl, /<div class="aps-applied" v-if="appliedFilters\.length">/)
  assert.match(tpl, /<div class="aps-applied aps-applied-reserve" v-else-if="firstLoad" aria-hidden="true">/)
  assert.match(src, /\.aps-applied-reserve \{\s*visibility: hidden;\s*\}/)
})

test('CLS: skeleton row count follows the default page size and the real row height (52px)', () => {
  assert.match(tpl, /<ApsSkeletonRows v-if="firstLoad" :rows="paging\.pageSize" :row-height="52"\/>/)
  assert.match(src, /:deep\(\.el-table__row\) \{\s*height: 52px;/)
  assert.match(src, /pageSize: 10,/, 'default page size unchanged')
  assert.match(tpl, /:page-sizes="\[10, 20, 50, 100\]"/, 'page size options unchanged')
})

test('row "更多": el-dropdown is mounted on demand, the placeholder button looks and is disabled the same way', () => {
  assert.match(tpl, /<el-dropdown v-if="moreMounted\[scope\.row\.id\]" :ref="setMoreDropdown" trigger="click" :persistent="false"/)
  const placeholder = tpl.match(/<el-button v-else size="small" type="primary" link data-act="more" :disabled="!!deleting\[scope\.row\.id\]"[\s\S]*?<\/el-button>/)
  assert.ok(placeholder, 'v-else placeholder button right after the dropdown')
  assert.match(placeholder[0], /aria-haspopup="menu"/)
  assert.match(placeholder[0], /@click="openMore\(scope\.row\)"/)
  assert.match(placeholder[0], /@keydown="\(e\) => moreKeydown\(e, scope\.row\)"/)
  assert.match(placeholder[0], /更多<el-icon\s+class="el-icon--right"><arrow-down\/><\/el-icon>/)
  // 菜单项与命令不变
  for (const item of ['command="parts"', 'command="relation"', 'command="log"', 'command="delete" divided class="aps-danger"']) assert.ok(tpl.includes(item), item)
  assert.match(tpl, /@command="\(cmd\) => moreCommand\(cmd, scope\.row\)"/)
})

test('row "更多": keyboard keys match el-dropdown default trigger-keys', async () => {
  const aria = await import(pathToFileURL(path.join(ROOT, 'node_modules/element-plus/es/constants/aria.mjs')).href)
  const E = aria.EVENT_CODE
  const m = src.match(/const MORE_KEYS = \[([^\]]*)\]/)
  assert.ok(m)
  const keys = m[1].split(',').map((s) => s.trim().replace(/'/g, ''))
  assert.deepEqual(keys, [E.enter, E.numpadEnter, E.space, E.down])
})

// 隔离执行 openMore / moreKeydown：从源码抽出函数体，在受控作用域里运行（不加载 Vue SFC）
const block = src.slice(src.indexOf('const moreMounted = reactive({})'), src.indexOf('// 行点击不再切换选中'))
const makeScope = () => {
  const log = []
  const state = { deleting: {}, dropdown: null, triggers: {} }
  const reactive = (o) => o
  const nextTick = async () => { log.push('tick') }
  const focusRowAct = (id, act) => { log.push('focus:' + id + ':' + act); return true }
  const document = { querySelector: (sel) => { const m = sel.match(/aps-row-(\d+)/); return m ? state.triggers[m[1]] : null } }
  class KeyboardEvent { constructor(type, init) { this.type = type; Object.assign(this, init) } }
  const fn = new Function('reactive', 'nextTick', 'focusRowAct', 'document', 'KeyboardEvent', 'deleting', 'state',
    block + '\nreturn { moreMounted, openMore, moreKeydown, setMoreDropdown, MORE_KEYS }')
  const api = fn(reactive, nextTick, focusRowAct, document, KeyboardEvent, state.deleting, state)
  return { api, log, state }
}

test('openMore by click: mounts only that row, keeps at most one mounted row, focuses the trigger, then opens', async () => {
  const { api, log } = makeScope()
  let opened = 0
  // 模拟挂载：nextTick 时模板会调用 :ref
  const p = api.openMore({ id: 7 })
  api.setMoreDropdown({ handleOpen: () => { opened += 1 } })
  await p
  assert.deepEqual({ ...api.moreMounted }, { 7: true })
  assert.deepEqual(log, ['tick', 'focus:7:more'])
  assert.equal(opened, 1)
  const q = api.openMore({ id: 9 })
  api.setMoreDropdown({ handleOpen: () => { opened += 1 } })
  await q
  assert.deepEqual({ ...api.moreMounted }, { 9: true }, 'the previous row goes back to the light placeholder')
  assert.equal(opened, 2)
})

test('openMore by keyboard: hands the same key to the el-dropdown trigger instead of opening silently', async () => {
  const { api, state } = makeScope()
  const sent = []
  state.triggers['5'] = { dispatchEvent: (e) => { sent.push(e) } }
  let opened = 0
  const e = { code: 'ArrowDown', prevented: false, preventDefault() { this.prevented = true } }
  api.moreKeydown(e, { id: 5 })
  api.setMoreDropdown({ handleOpen: () => { opened += 1 } })
  await new Promise((r) => setImmediate(r))
  assert.equal(e.prevented, true)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].type, 'keydown')
  assert.equal(sent[0].code, 'ArrowDown')
  assert.equal(sent[0].bubbles, true)
  assert.equal(opened, 0, 'keyboard path lets el-dropdown open and focus the menu itself')
  const space = { code: 'Space', preventDefault() {} }
  api.moreKeydown(space, { id: 5 })
  await new Promise((r) => setImmediate(r))
  assert.equal(sent.at(-1).key, ' ')
})

test('other keys are ignored and a row being deleted never mounts the menu', async () => {
  const { api, state } = makeScope()
  const tab = { code: 'Tab', prevented: false, preventDefault() { this.prevented = true } }
  api.moreKeydown(tab, { id: 3 })
  assert.equal(tab.prevented, false)
  assert.deepEqual({ ...api.moreMounted }, {})
  state.deleting[4] = true
  await api.openMore({ id: 4 })
  assert.deepEqual({ ...api.moreMounted }, {})
})
