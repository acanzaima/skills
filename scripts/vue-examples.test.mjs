import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import ts from 'typescript'
import * as vue from 'vue'
import { parse, compileScript, version as compilerVersion } from '@vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'

const root = new URL('../skills/vue-composition-api-best-practices/', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const vueBindings = Object.fromEntries(
  ['ref', 'computed', 'watch', 'watchEffect', 'shallowRef', 'onScopeDispose', 'toValue'].map(name => [name, vue[name]]),
)

// Test the actual documentation code; project APIs are injected at the boundary.
// Runtime tests transpile examples. A separate vue-tsc fixture checks selected public types.
function codeBlock(file, heading) {
  const text = read(file)
  const start = text.indexOf(heading)
  assert.ok(start >= 0, `Missing heading: ${heading}`)
  const match = text.slice(start).match(/```(?:typescript|ts|vue)\r?\n([\s\S]*?)```/)
  assert.ok(match, `Missing code block: ${heading}`)
  return match[1]
}

function block(file, heading) {
  return codeBlock(file, heading).replace(/<\/?script[^>]*>/g, '')
}

function evaluate(source, bindings, result) {
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  return new Function('exports', 'require', ...Object.keys(bindings), `${js}\nreturn ${result}`)(
    {}, name => {
      assert.equal(name, 'vue', `Unexpected uninjected import: ${name}`)
      return vue
    }, ...Object.values(bindings),
  )
}

function exampleFunction(file, heading, name, bindings = {}) {
  const source = block(file, heading)
  const ast = ts.createSourceFile('example.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const declaration = ast.statements.find(node =>
    (ts.isFunctionDeclaration(node) && node.name?.text === name) ||
    (ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(ast) === name)),
  )
  assert.ok(declaration, `Missing function: ${name}`)
  return evaluate(declaration.getText(ast), { ...vueBindings, ...bindings }, name)
}

function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

// A real Vue component instance without a browser DOM, for props/model lifecycle tests.
const renderer = vue.createRenderer({
  insert() {}, remove() {}, patchProp() {}, setText() {}, setElementText() {},
  createElement: () => ({}), createText: () => ({}), createComment: () => ({}),
  parentNode: () => null, nextSibling: () => null,
})

function inlineComponent(source, bindings, isProd = false) {
  const { descriptor, errors } = parse(source)
  assert.deepEqual(errors, [])
  const compiled = compileScript(descriptor, { id: 'fixture', genDefaultAs: 'Component', inlineTemplate: true, isProd })
  return evaluate(`${compiled.content}\nexport default Component`, bindings, 'exports.default')
}

function component(script, exposed, bindings = {}) {
  const source = `<script setup lang="ts">${script}\ndefineExpose(${exposed})</script>`
  const compiled = compileScript(parse(source).descriptor, { id: 'fixture', genDefaultAs: 'Component' })
  const result = evaluate(`${compiled.content}\nexport default Component`, bindings, 'exports.default')
  result.render = () => null
  return result
}

test('getter search clears pending results, ignores stale errors and stops on disposal', async t => {
  const requests = []
  const useSearch = exampleFunction('reference/feature-extraction.md', '### 2. 接受 Ref', 'useSearch', {
    searchAPI: (query, options) => {
      const task = { ...deferred(), query, signal: options.signal }
      requests.push(task)
      return task.promise // deliberately ignores abort
    },
  })
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const query = vue.ref('a')
  const state = scope.run(() => useSearch(() => query.value))
  query.value = ''
  await vue.nextTick()
  assert.equal(requests[0].signal.aborted, true)
  requests[0].resolve(['stale'])
  await vue.nextTick()
  assert.deepEqual(state.results.value, [])
  query.value = 'b'
  await vue.nextTick()
  query.value = 'c'
  await vue.nextTick()
  requests[2].resolve(['current'])
  await vue.nextTick()
  requests[1].reject(new Error('stale error'))
  await vue.nextTick()
  assert.deepEqual(state.results.value, ['current'])
  assert.equal(state.error.value, null)
  query.value = 'd'
  await vue.nextTick()
  scope.stop()
  assert.equal(requests[3].signal.aborted, true)
  requests[3].resolve(['disposed'])
  await vue.nextTick()
  assert.deepEqual(state.results.value, ['current'])
})

