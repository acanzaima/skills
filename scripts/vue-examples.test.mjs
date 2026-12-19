import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import ts from 'typescript'
import * as vue from 'vue'
import { parse, compileScript, version as compilerVersion } from '@vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'

const root = new URL('../skills/vue3-engineering-best-practices/', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const vueBindings = Object.fromEntries(
  ['ref', 'computed', 'watch', 'watchEffect', 'shallowRef', 'getCurrentScope', 'onScopeDispose', 'toValue'].map(name => [name, vue[name]]),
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
  const source = codeBlock(file, heading)
  if (!source.trimStart().startsWith('<script')) return source
  const { descriptor, errors } = parse(source)
  assert.deepEqual(errors, [], file)
  assert.ok(descriptor.scriptSetup, `Expected script setup: ${file}`)
  return descriptor.scriptSetup.content
}

function evaluate(source, bindings, result, imports = {}) {
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  return new Function('exports', 'require', ...Object.keys(bindings), `${js}\nreturn ${result}`)(
    {}, name => {
      if (name === 'vue') return vue
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`)
      return imports[name]
    }, ...Object.values(bindings),
  )
}

function declarationText(source, name) {
  const ast = ts.createSourceFile('example.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const declaration = ast.statements.find(node =>
    (ts.isFunctionDeclaration(node) && node.name?.text === name) ||
    (ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(ast) === name)),
  )
  assert.ok(declaration, `Missing function: ${name}`)
  return declaration.getText(ast)
}

function exampleFunction(file, heading, name, bindings = {}) {
  const source = declarationText(block(file, heading), name)
  return evaluate(source, { ...vueBindings, ...bindings }, name)
}

function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

// A real Vue component instance without a browser DOM, for props/model lifecycle tests.
const host = {
  insert() {}, remove() {}, patchProp() {}, setText() {}, setElementText() {},
  createElement: () => ({}), createText: () => ({}), createComment: () => ({}),
  parentNode: () => null, nextSibling: () => null,
}
const renderer = vue.createRenderer(host)

function inlineComponent(source, imports = {}, isProd = false) {
  const { descriptor, errors } = parse(source)
  assert.deepEqual(errors, [])
  const compiled = compileScript(descriptor, { id: 'fixture', genDefaultAs: 'Component', inlineTemplate: true, isProd })
  return evaluate(`${compiled.content}\nexport default Component`, {}, 'exports.default', imports)
}

function component(script, exposed, imports = {}) {
  const source = `<script setup lang="ts">${script}\ndefineExpose(${exposed})</script>`
  const compiled = compileScript(parse(source).descriptor, { id: 'fixture', genDefaultAs: 'Component' })
  const result = evaluate(`${compiled.content}\nexport default Component`, {}, 'exports.default', imports)
  result.render = () => null
  return result
}

test('distribution metadata, install commands and evaluation prompts agree with the skill entry', () => {
  const entry = read('SKILL.md')
  const name = entry.match(/^name: (.+)$/m)?.[1]
  const version = entry.match(/^  version: (.+)$/m)?.[1]
  assert.ok(name && version)
  const manifest = JSON.parse(read('../../.claude-plugin/marketplace.json'))
  const plugin = manifest.plugins.find(item => item.name === name)
  assert.equal(plugin?.source, `./skills/${name}`)
  assert.equal(plugin.version, version)
  for (const file of ['README.md', 'README.en.md']) {
    const text = read('../../' + file)
    assert.ok(text.includes(`--skill ${name}`), file)
    assert.ok(text.includes(`/plugin install ${name}@${manifest.name}`), file)
    assert.ok(text.includes(`**${version}**`), file)
  }
  const evalsDir = new URL(`../../evals/${name}/`, root)
  for (const file of readdirSync(evalsDir)) {
    if (!file.endsWith('.expected.md')) continue
    const prompt = readFileSync(new URL(file, evalsDir), 'utf8').split('## Task Prompt')[1].split('## Expected Behavior Checklist')[0]
    assert.ok(prompt.includes(name), file)
  }
})

test('the directory index lists each guide and example once with its actual path', () => {
  const section = read('SKILL.md').split('## 资料索引与按需查阅')[1]?.split(/^## /m)[0]
  assert.ok(section, 'Missing directory index in SKILL.md')
  const listed = []
  for (const [, directory, name, target] of section.matchAll(/^\| `([^`]+)` \| \[([^\]]+)\]\(([^)]+)\) \|/gm)) {
    assert.equal(directory + name, target)
    listed.push(target)
  }
  const files = readdirSync(root, { recursive: true })
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => /^(reference|examples)\/.*\.md$/.test(file))
  assert.deepEqual(listed.sort(), files.sort())
})

