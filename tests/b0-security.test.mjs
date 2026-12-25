import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.APS_TEST_ROOT || path.resolve(__dirname, '..')

const readRepoFile = (relPath) =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8')

// Shared mock state for importing real src/utils/index.js
const b0Mock = {
  loginCalls: [],
  loginResponse: {
    data: {
      token: 'SYNTHETIC_SESSION_TOKEN',
      userInfo: { id: 1, name: 'synthetic-user' },
      brand: '1',
      shop: { id: 10 },
      advisor: { id: 20 },
      shopIds: [10],
      permissions: ['part'],
    },
  },
  setTokenCalls: [],
  storedToken: null,
  indmsCalls: [],
  messages: [],
  postMessages: [],
  windowOpenCalls: [],
  localStorageMap: new Map(),
}

const b0MockModules = {
  'b0mock:login': `
    export const login = async (payload) => {
      globalThis.__b0Mock.loginCalls.push(payload)
      return globalThis.__b0Mock.loginResponse
    }
  `,
  'b0mock:auth': `
    export const getToken = () => globalThis.__b0Mock.storedToken
    export const setToken = (t) => {
      globalThis.__b0Mock.setTokenCalls.push(t)
      globalThis.__b0Mock.storedToken = t
    }
  `,
  'b0mock:store': `
    export const useAppStore = () => ({
      setIndms: (val) => globalThis.__b0Mock.indmsCalls.push(val)
    })
  `,
  'b0mock:clipboard': `
    export default () => ({ toClipboard: async () => {} })
  `,
  'b0mock:acc': `
    export const listAccType = async () => ({ data: [] })
  `,
  'b0mock:co': `
    export const exportCoDetailByCoId = async () => ({})
  `,
  'b0mock:router': `
    export const useRouter = () => ({})
  `,
  'b0mock:vue': `
    export const ref = (v) => ({ value: v })
    export const h = (type, props, children) => ({ __vnode: true, type, props, children })
  `,
}

globalThis.__b0Mock = b0Mock

if (!globalThis.__b0HooksRegistered) {
  module.registerHooks({
    resolve(specifier, context, nextResolve) {
      const map = {
        '@/api/login': 'b0mock:login',
        '@/utils/auth': 'b0mock:auth',
        '@/Stores/App': 'b0mock:store',
        'vue-clipboard3': 'b0mock:clipboard',
        '@/api/acc': 'b0mock:acc',
        '@/api/co': 'b0mock:co',
        'vue-router': 'b0mock:router',
        'vue': 'b0mock:vue',
      }
      if (map[specifier]) {
        return { url: map[specifier], shortCircuit: true }
      }
      return nextResolve(specifier, context)
    },
    load(url, context, nextLoad) {
      if (b0MockModules[url]) {
        return { format: 'module', source: b0MockModules[url], shortCircuit: true }
      }
      return nextLoad(url, context)
    },
  })
  globalThis.__b0HooksRegistered = true
}

function resetMocks(href = 'https://aps.example.com/#/po') {
  b0Mock.loginCalls = []
  b0Mock.setTokenCalls = []
  b0Mock.storedToken = null
  b0Mock.indmsCalls = []
  b0Mock.messages = []
  b0Mock.postMessages = []
  b0Mock.windowOpenCalls = []
  b0Mock.localStorageMap.clear()

  const locationObj = { href }
  globalThis.location = locationObj
  globalThis.window = {
    location: locationObj,
    open: (url, target) => b0Mock.windowOpenCalls.push({ url, target }),
  }
  globalThis.parent = {
    postMessage: (param, origin) => b0Mock.postMessages.push({ param, origin }),
  }
  globalThis.localStorage = {
    getItem: (k) => (b0Mock.localStorageMap.has(k) ? b0Mock.localStorageMap.get(k) : null),
    setItem: (k, v) => b0Mock.localStorageMap.set(k, String(v)),
  }
  globalThis.ElMessage = (opts) => b0Mock.messages.push(opts)
}

function captureConsole() {
  const calls = []
  const orig = {}
  for (const method of ['log', 'info', 'warn', 'debug']) {
    orig[method] = console[method]
    console[method] = (...args) => calls.push({ method, args })
  }
  return {
    calls,
    restore() {
      for (const method of ['log', 'info', 'warn', 'debug']) {
        console[method] = orig[method]
      }
    },
  }
}