test('parallel storage stays loading until success and failure both settle', async () => {
  const first = deferred(), second = deferred()
  const useStorage = exampleFunction('reference/composable-design-patterns.md', '### 模式 4：异步资源', 'useLocalForage', {
    localforage: { createInstance: () => ({ getItem: () => first.promise, setItem: () => second.promise }) },
  })
  const storage = useStorage('test')
  const get = storage.getItem('a'), set = storage.setItem('b', 2)
  const rejected = assert.rejects(set, /write failed/)
  assert.equal(storage.loading.value, true)
  first.resolve(1)
  assert.equal(await get, 1)
  assert.equal(storage.loading.value, true)
  second.reject(new Error('write failed'))
  await rejected
  assert.equal(storage.loading.value, false)
})

test('dynamic component example ignores an import that completes after selection changes', async t => {
  const loading = deferred()
  const condition = vue.ref(true), LightComponent = { name: 'light' }
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const source = block('reference/reactivity-performance.md', '### 动态 import + shallowRef')
    .replace("import('./HeavyComponent.vue')", 'loadComponent()')
  const state = scope.run(() => evaluate(source, {
    ...vueBindings, condition, LightComponent, loadComponent: () => loading.promise,
  }, '({ activeCom, loadError })'))
  condition.value = false
  await vue.nextTick()
  assert.equal(state.activeCom.value, LightComponent)
  loading.resolve({ default: { name: 'heavy' } })
  await vue.nextTick()
  assert.equal(state.activeCom.value, LightComponent)
  assert.equal(state.loadError.value, null)
})

test('list request identity owns data, errors and loading across overlap and disposal', async t => {
  const requests = []
  const useList = exampleFunction('examples/sfc-refactor.md', '## 重构后', 'useProjectList', {
    fetchProjectList: (params, { signal }) => {
      const task = { ...deferred(), params, signal }
      requests.push(task)
      return task.promise
    },
  })
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() => useList({ getPage: () => ({ page: 2, pageSize: 20 }), getProjectId: () => 'p' }))
  const a = state.fetchList(), b = state.fetchList()
  assert.equal(requests[0].signal.aborted, true)
  requests[0].resolve({ list: ['old'], total: 1 })
  await a
  assert.equal(state.loading.value, true)
  assert.deepEqual(state.rows.value, [])
  requests[1].resolve({ list: ['new'], total: 2 })
  await b
  assert.equal(state.loading.value, false)
  assert.deepEqual(state.rows.value, ['new'])
  assert.deepEqual(requests[1].params, { projectId: 'p', keyword: '', page: 2, pageSize: 20 })
  const c = state.fetchList()
  requests[2].reject(new Error('current error'))
  await c
  assert.equal(state.error.value.message, 'current error')
  const d = state.fetchList()
  scope.stop()
  assert.equal(requests[3].signal.aborted, true)
  requests[3].resolve({ list: ['disposed'], total: 3 })
  await d
  await state.fetchList()
  assert.equal(requests.length, 4)
  assert.deepEqual(state.rows.value, ['new'])
})

test('page icons preserve input, handle missing pages and reject duplicate keys', () => {
  const store = {
    selectCategory: { key: 'p' }, pageIconMap: {},
    addPageIconInfo(page) { this.pageIconMap[page] = [] },
    updatePageIconInfo(page, icons) { this.pageIconMap[page] = icons },
  }
  const useIcons = exampleFunction('reference/use-function-pattern.md', '### 4. Store 桥接模式', 'usePageIcon', {
    useAppStore: () => store,
  })
  let id = 0
  const icons = useIcons(() => `id-${id++}`)
  const input = Object.freeze({ type: 'link', label: 'test' })
  icons.addPageIcon(input)
  icons.addPageIcon(input)
  icons.addPageIcon(input)
  icons.removePageIcon({ key: 'id-1' })
  icons.addPageIcon(input)
  assert.deepEqual(store.pageIconMap.p.map(x => x.key), ['id-0', 'id-2', 'id-3'])
  assert.equal(input.key, undefined)
  assert.doesNotThrow(() => icons.updatePageIcon({ key: 'x' }, 'missing'))
  assert.throws(() => icons.addPageIcon({ key: 'id-2' }), /Duplicate/)
  const previous = store.pageIconMap.p
  icons.updatePageIcon({ key: 'id-2', label: 'updated' }, 'p')
  assert.equal(previous[1].label, 'test')
  assert.equal(store.pageIconMap.p[1].label, 'updated')
})