test('default examples use current file conventions, independent of legacy Golden inputs', () => {
  const legacy = /@\/store\/modules\/|types\/injection-keys|components\/Chart\/src\/|\.\.\/useNetwork\b|\.\/search-api\b/
  for (const path of readdirSync(root, { recursive: true })) {
    const file = path.replaceAll('\\', '/')
    if (!file.endsWith('.md')) continue
    for (const [, code] of read(file).matchAll(/^```(?:ts|typescript|vue)\r?\n([\s\S]*?)^```/gm)) {
      assert.doesNotMatch(code, legacy, file)
    }
  }
})

test('the entry and SFC reference define the same eleven steps in the same order', () => {
  const section = read('SKILL.md').split('## 11 步 SFC 评审规范')[1].split('```text')[1].split('```')[0]
  const overview = section.trim().split(/\r?\n/).map(line => line.trim().split(/\s{2,}/).slice(0, 2))
  const table = read('reference/components/sfc-code-organization.md')
  const details = [...table.matchAll(/^\| (\d+) \| ([^|]+) \|/gm)]
    .map(([, number, label]) => [number, label.replaceAll('`', '')])
  assert.deepEqual(overview.map(([number]) => number), Array.from({ length: 11 }, (_, i) => String(i + 1)))
  assert.deepEqual(details, overview)
})

function assertOrder(source, markers) {
  let previous = -1
  for (const marker of markers) {
    const offset = source.indexOf(marker)
    assert.ok(offset > previous, `Missing or out of order: ${marker}`)
    previous = offset
  }
}

test('regular SFCs document feature calls and keep local implementations in matching order', () => {
  const examples = [
    block('examples/components/sfc-order.md', '# 11 步顺序示例'),
    block('examples/components/sfc-refactor.md', '## 重构后'),
    block('examples/composables/manual-trigger.md', '# 手动触发'),
    block('examples/architecture/layouts.md', '#### src/modules/preview/pages/preview/PreviewPage.vue'),
    block('reference/components/script-setup-best-practices.md', '## 模板引用'),
  ]
  for (const source of examples) {
    const { statements } = ts.createSourceFile('example.ts', source, ts.ScriptTarget.Latest, true)
    const functions = statements.filter(node => ts.isFunctionDeclaration(node) && /^use[A-Z]/.test(node.name?.text))
    const names = functions.map(node => node.name.text)
    assert.ok(names.length > 0)
    const calls = []
    const checkComment = node => assert.match(
      source.slice(0, node.getStart()), /(?:^|\n)[ \t]*\/\/[ \t]*\S[^\n]*\n[ \t]*$/, node.getText(),
    )
    for (const fn of functions) checkComment(fn)
    for (const node of statements.filter(ts.isVariableStatement)) {
      for (const { name, initializer } of node.declarationList.declarations) {
        const call = initializer && ts.isAwaitExpression(initializer) ? initializer.expression : initializer
        if (!call || !ts.isCallExpression(call)) continue
        const callee = call.expression.getText()
        assert.doesNotMatch(callee, /^(ref|computed|reactive|shallowRef)$/, node.getText())
        if (!names.includes(callee)) continue
        assert.ok(ts.isObjectBindingPattern(name), node.getText())
        assert.ok(node.getStart() < functions[0].getStart(), callee)
        checkComment(node)
        calls.push(callee)
      }
    }
    assert.deepEqual([...new Set(calls)], names)
  }
})