resetMocks()
const utilsUrl = pathToFileURL(path.join(ROOT, 'src/utils/index.js')).href
const utils = await import(utilsUrl)

// 1. TextPlus safe rendering & semantics
test('TextPlus removes v-html and renders lines as plain text with preserved semantics', () => {
  const src = readRepoFile('src/components/TextPlus/index.vue')
  assert.doesNotMatch(src, /\bv-html\b/)
  assert.doesNotMatch(src, /\binnerHTML\b/)
  assert.doesNotMatch(src, /\bouterHTML\b/)
  assert.doesNotMatch(src, /document\.write/)
  assert.doesNotMatch(src, /`<div class=/)

  assert.match(src, /\{\{\s*item\.text\s*\}\}/)
  assert.match(src, /v-for="\(item, index\) in lines"/)
  assert.match(src, /'text-line-selected':\s*item\.selected/)
  assert.match(src, /emit\('line-click',\s*lineText\)/)
  assert.match(src, /defineEmits\(\['line-click'\]\)/)
  assert.match(src, /white-space:\s*pre-wrap/)
  assert.match(src, /\.text-line-selected/)
  assert.match(src, /\.hover-line/)
})

test('TextPlus line computation preserves XSS payloads verbatim, newlines, and highlight threshold', () => {
  const src = readRepoFile('src/components/TextPlus/index.vue')
  const match = src.match(/const lines = computed\(\(\) => \{([\s\S]*?)\n\}\)/)
  assert.ok(match, 'lines computed block must exist in TextPlus')

  const computeLines = new Function('props', match[1])
  const xssLines = [
    '<img src=x onerror=alert(1)>',
    '',
    '<script>alert(1)</script> trace-id-9988',
    'normal line trace',
  ].join('\n')

  const resShort = computeLines({ text: xssLines, lineText: 'trac' })
  assert.equal(resShort.length, 4)
  assert.equal(resShort[0].text, '<img src=x onerror=alert(1)>')
  assert.equal(resShort[1].text, '')
  assert.equal(resShort[2].text, '<script>alert(1)</script> trace-id-9988')
  assert.equal(resShort[2].selected, false, 'search text length <= 4 must not highlight')

  const resMatch = computeLines({ text: xssLines, lineText: 'trace-id' })
  assert.equal(resMatch[0].selected, false)
  assert.equal(resMatch[2].selected, true, 'matching line with length > 4 must highlight')
  assert.equal(resMatch[3].selected, false)

  const resUndef = computeLines({ text: undefined, lineText: 'trace-id' })
  assert.deepEqual(resUndef, [{ text: '', selected: false }])
})

// 2. Similar HTML sinks verification
test('JSON view highlightJson escapes HTML metacharacters before adding span tags', () => {
  const src = readRepoFile('src/views/JSON/index.vue')
  const fnMatch = src.match(/const highlightJson = \(jsonStr\) => \{([\s\S]*?)\n\};/)
  assert.ok(fnMatch, 'highlightJson must exist in JSON/index.vue')
  const highlightJson = new Function('jsonStr', fnMatch[1])

  const payload = JSON.stringify({
    msg: '<img src=x onerror=alert(1)>',
    tag: '<script>alert(1)</script>',
  }, null, 2)
  const html = highlightJson(payload)

  assert.doesNotMatch(html, /<img/i)
  assert.doesNotMatch(html, /<script/i)
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.match(html, /<span class="key">/)
  assert.match(html, /<span class="string">/)
})

test('Help view only renders a static literal string', () => {
  const src = readRepoFile('src/views/Help/index.vue')
  assert.match(src, /helpRef\.value\s*=\s*"help\.data\.content"/)
  assert.doesNotMatch(src, /route\.query|fetch\(|axios|request\(/)
})

test('getDebugId renders URL via safe VNode without dangerouslyUseHTMLString or inline onclick', () => {
  const src = readRepoFile('src/utils/index.js')
  assert.doesNotMatch(src, /dangerouslyUseHTMLString/)
  assert.doesNotMatch(src, /onclick="openLog/)

  resetMocks()
  b0Mock.localStorageMap.set('DebugId', '42')
  const hostileUrl = "/part/<img src=x onerror=alert(1)>');alert(1)//"

  const id = utils.getDebugId({ url: hostileUrl })
  assert.equal(id, 42)
  assert.equal(b0Mock.messages.length, 1)

  const msg = b0Mock.messages[0]
  assert.equal(msg.dangerouslyUseHTMLString, undefined)
  assert.equal(msg.type, 'info')
  assert.equal(msg.duration, 5000)
  assert.equal(msg.message.__vnode, true)
  assert.equal(msg.message.type, 'a')
  assert.equal(msg.message.children, hostileUrl)

  msg.message.props.onClick()
  assert.deepEqual(b0Mock.windowOpenCalls, [
    { url: '/#/log?keyword=' + encodeURIComponent(hostileUrl), target: '_blank' },
  ])

  b0Mock.messages = []
  assert.equal(utils.getDebugId({ url: '/sql' }), null)
  assert.equal(b0Mock.messages.length, 0)
})

// 3. Credential / full URL console.log removal & contract preservation
test('utils/index.js and Login/index.vue contain no credential/URL console.log calls', () => {
  const utilsSrc = readRepoFile('src/utils/index.js')
  assert.doesNotMatch(utilsSrc, /console\.log\(/)
  assert.doesNotMatch(utilsSrc, /console\.log\s*\(\s*['"]postDMSOpenTab['"]/)
  assert.doesNotMatch(utilsSrc, /console\.log\s*\(\s*['"]dms token['"]/)

  const loginSrc = readRepoFile('src/views/Login/index.vue')
  assert.doesNotMatch(loginSrc, /console\.log\(\s*'login'/)
})

test('postDMSOpenTab emits exact postMessage contract with zero console output (with token and token=null)', () => {
  // With synthetic URL token (matching stored token so no background autologin timer leaks)
  resetMocks('https://aps.example.com/#/po?token=SYNTHETIC_FAKE_TOKEN_000')
  b0Mock.storedToken = 'SYNTHETIC_FAKE_TOKEN_000'
  const spy = captureConsole()
  try {
    utils.postDMSOpenTab('/dms/po', '/detailPo?id=123')
  } finally {
    spy.restore()
  }

  assert.equal(spy.calls.length, 0, 'postDMSOpenTab must not log tokens or URLs')
  assert.equal(b0Mock.postMessages.length, 2)
  assert.equal(b0Mock.postMessages[0].origin, 'https://dms.bendamotor.cn')
  assert.equal(b0Mock.postMessages[1].origin, 'https://dmstest.bendamotor.cn')
  assert.deepEqual(Object.keys(b0Mock.postMessages[0].param), ['dmsUrl', 'iframeUrl'])
  assert.deepEqual(b0Mock.postMessages[0].param, {
    dmsUrl: '/dms/po',
    iframeUrl: 'https://aps.example.com/#/detailPo?id=123&token=SYNTHETIC_FAKE_TOKEN_000',
  })
  assert.deepEqual(b0Mock.postMessages[1].param, b0Mock.postMessages[0].param)

  // Without URL token: :139 token=null contract must remain intact
  resetMocks('https://aps.example.com/#/po')
  const spyNoToken = captureConsole()
  try {
    utils.postDMSOpenTab('/dms/po', '/detailPo?id=456')
  } finally {
    spyNoToken.restore()
  }

  assert.equal(spyNoToken.calls.length, 0)
  assert.equal(
    b0Mock.postMessages[0].param.iframeUrl,
    'https://aps.example.com/#/detailPo?id=456&token=null',
    ':139 token=null behavior must remain unaltered'
  )
})

test('autologin preserves login flow without logging token or location.href', async () => {
  resetMocks('https://aps.example.com/#/login?token=SYNTHETIC_FAKE_TOKEN_001')
  const spy = captureConsole()
  try {
    utils.autologin()
    await new Promise((resolve) => setTimeout(resolve, 150))
  } finally {
    spy.restore()
  }

  assert.equal(spy.calls.length, 0, 'autologin must not log tokens or location.href')
  assert.deepEqual(b0Mock.loginCalls, [{ token: 'SYNTHETIC_FAKE_TOKEN_001' }])
  assert.deepEqual(b0Mock.setTokenCalls, ['SYNTHETIC_SESSION_TOKEN'])
  assert.equal(b0Mock.localStorageMap.get('permissions'), JSON.stringify(['part']))
  assert.ok(b0Mock.indmsCalls.every((v) => v === true))
})