test('search orchestration builds identical parameters for searches and page changes', async () => {
  const calls = []
  const useSearch = exampleFunction('reference/cross-feature-dependencies.md', '### 模式 3：组合式函数编排模式', 'useSearchWithPagination')
  const state = useSearch(async params => { calls.push(params) })
  state.searchQuery.value = 'vue'
  await state.changePage(3)
  await state.search()
  assert.deepEqual(calls, [{ query: 'vue', page: 3, size: 20 }, { query: 'vue', page: 1, size: 20 }])
})

test('Vue compiler rejects watching or assigning a destructured prop; getter works', () => {
  const compile = script => compileScript(parse(`<script setup lang="ts">${script}</script>`).descriptor, { id: 'test' })
  assert.throws(() => compile('const { count } = defineProps<{count:number}>(); watch(count, () => {})'), /getter/)
  assert.throws(() => compile('let { count } = defineProps<{count:number}>(); count = 1'), /readonly/)
  assert.doesNotThrow(() => compile('const { count } = defineProps<{count:number}>(); watch(() => count, () => {})'))
})

test('toValue calls getters while unref preserves function-valued input', () => {
  let calls = 0
  const callback = () => ++calls
  assert.equal(vue.unref(callback), callback)
  assert.equal(calls, 0)
  assert.equal(vue.toValue(callback), 1)
})

test('documented withDefaults factories give component instances independent arrays', t => {
  const script = block('reference/script-setup-best-practices.md', '**GOOD — 基于类型的声明')
  const Child = component(script, '{ labels: props.labels }')
  const first = renderer.createApp(Child, { title: 'first' })
  const second = renderer.createApp(Child, { title: 'second' })
  t.after(() => { first.unmount(); second.unmount() })
  const a = first.mount({}), b = second.mount({})
  a.labels.push('extra')
  assert.deepEqual(b.labels, ['one'])
})

test('required named model matches initialized parent and propagates changes both ways', async t => {
  const script = block('reference/script-setup-best-practices.md', '## defineModel 实现双向绑定')
  const ast = ts.createSourceFile('model.ts', script, ts.ScriptTarget.Latest, true)
  const countDeclaration = ast.statements.find(node => ts.isVariableStatement(node) &&
    node.declarationList.declarations.some(d => d.name.getText(ast) === 'count'))
  assert.ok(countDeclaration)
  const Child = component(countDeclaration.getText(ast), '{ count }')
  const count = vue.ref(1), child = vue.ref()
  const app = renderer.createApp({
    setup: () => () => vue.h(Child, { count: count.value, 'onUpdate:count': value => { count.value = value }, ref: child }),
  })
  t.after(() => app.unmount())
  app.mount({})
  assert.equal(child.value.count, 1)
  count.value = 2
  await vue.nextTick()
  assert.equal(child.value.count, 2)
  child.value.count = 3
  await vue.nextTick()
  assert.equal(count.value, 3)
})

test('full refactored SFC requests once per mount, search, page and project change', async t => {
  const requests = []
  const script = block('examples/sfc-refactor.md', '## 重构后')
    .replace("import { useUserStore } from '@/store/modules/user'", '')
  const Child = component(script, '{ onSearch, onPageChange }', {
    useUserStore: () => ({ permissions: [] }),
    fetchProjectList: async params => {
      requests.push(params)
      return { list: [], total: 0 }
    },
  })
  const projectId = vue.ref('first'), child = vue.ref()
  const app = renderer.createApp({ setup: () => () => vue.h(Child, { projectId: projectId.value, ref: child }) })
  t.after(() => app.unmount())
  app.mount({})
  await vue.nextTick()
  assert.equal(requests.length, 1)
  child.value.onPageChange(4)
  await vue.nextTick()
  assert.equal(requests.length, 2)
  assert.equal(requests[1].page, 4)
  child.value.onSearch()
  await vue.nextTick()
  assert.equal(requests.length, 3)
  assert.equal(requests[2].page, 1)
  projectId.value = 'second'
  await vue.nextTick()
  assert.equal(requests.length, 4)
  assert.equal(requests[3].projectId, 'second')
})