test('page coordination stays visible and feature cleanup follows operations', () => {
  assertOrder(block('reference/components/script-setup-best-practices.md', '## 模板引用'), [
    'useTemplateRef<', '= useInputFocus()', 'defineExpose(', 'function useInputFocus(', 'function focus(',
  ])
  const page = block('examples/components/sfc-refactor.md', '## 重构后')
  assertOrder(page, ['= usePagination()', '= useProjectList('])
  for (const handler of ['function onSearch(', 'function onPageChange(']) {
    for (const feature of ['useProjectList', 'useSelection']) {
      assertOrder(page, ['= ' + feature + '(', handler, 'watch(() => props.projectId', 'function ' + feature + '('])
    }
  }
  const list = declarationText(page, 'useProjectList')
  assertOrder(list, ['const hasRows = computed(', 'function fetchList(', 'onScopeDispose('])
  assert.match(list, /const canCreate = computed\(/)
  assert.match(declarationText(page, 'useSelection'), /function selectRow\(/)
  assertOrder(block('examples/composables/manual-trigger.md', '# 手动触发'), [
    'function search(', 'function loadPage(', 'onScopeDispose(', 'return { keyword',
  ])
  assertOrder(block('examples/composables/task-lifetime.md', '# 异步任务失效'), [
    'function clear(', 'function search(', 'watch([engine', 'onScopeDispose(', 'return { suggestions',
  ])
})

const layout = name => codeBlock('examples/architecture/layouts.md', '### src/' + name)
const placement = name => codeBlock('examples/architecture/placement.md', '### src/pages/item-list/' + name)

// Only the public entries are available to the app. A page is requested when
// the transpiled dynamic import first reads its module from the fixture.
function routeFixture() {
  const requested = []
  function routes(name, page) {
    return evaluate(layout(`modules/${name}/routes.ts`), {}, 'exports', {
      get [page]() {
        requested.push(page)
        return { default: {} }
      },
    })
  }
  const items = evaluate(layout('modules/items/index.ts'), {}, 'exports', {
    './routes': routes('items', './pages/item-list/ItemListPage.vue'),
    './api/items': evaluate(layout('modules/items/api/items.ts'), {}, 'exports'),
  })
  const preview = evaluate(layout('modules/preview/index.ts'), {}, 'exports', {
    './routes': routes('preview', './pages/preview/PreviewPage.vue'),
  })
  const appRoutes = evaluate(layout('app/router.ts'), {}, 'exports.routes', {
    '../modules/items': items, '../modules/preview': preview,
  })
  return { items, appRoutes, requested }
}

test('application assembles both public route tables without eagerly loading private pages', async () => {
  const { appRoutes, requested } = routeFixture()
  assert.deepEqual(appRoutes.map(route => route.path), ['/items', '/preview'])
  assert.deepEqual(requested, [])
  await appRoutes[1].component()
  assert.deepEqual(requested, ['./pages/preview/PreviewPage.vue'])
  await appRoutes[0].component()
  assert.deepEqual(requested, ['./pages/preview/PreviewPage.vue', './pages/item-list/ItemListPage.vue'])
})

test('SSR previews use their own HTTP clients and route errors to the owning app', async () => {
  const { items } = routeFixture()
  const client = evaluate(layout('shared/services/createHttpClient.ts'), {}, 'exports')
  const keys = evaluate(layout('shared/injectionKeys.ts'), {}, 'exports')
  const Preview = inlineComponent(layout('modules/preview/pages/preview/PreviewPage.vue'), {
    '@/modules/items': items, '@/shared/injectionKeys': keys,
  })
  const errors = []
  function createApp(router, send) {
    const app = vue.createSSRApp(Preview)
    evaluate(layout('app/ 中的启动代码'), {
      app, router, send,
      handleHttpError: (owner, status) => errors.push([owner, status]),
    }, 'app', {
      '../shared/injectionKeys': keys, '../shared/services/createHttpClient': client,
    })
    return app
  }

  const a = createApp('a', async path => Response.json(['a' + path]))
  const b = createApp('b', async path => Response.json(['b' + path]))
  assert.deepEqual(await Promise.all([renderToString(a), renderToString(b)]), [
    '<p>a/items</p>', '<p>b/items</p>',
  ])
  const failed = createApp('failed', async () => new Response(null, { status: 403 }))
  const malformed = createApp('malformed', async () => Response.json([1]))
  const load = app => items.fetchItems(app.runWithContext(() => vue.inject(keys.httpKey)))
  await assert.rejects(load(failed), /HTTP 403/)
  await assert.rejects(load(malformed), TypeError)
  assert.deepEqual(errors, [['failed', 403]])
})

test('getter search clears pending results, ignores stale errors and stops on disposal', async t => {
  const requests = []
  const useSearch = exampleFunction('reference/composables/feature-extraction.md', '## 响应式输入与失效', 'useSearch', {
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

test('event bus unsubscribes on manual off and scope disposal, rejecting late subscriptions', () => {
  const useEventBus = exampleFunction('reference/composables/composable-design-patterns.md', '### 模式 3：生命周期感知', 'useEventBus')
  const listeners = new Map()
  const bus = {
    on(event, fn) { (listeners.get(event) ?? listeners.set(event, new Set()).get(event)).add(fn) },
    off(event, fn) { listeners.get(event)?.delete(fn) },
    emit(event, payload) { listeners.get(event)?.forEach(fn => fn(payload)) },
  }
  const seen = []
  const scope = vue.effectScope()
  const { on, emit } = scope.run(() => useEventBus(bus))
  const stopManual = on('ping', value => seen.push(`manual:${value}`))
  on('ping', value => seen.push(`scoped:${value}`))
  emit('ping', 1)
  stopManual()
  emit('ping', 2)
  scope.stop()
  emit('ping', 3)
  assert.deepEqual(seen, ['manual:1', 'scoped:1', 'scoped:2'])
  assert.throws(() => on('ping', () => {}), /disposed/)
})

test('parallel storage stays loading until success and failure both settle and stops updating on disposal', async () => {
  const first = deferred(), second = deferred(), third = deferred()
  const useStorage = exampleFunction('reference/composables/composable-design-patterns.md', '### 模式 4：异步资源', 'useLocalForage')
  const scope = vue.effectScope()
  let writes = 0
  const storage = scope.run(() => useStorage({
    getItem: key => key === 'late' ? third.promise : first.promise,
    setItem: () => { writes++; return second.promise },
  }))
  const get = storage.getItem('a'), set = storage.setItem('b', 2)
  const rejected = assert.rejects(set, /write failed/)
  assert.equal(storage.loading.value, true)
  first.resolve(1)
  assert.equal(await get, 1)
  assert.equal(storage.loading.value, true)
  second.reject(new Error('write failed'))
  await rejected
  assert.equal(storage.loading.value, false)
  const late = storage.getItem('late')
  assert.equal(storage.loading.value, true)
  scope.stop()
  assert.equal(storage.loading.value, false)
  third.resolve(3)
  assert.equal(await late, 3)
  await assert.rejects(storage.getItem('again'), /disposed/)
  await assert.rejects(storage.setItem('b', 4), /disposed/)
  assert.equal(writes, 1)
  assert.equal(storage.loading.value, false)
})

test('dynamic component example ignores an import that completes after selection changes', async t => {
  const loading = deferred()
  const condition = vue.ref(true), LightComponent = { name: 'light' }
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const source = block('reference/reactivity/reactivity-performance.md', '### 动态 import + shallowRef')
    .replace("import('./components/HeavyComponent.vue')", 'loadComponent()')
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
  const useList = exampleFunction('examples/components/sfc-refactor.md', '## 重构后', 'useProjectList', {
    fetchProjectList: (params, { signal }) => {
      const task = { ...deferred(), params, signal }
      requests.push(task)
      return task.promise
    },
  })
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() => useList({
    getPage: () => ({ page: 2, pageSize: 20 }),
    getProjectId: () => 'p',
    getPermissions: () => [],
  }))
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

test('collection actions preserve input, handle missing state and reject duplicate keys', () => {
  const source = block('examples/composables/collection.md', '# 外部状态与操作')
  const { useCollection } = evaluate(source, {}, 'exports')
  const items = vue.shallowRef()
  let id = 0
  const collection = useCollection(items, () => `id-${id++}`)
  const input = Object.freeze({ label: 'test' })
  collection.replace({ key: 'missing', label: 'no change' })
  assert.equal(items.value, undefined)
  collection.add(input)
  collection.add(input)
  collection.add(input)
  collection.remove('id-1')
  collection.add(input)
  assert.deepEqual(items.value.map(x => x.key), ['id-0', 'id-2', 'id-3'])
  assert.equal(input.key, undefined)
  assert.throws(() => collection.add({ key: 'id-2', label: 'duplicate' }), /Duplicate/)
  const previous = items.value
  collection.replace({ key: 'id-2', label: 'updated' })
  assert.equal(previous[1].label, 'test')
  assert.equal(items.value[1].label, 'updated')
})

test('search orchestration builds identical parameters for searches and page changes', async () => {
  const calls = []
  const useSearch = exampleFunction('reference/composables/cross-feature-dependencies.md', '## 编排片段', 'useSearchWithPagination')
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
  const script = block('reference/components/script-setup-best-practices.md', '### 带类型的 Props')
  const Child = component(script, '{ labels: props.labels }')
  const first = renderer.createApp(Child, { title: 'first' })
  const second = renderer.createApp(Child, { title: 'second' })
  t.after(() => { first.unmount(); second.unmount() })
  const a = first.mount({}), b = second.mount({})
  a.labels.push('extra')
  assert.deepEqual(b.labels, ['one'])
})

test('required named model matches initialized parent and propagates changes both ways', async t => {
  const script = block('reference/components/script-setup-best-practices.md', '## defineModel 实现双向绑定')
  const Child = component(script, '{ count }')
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
  const script = block('examples/components/sfc-refactor.md', '## 重构后')
  const user = vue.reactive({ permissions: [] })
  const Child = component(script, '{ onSearch, onPageChange, canCreate }', {
    '@/stores/useUserStore': { useUserStore: () => user },
    '@/api/projects': {
      async fetchProjectList(params) {
        requests.push(params)
        return { list: [], total: 0 }
      },
    },
  })
  const projectId = vue.ref('first'), child = vue.ref()
  const app = renderer.createApp({ setup: () => () => vue.h(Child, { projectId: projectId.value, ref: child }) })
  t.after(() => app.unmount())
  app.mount({})
  await vue.nextTick()
  assert.equal(requests.length, 1)
  assert.equal(child.value.canCreate, false)
  user.permissions = ['project:create']
  assert.equal(child.value.canCreate, true)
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
  const source = codeBlock('examples/components/sfc-order.md', '# 11 步顺序示例')
  const dependencies = [
    'defineOptions(', 'defineProps<', 'defineEmits<', 'defineModel<', 'defineSlots<', 'inject(catalogKey)',
    'useFavoritesStore()', 'useLabels()',
  ]
  for (const feature of ['useFilter', 'useSelection']) {
    assertOrder(source, [...dependencies, '= ' + feature + '(', 'provide(countKey,', 'defineExpose(', 'function ' + feature + '('])
  }
  const script = block('examples/components/sfc-order.md', '# 11 步顺序示例')
  assert.match(declarationText(script, 'useFilter'), /const count = computed\(/)
  assert.match(declarationText(script, 'useSelection'), /function select\(/)
  const catalogKey = Symbol(), countKey = Symbol()
  const Picker = inlineComponent(source, {
    '@/injectionKeys': { catalogKey, countKey },
    '@/stores/useFavoritesStore': { useFavoritesStore: () => ({ isFavorite: id => id === 'a' }) },
    '@/composables/useLabels': { useLabels: () => ({ searchLabel: 'Search' }) },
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
  const source = codeBlock('reference/components/component-api-design.md', '## 布尔转换与插槽回退')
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
  assert.ok(read('reference/engineering/version-compatibility.md').includes(`**${vue.version}**`))
  const script = block('reference/engineering/version-compatibility.md', '### 多源监听与同步重入')
  assert.deepEqual(evaluate(script, {}, '({ updates, seen })'), { updates: 1, seen: [1] })
  assert.throws(() => component(
    'const { seed } = defineProps<{ seed: number }>(); const value = defineModel({ default: seed })',
    '{ value }',
  ), /cannot reference destructured props/)
})

test('manual pagination uses the submitted keyword, resets page and guards stale results', async () => {
  const script = block('examples/composables/manual-trigger.md', '# 手动触发与状态归属')
  const requests = []
  const selections = []
  const Child = component(script, '{ keyword, page, search, loadPage, selectResult, totalItems, searchResults, isSearching, error }', {
    '@/api/results': {
      fetchResults(params, { signal }) {
        const task = { ...deferred(), params, signal }
        requests.push(task)
        return task.promise
      },
    },
  })
  const app = renderer.createApp(Child, { onSelect: item => selections.push(item) })
  const vm = app.mount({})
  assert.equal(requests.length, 0)
  vm.keyword = ' vue '
  const first = vm.search()
  vm.keyword = 'draft'
  const second = vm.loadPage(3)
  assert.equal(requests[0].signal.aborted, true)
  requests[1].resolve({ list: [{ id: 'current' }], total: 42 })
  await second
  requests[0].resolve({ list: ['stale'], total: 0 })
  await first
  assert.deepEqual(vm.searchResults, [{ id: 'current' }])
  vm.selectResult(vm.searchResults[0])
  assert.deepEqual(selections, [{ id: 'current' }])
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
  const useSuggestion = exampleFunction('examples/composables/task-lifetime.md', '# 异步任务失效', 'useSuggestion')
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
  const script = block('reference/reactivity/watchers-and-lifecycle.md', '## 哪个生命周期拥有资源')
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
  const script = block('reference/reactivity/reactivity-performance.md', '### 使用上一次结果')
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
  const script = block('reference/composables/composable-design-patterns.md', '### 模式 1：生命周期绑定的响应式状态')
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

test('extracting a composable shares its implementation but preserves per-call state', () => {
  const source = placement('composables/useSelection.ts')
  const { useSelection } = evaluate(source, {}, 'exports')
  const first = useSelection()
  const second = useSelection()
  first.select('a')
  assert.equal(first.selectedId.value, 'a')
  assert.equal(second.selectedId.value, undefined)
  second.select('b')
  assert.equal(first.selectedId.value, 'a')
})

test('two options share one selection per page and emit one action per click', async t => {
  const { useSelection } = evaluate(placement('composables/useSelection.ts'), {}, 'exports')
  const ItemChoice = inlineComponent(placement('components/ItemChoice.vue'))
  const actions = []
  let owners = 0
  const page = placement('ItemListPage.vue')
  assert.match(page, /^\/\/[ \t]*\S.*\r?\nconst \{ selectedId, select \} = useSelection\(\)/m)
  const Page = inlineComponent(page, {
    './components/ItemChoice.vue': { default: ItemChoice },
    './composables/useSelection': {
      useSelection() {
        owners++
        const { selectedId, select } = useSelection()
        return { selectedId, select(id) { actions.push(id); select(id) } }
      },
    },
  })
  const buttons = []
  const app = vue.createRenderer({
    ...host,
    createElement(tag) {
      const element = {}
      if (tag === 'button') buttons.push(element)
      return element
    },
    patchProp(element, name, _previous, next) { element[name] = next },
  }).createApp({ render: () => vue.h('main', [vue.h(Page), vue.h(Page)]) })
  app.mount({})
  t.after(() => app.unmount())
  const pressed = () => buttons.map(button => button['aria-pressed'])
  assert.equal(owners, 2)
  assert.deepEqual(pressed(), [false, false, false, false])
  buttons[0].onClick()
  await vue.nextTick()
  assert.deepEqual(pressed(), [true, false, false, false])
  buttons[1].onClick()
  await vue.nextTick()
  assert.deepEqual(pressed(), [false, true, false, false])
  assert.deepEqual(actions, ['a', 'b'])
})

function draftFixture(original = { name: 'Alpha' }) {
  const useDraft = exampleFunction('examples/composables/draft.md', '# 编辑草稿与保存中的变更', 'useDraft')
  return useDraft(original, (a, b) => a.name === b.name, v => ({ ...v }))
}

test('draft state isolates edits, derives dirtiness, deduplicates submits and preserves input on failure', async () => {
  const original = { name: 'Alpha' }
  const form = draftFixture(original)
  assert.equal(form.isDirty.value, false)
  form.draft.value.name = 'Beta'
  assert.equal(original.name, 'Alpha')
  assert.equal(form.isDirty.value, true)
  form.draft.value.name = 'Alpha'
  assert.equal(form.isDirty.value, false)
  form.draft.value.name = 'Gamma'
  const firstSave = deferred()
  let calls = 0
  const pending = form.submit(value => {
    calls++
    assert.deepEqual(value, { name: 'Gamma' })
    return firstSave.promise
  })
  assert.equal(await form.submit(async () => { calls++ }), false)
  assert.equal(calls, 1)
  assert.equal(form.submitting.value, true)
  firstSave.reject(new Error('network'))
  await assert.rejects(pending, /network/)
  assert.equal(form.submitting.value, false)
  assert.equal(form.draft.value.name, 'Gamma')
  assert.equal(form.isDirty.value, true)
  assert.equal(await form.submit(async value => ({ name: value.name.trim() + '!' })), true)
  assert.equal(form.draft.value.name, 'Gamma!')
  assert.equal(form.isDirty.value, false)
  form.reset({ name: 'NextRecord' })
  assert.equal(form.draft.value.name, 'NextRecord')
  assert.equal(form.isDirty.value, false)
})

test('saving advances the baseline to the accepted snapshot and preserves later edits', async () => {
  for (const saved of [undefined, { name: 'Normalized' }]) {
    const form = draftFixture()
    form.draft.value.name = 'Submitted'
    const request = deferred()
    const pending = form.submit(() => request.promise)
    form.draft.value.name = 'Still editing'
    request.resolve(saved)
    assert.equal(await pending, true)
    assert.equal(form.draft.value.name, 'Still editing')
    assert.equal(form.isDirty.value, true)
    form.reset()
    assert.equal(form.draft.value.name, saved?.name ?? 'Submitted')
    assert.equal(form.isDirty.value, false)
  }
})

test('a stale save cannot overwrite a new record, release its lock or report success after disposal', async () => {
  for (const fail of [false, true]) {
    const scope = vue.effectScope()
    const form = scope.run(() => draftFixture())
    const first = deferred(), second = deferred()
    const old = form.submit(() => first.promise)
    form.reset({ name: 'New record' })
    form.draft.value.name = 'Edited'
    const next = form.submit(() => second.promise)
    if (fail) first.reject(new Error('Old record failed'))
    else first.resolve({ name: 'Old record saved' })
    assert.equal(await old, false)
    assert.equal(form.submitting.value, true)
    assert.equal(form.draft.value.name, 'Edited')
    assert.equal(form.isDirty.value, true)
    scope.stop()
    second.resolve({ name: 'Too late' })
    assert.equal(await next, false)
    assert.equal(form.submitting.value, false)
    assert.equal(form.draft.value.name, 'Edited')
    assert.equal(await form.submit(() => assert.fail('Unexpected save after disposal')), false)
  }
})

test('vue-tsc checks the SFC examples and explicit undefined in a consuming template', t => {
  const dir = mkdtempSync(new URL('./.vue-examples-', import.meta.url))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const write = (name, source) => {
    const target = join(dir, name)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, source)
  }
  write('tsconfig.json', JSON.stringify({
    compilerOptions: {
      target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', paths: { '@/*': ['./*'] },
      strict: true, exactOptionalPropertyTypes: true, skipLibCheck: true, noEmit: true,
    },
    vueCompilerOptions: { strictTemplates: true },
    include: ['**/*.vue', '**/*.ts'],
  }))
  for (const [name, file, heading] of [
    ['useCollection.ts', 'examples/composables/collection.md', '# 外部状态与操作'],
    ['Picker.vue', 'examples/components/sfc-order.md', '# 11 步顺序示例'],
    ['SimpleCounter.vue', 'examples/components/sfc-order.md', '## 简单组件对照'],
    ['CounterField.vue', 'reference/components/script-setup-best-practices.md', '## defineModel 实现双向绑定'],
    ['FocusInput.vue', 'reference/components/script-setup-best-practices.md', '## 模板引用'],
    ['Content.vue', 'reference/components/component-api-design.md', '## 布尔转换与插槽回退'],
    ['Search.vue', 'examples/composables/manual-trigger.md', '# 手动触发与状态归属'],
    ['useSuggestion.ts', 'examples/composables/task-lifetime.md', '# 异步任务失效'],
    ['useRoom.ts', 'reference/reactivity/watchers-and-lifecycle.md', '## 哪个生命周期拥有资源'],
    ['pages/item-edit/composables/useDraft.ts', 'examples/composables/draft.md', '# 编辑草稿与保存中的变更'],
    ['useLocalForage.ts', 'reference/composables/composable-design-patterns.md', '### 模式 4：异步资源'],
    ['watch.ts', 'reference/engineering/version-compatibility.md', '### 多源监听与同步重入'],
    ['identity.ts', 'reference/reactivity/reactivity-performance.md', '### 使用上一次结果'],
  ]) write(name, codeBlock(file, heading))

  // Move the list implementation to its own file without changing its call site.
  // A hidden dependency on the SFC would now fail type checking.
  const file = 'examples/components/sfc-refactor.md'
  const page = codeBlock(file, '## 重构后')
  const list = declarationText(block(file, '## 重构后'), 'useProjectList')
  write('pages/project-list/ProjectListPage.vue', page)
  write('pages/project-list/composables/useProjectList.ts', `
    import { computed, ref, onScopeDispose } from 'vue'
    import { fetchProjectList, type ProjectItem } from '@/api/projects'
    export ${list}
  `)
  write('pages/project-list/ExtractedPage.vue', page.replace(list, '').replace(
    "import { fetchProjectList, type ProjectItem } from '@/api/projects'",
    "import type { ProjectItem } from '@/api/projects'\nimport { useProjectList } from './composables/useProjectList'",
  ))

  // Provide only the project-specific modules used by the documented SFCs.
  write('injectionKeys.d.ts', `
    import type { InjectionKey, ComputedRef, Ref } from 'vue'
    export const catalogKey: InjectionKey<Ref<{ id: string, name: string }[]>>
    export const countKey: InjectionKey<ComputedRef<number>>
  `)
  write('stores/useFavoritesStore.d.ts', 'export function useFavoritesStore(): { isFavorite: (id: string) => boolean }')
  write('composables/useLabels.d.ts', 'export function useLabels(): { searchLabel: string }')
  write('stores/useUserStore.d.ts', 'export function useUserStore(): { permissions: string[] }')
  write('api/projects.d.ts', `
    export interface ProjectItem { id: string }
    export function fetchProjectList(
      params: { projectId: string, keyword: string, page: number, pageSize: number },
      opts: { signal: AbortSignal }
    ): Promise<{ list: ProjectItem[], total: number }>
  `)
  write('api/results.d.ts', `
    export interface SearchResult { id: string }
    export function fetchResults(
      params: { keyword: string, page: number, pageSize: number },
      opts: { signal: AbortSignal }
    ): Promise<{ list: SearchResult[], total: number }>
  `)
  for (const file of ['ItemListPage.vue', 'components/ItemChoice.vue', 'composables/useSelection.ts']) {
    write('pages/item-list/' + file, placement(file))
  }
  for (const file of [
    'modules/items/routes.ts', 'modules/items/index.ts', 'app/router.ts',
    'modules/preview/routes.ts', 'modules/preview/index.ts',
    'shared/services/createHttpClient.ts', 'shared/injectionKeys.ts',
    'modules/items/api/items.ts', 'modules/preview/pages/preview/PreviewPage.vue',
  ]) {
    write(file, layout(file))
  }
  write('app/main.ts', `
    import type { App } from 'vue'
    declare const app: App, router: object
    declare function send(path: string): Promise<Response>
    declare function handleHttpError(router: object, status: number): void
    ${layout('app/ 中的启动代码')}
  `)
  write('modules/items/pages/item-list/ItemListPage.vue', '<template><main /></template>')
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