test('full 11-step SFC compiles, filters injected data and provides the matching count', async () => {
  const source = codeBlock('reference/sfc-code-organization.md', '## 完整顺序示例')
  const markers = [
    'defineOptions(', 'defineProps<', 'defineModel<', 'inject(catalogKey)', 'defineEmits<',
    'useFavoritesStore()', 'useLabels()', '= useFilter(catalog)', 'provide(countKey,',
    'defineExpose(', 'function useFilter(',
  ]
  let previous = -1
  for (const marker of markers) {
    const offset = source.indexOf(marker)
    assert.ok(offset > previous, `Missing or out of order: ${marker}`)
    previous = offset
  }
  const catalogKey = Symbol(), countKey = Symbol()
  const Picker = inlineComponent(source.replace(/^import .* from '\.\/catalog'$/m, ''), {
    catalogKey, countKey,
    useFavoritesStore: () => ({ has: id => id === 'a' }),
    useLabels: () => ({ searchLabel: 'Search' }),
  })
  const Count = { setup() {
    const count = vue.inject(countKey)
    return () => vue.h('output', count.value)
  } }
  const app = vue.createSSRApp({
    render: () => vue.h(Picker, { favoritesOnly: true, modelValue: 'a' }, () => vue.h(Count)),
  })
  app.provide(catalogKey, vue.ref([{ id: 'a', name: 'Apple' }, { id: 'b', name: 'Pear' }]))
  const html = await renderToString(app)
  assert.match(html, /aria-label="Search"/)
  assert.match(html, /aria-pressed="true"[^>]*>Apple</)
  assert.doesNotMatch(html, /Pear/)
  assert.match(html, /<output>1<\/output>/)
})

test('optional Boolean union preserves slot fallback, false, null, zero and empty text', async () => {
  const source = codeBlock('reference/component-api-design.md', '## 布尔转换与插槽回退')
  for (const isProd of [false, true]) {
    const Child = inlineComponent(source, {}, isProd)
    const render = (props, slot = true) => renderToString(vue.createSSRApp({
      render: () => vue.h(Child, { label: 'fallback', ...props }, slot ? () => 'slot' : undefined),
    }))
    assert.match(await render({}), /slot/)
    assert.match(await render({ content: undefined }), /slot/)
    assert.match(await render({}, false), /fallback/)
    for (const content of [null, false]) assert.doesNotMatch(await render({ content }), /slot|fallback|span/)
    assert.match(await render({ content: 0 }), /<span>0<\/span>/)
    assert.match(await render({ content: '' }), /<span><\/span>/)
  }
})

test('defineModel with only a listener updates locally and emits, paired props stay controlled', () => {
  const Child = component('const model = defineModel<string>()', '{ model }')
  for (const paired of [false, true]) {
    const updates = []
    const props = { 'onUpdate:modelValue': value => updates.push(value) }
    if (paired) props.modelValue = undefined
    const app = renderer.createApp(Child, props)
    const vm = app.mount({})
    vm.model = 'edited'
    assert.deepEqual(updates, ['edited'])
    assert.equal(vm.model, paired ? undefined : 'edited')
    app.unmount()
  }
})

test('version example matches the pinned compiler and runtime patch', () => {
  assert.equal(vue.version, compilerVersion)
  assert.ok(read('reference/version-compatibility.md').includes(`**${vue.version}**`))
  const script = block('reference/version-compatibility.md', '### 多源监听与同步重入')
  assert.deepEqual(evaluate(script, {}, '({ updates, seen })'), { updates: 1, seen: [1] })
  assert.throws(() => component(
    'const { seed } = defineProps<{ seed: number }>(); const value = defineModel({ default: seed })',
    '{ value }',
  ), /cannot reference destructured props/)
})

test('manual pagination uses the submitted keyword, resets page and guards stale results', async () => {
  const script = block('reference/use-function-pattern.md', '## 搜索与分页')
    .replace("import { fetchResults, type SearchResult } from './search-api'", '')
  const requests = []
  const Child = component(script, '{ keyword, page, search, loadPage, totalItems, searchResults, isSearching, error }', {
    fetchResults(params, { signal }) {
      const task = { ...deferred(), params, signal }
      requests.push(task)
      return task.promise
    },
  })
  const app = renderer.createApp(Child)
  const vm = app.mount({})
  assert.equal(requests.length, 0)
  vm.keyword = ' vue '
  const first = vm.search()
  vm.keyword = 'draft'
  const second = vm.loadPage(3)
  assert.equal(requests[0].signal.aborted, true)
  requests[1].resolve({ list: ['current'], total: 42 })
  await second
  requests[0].resolve({ list: ['stale'], total: 0 })
  await first
  assert.deepEqual(vm.searchResults, ['current'])
  assert.equal(vm.totalItems, 42)
  const third = vm.search()
  assert.equal(vm.page, 1)
  assert.deepEqual(requests.map(r => r.params), [
    { keyword: 'vue', page: 1, pageSize: 10 },
    { keyword: 'vue', page: 3, pageSize: 10 },
    { keyword: 'draft', page: 1, pageSize: 10 },
  ])
  assert.equal(vm.isSearching, true)
  app.unmount()
  assert.equal(requests[2].signal.aborted, true)
  requests[2].reject(new Error('late'))
  await third
  assert.equal(vm.isSearching, false)
  assert.equal(vm.error, null)
  await vm.search()
  assert.equal(requests.length, 3)
})

function suggestionFixture(t, timeout) {
  const useSuggestion = exampleFunction('reference/composable-design-patterns.md', '## 8. 完整示例', 'useSuggestion')
  const requests = []
  const engine = vue.shallowRef({
    id: 'first',
    fetchSuggestions(query, { signal }) {
      const task = { ...deferred(), query, signal }
      requests.push(task)
      return task.promise
    },
  })
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() => useSuggestion(engine, { timeout, maxResults: 1 }))
  return { state, requests, scope, engine }
}

test('suggestions invalidate on overlap, engine change, clear, and scope disposal', async t => {
  const { state, requests, scope, engine } = suggestionFixture(t)
  const first = state.search('first')
  const second = state.search(' second ')
  await first
  assert.equal(requests[0].signal.aborted, true)
  assert.equal(state.loading.value, true)
  assert.equal(requests[1].query, 'second')
  requests[1].resolve(['current', 'excess'])
  await second
  requests[0].reject(new Error('stale'))
  assert.deepEqual(state.suggestions.value, ['current'])
  const third = state.search('third')
  engine.value = { ...engine.value, id: 'second' }
  await third
  assert.equal(requests[2].signal.aborted, true)
  assert.deepEqual(state.suggestions.value, [])
  assert.equal(state.error.value, null)
  const fourth = state.search('fourth')
  await state.search(' ')
  await fourth
  assert.equal(state.loading.value, false)
  const fifth = state.search('fifth')
  scope.stop()
  await fifth
  assert.equal(requests[4].signal.aborted, true)
  await state.search('sixth')
  assert.equal(requests.length, 5)
  assert.equal(state.loading.value, false)
  assert.equal(state.error.value, null)
})

test('suggestion timeout settles even when the adapter ignores cancellation', async t => {
  const { state, requests } = suggestionFixture(t, 0)
  await state.search('stuck')
  assert.equal(requests[0].signal.aborted, true)
  assert.match(state.error.value.message, /timed out/)
  assert.equal(state.loading.value, false)
  requests[0].resolve(['late'])
  await vue.nextTick()
  assert.deepEqual(state.suggestions.value, [])
})

test('room scopes close once per switch and once on owner disposal', async () => {
  const script = block('reference/watchers-and-lifecycle.md', '## 哪个生命周期拥有资源')
  const useRoom = evaluate(script, {}, 'exports.useRoom')
  const room = vue.ref('a')
  const events = []
  const scope = vue.effectScope()
  scope.run(() => useRoom(room, id => {
    events.push('open ' + id)
    vue.onScopeDispose(() => events.push('close ' + id))
  }))
  room.value = 'b'
  await vue.nextTick()
  scope.stop()
  room.value = 'c'
  await vue.nextTick()
  assert.deepEqual(events, ['open a', 'close a', 'open b', 'close b'])
})

test('triggerRef invalidates the parent but unchanged plain child props can skip rendering', async t => {
  const record = vue.shallowRef({ count: 1 })
  const seen = []
  let renders = 0
  const Child = { props: ['item'], render() { seen.push(this.item.count); return null } }
  const app = renderer.createApp({ render() {
    renders++
    return vue.h(Child, { item: record.value })
  } })
  app.mount({})
  t.after(() => app.unmount())
  record.value.count++
  vue.triggerRef(record)
  await vue.nextTick()
  assert.equal(renders, 2)
  assert.deepEqual(seen, [1])
  record.value = { ...record.value }
  await vue.nextTick()
  assert.deepEqual(seen, [1, 2])
})

test('computed keeps its previous object only while the derived value is unchanged', () => {
  const script = block('reference/reactivity-performance.md', '### 使用上一次结果')
  const { count, state } = evaluate(script, {}, '({ count, state })')
  const first = state.value
  assert.equal(first.active, false)
  count.value = 1
  const second = state.value
  assert.equal(second.active, true)
  assert.notEqual(first, second)
  count.value = 2
  assert.equal(state.value, second)
  count.value = 0
  assert.equal(state.value.active, false)
})

test('a lazy watcher with mount loading differs from an immediate post watcher in SSR', async () => {
  const events = []
  const Child = {
    setup() {
      const id = vue.ref(1)
      vue.watch(id, () => events.push('lazy'))
      vue.onMounted(() => events.push('mount'))
      vue.watch(id, () => events.push('immediate'), { immediate: true, flush: 'post' })
      return () => null
    },
  }
  await renderToString(vue.createSSRApp(Child))
  assert.deepEqual(events, ['immediate'])
  events.length = 0
  const app = renderer.createApp(Child)
  app.mount({})
  assert.deepEqual(events, ['immediate', 'mount'])
  app.unmount()
})

test('network example reads the browser on mount and removes listeners on unmount', async () => {
  const script = block('reference/composable-design-patterns.md', '### 模式 1：有状态服务')
  const window = new EventTarget()
  const navigator = { onLine: false }
  const useNetwork = evaluate(script, { window, navigator }, 'exports.useNetwork')
  let state
  const Child = {
    setup() {
      state = useNetwork()
      return () => vue.h('span', String(state.isOnline.value))
    },
  }
  assert.equal(await renderToString(vue.createSSRApp(Child)), '<span>true</span>')
  const app = renderer.createApp(Child)
  app.mount({})
  assert.equal(state.isOnline.value, false)
  navigator.onLine = true
  window.dispatchEvent(new Event('online'))
  assert.equal(state.isOnline.value, true)
  app.unmount()
  navigator.onLine = false
  window.dispatchEvent(new Event('offline'))
  assert.equal(state.isOnline.value, true)
})

test('vue-tsc checks the SFC examples and explicit undefined in a consuming template', t => {
  const dir = mkdtempSync(new URL('./.vue-examples-', import.meta.url))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const write = (name, source) => writeFileSync(join(dir, name), source)
  write('tsconfig.json', JSON.stringify({
    compilerOptions: {
      target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler',
      strict: true, exactOptionalPropertyTypes: true, skipLibCheck: true, noEmit: true,
    },
    vueCompilerOptions: { strictTemplates: true },
    include: ['*.vue', '*.ts'],
  }))
  for (const [name, file, heading] of [
    ['Picker.vue', 'sfc-code-organization', '## 完整顺序示例'],
    ['Content.vue', 'component-api-design', '## 布尔转换与插槽回退'],
    ['Search.vue', 'use-function-pattern', '## 搜索与分页'],
    ['useSuggestion.ts', 'composable-design-patterns', '## 8. 完整示例'],
    ['useRoom.ts', 'watchers-and-lifecycle', '## 哪个生命周期拥有资源'],
    ['watch.ts', 'version-compatibility', '### 多源监听与同步重入'],
    ['identity.ts', 'reactivity-performance', '### 使用上一次结果'],
  ]) write(name, codeBlock(`reference/${file}.md`, heading))

  // Provide only the project-specific modules used by the documented SFCs.
  write('catalog.d.ts', `
    import type { InjectionKey, ComputedRef, Ref } from 'vue'
    export const catalogKey: InjectionKey<Ref<{ id: string, name: string }[]>>
    export const countKey: InjectionKey<ComputedRef<number>>
    export function useFavoritesStore(): Set<string>
    export function useLabels(): { searchLabel: string }
  `)
  write('search-api.d.ts', `
    export interface SearchResult { id: string }
    export function fetchResults(
      params: { keyword: string, page: number, pageSize: number },
      opts: { signal: AbortSignal }
    ): Promise<{ list: SearchResult[], total: number }>
  `)
  write('Consumer.vue', `
    <script setup lang="ts">
    import { ref } from 'vue'
    import Content from './Content.vue'
    import Picker from './Picker.vue'
    const selected = ref('a')
    const picker = ref<InstanceType<typeof Picker>>()
    </script>
    <template>
      <Content label="missing" />
      <Content label="explicit" :content="undefined" />
      <Picker v-model="selected" ref="picker" @select="selected = $event" />
      <button @click="picker?.reset()">Reset</button>
    </template>
  `)
  const cli = fileURLToPath(import.meta.resolve('vue-tsc/bin/vue-tsc.js'))
  execFileSync(process.execPath, [cli, '--project', dir, '--pretty', 'false'], { stdio: 'inherit' })
})
