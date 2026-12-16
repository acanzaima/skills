# 组合式函数设计模式

基于 Vue 3 Composition API 的组合式函数（composable）设计模式总结。

---

## 1. 目录结构示例

先看目标模块。业务项目可用 `src/composables/`，组件库可就近放在能力目录，Widget 可以在自身目录组织。不要为统一名称跨包引用应用代码。目录示例见[功能提取](feature-extraction.md#目录结构示例)。

| 逻辑 | 默认形式 |
|---|---|
| 输入决定输出 | 纯函数，如 `formatDate(value)` |
| 只做一次 DOM 操作 | 普通函数，如 `scrollToElement(target)` |
| 创建独立实例 | 工厂，如 `createStorage(options)` |
| 请求、序列化或存储协议 | 服务，如 `fetchUsers(params, { signal })` |
| Vue 响应式状态、注入或生命周期 | 组合式函数，如 `useNetwork()` |
| 跨组件共享业务不变量 | Store 及 action，必要时组合多个来源 |
| 只服务当前 SFC 的一组操作 | [第 8、11 步局部功能](use-function-pattern.md) |

## 2. 设计模式

### 模式 1：有状态服务

封装独立的响应式状态和操作逻辑。

```typescript
// composables/business/useNetwork.ts
import { onMounted, onUnmounted, ref } from 'vue'

export function useNetwork() {
  const isOnline = ref(true)
  const sync = () => { isOnline.value = navigator.onLine }
  onMounted(() => {
    sync()
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
  })
  onUnmounted(() => {
    window.removeEventListener('online', sync)
    window.removeEventListener('offline', sync)
  })
  return { isOnline }
}
```

每次调用创建独立状态和监听器。服务端与客户端首屏一致，挂载后同步真实网络状态。需要在组件 setup 中调用，独立 effectScope 不触发挂载。若已有 VueUse，可按同一初值和清理契约选用现成函数。应用级单例还需显式提供销毁入口。

### 模式 2：Store 桥接

先判断是否有额外职责。简单读写用 Store，解构 state/getter 用 `storeToRefs`，绑定的 action 可以直接解构。业务不变量优先由 action 维护。

- [useEngine](feature-extraction.md#模式-2store-桥接组合式函数) 负责页面级筛选、排序和切换。
- [usePageIcon](use-function-pattern.md#4-store-桥接模式) 负责生成稳定 ID、校验重复与不可变写入。
- [组件外 Store](store-without-pattern.md) 说明如何注入实例与隔离测试。不要仅为转发 getter 和 action 增加包装。

### 模式 3：生命周期感知

若已有类型化事件总线，沿用其事件映射。下面假设项目导出 `mitt<AppEvents>()` 的实例。创建时必须处于活动 scope，调用端可以提前退订。保持事件名与载荷类型关联。

```ts
import { onScopeDispose } from 'vue'
import { mittBus, type AppEvents } from './events'

export function useEmitt() {
  const stops = new Set<() => void>()
  let disposed = false
  function on<K extends keyof AppEvents>(event: K, handler: (payload: AppEvents[K]) => void) {
    if (disposed) throw new Error('Scope already disposed')
    mittBus.on(event, handler)
    const off = () => {
      if (stops.delete(off)) mittBus.off(event, handler)
    }
    stops.add(off)
    return off
  }
  onScopeDispose(() => {
    disposed = true
    stops.forEach(off => off())
  })
  return { on, emit: mittBus.emit }
}
```

KeepAlive 的停用不会销毁 scope。按需在停用时调用 off，激活时再订阅，防止重复注册。选择事件总线的条件见[跨功能依赖](cross-feature-dependencies.md#模式-4事件总线模式复杂通知的备选方案)。

### 模式 4：异步资源

封装异步资源加载，提供加载状态。

```typescript
// composables/infrastructure/useLocalForage.ts
import { computed, ref } from 'vue'
import localforage from 'localforage'

export function useLocalForage(storeName: string) {
  const store = localforage.createInstance({ name: storeName })
  const pending = ref(0)
  const loading = computed(() => pending.value > 0)

  async function getItem<T>(key: string): Promise<T | null> {
    pending.value++
    try {
      return await store.getItem<T>(key)
    } finally {
      pending.value--
    }
  }

  async function setItem<T>(key: string, value: T): Promise<void> {
    pending.value++
    try {
      await store.setItem(key, value)
    } finally {
      pending.value--
    }
  }

  return { loading, getItem, setItem }
}
```

**特征**：
- 提供 `loading` 状态
- `try/finally` 保证状态重置
- 并行操作用 pending 计数，任意任务未完成时 loading 保持 true；不使用搜索场景的“最新请求覆盖”契约
- 支持泛型返回值

**何时使用**：封装 IndexedDB、fetch、文件读取等异步操作。

## 3. 参数设计原则

优先表达必需的依赖和输入。可选参数多或容易混淆时使用命名 options，例如第 8 节的 timeout 和 maxResults。只需要一次取值时写明快照语义；需要跟随输入变化时接受 ref/getter 并在追踪上下文中读取。回调本身是值时切勿用 `toValue` 执行它。

## 4. 返回值设计原则

### 最小暴露原则

只暴露调用者需要的状态和操作。对外保留 ref 或 computed，便于解构。私有请求标识、定时器和原始 Store 留在内部。若调用方确实需要完整 Store，直接使用它。

### Ref vs Computed

| 返回类型 | 使用场景 | 特征 |
|---------|---------|------|
| getter 形式的 `computed` | 派生状态，依赖其他响应式源 | 禁止替换 .value，返回的对象不自动深只读 |
| `ref` | 独立状态 | 可读写 |
| `readonly(ref)` | 只读状态，内部可修改 | 防止外部篡改 |

```typescript
export function useSideCategory() {
  // 派生自 store → computed
  const categories = computed(() => businessStore.getSideCategory)

  // 独立状态 → ref
  const activeId = ref<string>('')

  // 只读暴露 → readonly
  const isEditing = ref(false)
  const editingState = readonly(isEditing)

  return { categories, activeId, editingState }
}
```

---

## 5. 类型设计原则

### 泛型与输入约束

[存储示例](#模式-4异步资源)用泛型表达每个 key 的值类型。若合法输入来自固定配置，可从配置推导联合类型，给调用方补全提示。对外部提供的任意字符串先做运行时校验。

```ts
const engines = ['local', 'remote'] as const
type EngineId = typeof engines[number]

function isEngineId(value: unknown): value is EngineId {
  return engines.some(id => id === value)
}
```

### 返回类型推断

局部函数优先推断。复用推断结果时用 `ReturnType<typeof usePageIcon>`。发布公共包时检查生成的 .d.ts 不泄漏内部路径和实现类型，需要稳定边界时显式声明公开接口。泛型 `getItem<T>` 不能证明存储中的数据符合 T，外部数据先按 unknown 解析和校验。

## 6. 错误处理原则

### 静默失败 vs 抛出异常

| 场景 | 策略 | 原因 |
|------|------|------|
| 非关键搜索建议等 | 可降级，保留必要的诊断渠道 | 不阻塞核心操作 |
| 业务列表/详情获取 | 暴露 error、重试与空数据的区别 | 不能把加载失败伪装为没有数据 |
| 关键操作 | 抛出异常 | 必须让调用方感知 |
| 生命周期清理 | 尽力释放所有资源并记录异常 | 不因一个清理失败跳过其余资源 |

```typescript
// 关键操作：抛出异常
export function useBackup() {
  async function exportData(): Promise<Blob> {
    const data = await collectData()
    if (!data) throw new Error('No data to export')
    return packZip(data)
  }

  return { exportData }
}
```

---

## 7. Composable 与组件的边界

### 放在 Composable 中

- 可复用的状态逻辑
- 需要随输入变化的派生状态，纯转换另用普通函数
- 具有独立职责的 Store 桥接
- 依赖 Vue 生命周期的浏览器 API 封装

### 放在组件中

- 模板渲染相关计算
- 仅当前组件使用的 UI 状态（如弹窗开关）
- DOM 直接操作（通过 ref）

仅供当前组件使用的开关可以直接用 `const visible = ref(false)`。需要跨实例管理焦点、键盘和清理时再提取为组合式函数。

## 8. 完整示例：带并发处理的 Composable

```typescript
import { onScopeDispose, ref, watch, type Ref } from 'vue'

interface Engine {
  id: string
  fetchSuggestions(query: string, options: { signal: AbortSignal }): Promise<string[]>
}

export function useSuggestion(
  engine: Readonly<Ref<Engine>>,
  { timeout = 5000, maxResults = 10 } = {}
) {
  const suggestions = ref<string[]>([])
  const loading = ref(false)
  const error = ref<unknown>(null)
  let active: AbortController | undefined
  let disposed = false

  function clear() {
    const previous = active
    active = undefined
    previous?.abort()
    suggestions.value = []
    error.value = null
    loading.value = false
  }

  // 引擎由调用方提供，切换时即使没有再次输入也要让旧结果失效
  watch([engine, () => engine.value.id], clear, { flush: 'sync' })
  onScopeDispose(() => {
    disposed = true
    clear()
  })

  async function search(keyword: string) {
    if (disposed) return
    clear()
    const query = keyword.trim()
    if (!query) return
    const controller = new AbortController()
    const { signal } = controller
    active = controller
    loading.value = true
    const timer = setTimeout(() => controller.abort(new Error('Search timed out')), timeout)
    try {
      // 适配器可能忽略 abort。超时和主动取消都应结束等待。
      const cancelled = new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
      const data = await Promise.race([
        engine.value.fetchSuggestions(query, { signal }),
        cancelled
      ])
      if (active === controller) suggestions.value = data.slice(0, maxResults)
    } catch (cause) {
      if (active === controller) error.value = cause ?? new Error('Search failed')
    } finally {
      clearTimeout(timer)
      if (active === controller) {
        active = undefined
        loading.value = false
      }
    }
  }
  return { suggestions, loading, error, search, clear }
}
```

在组件 setup 或活动 scope 同步调用。这里的 engine 是由调用者提供的稳定适配器 ref。切换引擎、关闭建议或修改查询条件时作废旧请求。其他上下文（账号、权限、开关）变化时，由调用者同步调用 clear。示例约定新查询会清空旧建议，超时返回空列表并暴露错误。若已有接口采用保留旧结果或不同的方法签名，沿用原契约。

`clear` 先移除提交权限，再 abort。主动取消时旧 catch 和 finally 均不得写入；超时仍属于当前请求，应暴露错误。底层服务仍须尽量响应 signal 并释放资源。并发策略与测试场景见[请求并发](watchers-and-lifecycle.md#先确定并发语义)。

## 9. 测试 Composable

Composable 不是“纯函数”：它可能注册生命周期、监听器和异步副作用。但它的公开接口（返回的 ref/computed/方法）通常可以独立测试。优先使用项目现有工具。以下测试以 Vitest + @vue/test-utils 为例。响应式 effect 和 `onScopeDispose` 可用 `effectScope` 隔离；含组件生命周期或注入依赖时，使用测试宿主组件实际挂载和卸载。

### 测试纯计算型 Composable

```typescript
// composables/business/__tests__/useDesign.test.ts
import { describe, it, expect } from 'vitest'
import { useDesign } from '../useDesign'

describe('useDesign', () => {
  it('should generate correct prefix class', () => {
    const { getPrefixCls } = useDesign()
    expect(getPrefixCls('layout')).toBe('mi-layout')
  })

  it('should expose namespace variables', () => {
    const { variables, simplePrefixCls } = useDesign()
    expect(variables.namespace).toBeDefined()
    expect(simplePrefixCls).toBeDefined()
  })
})
```

### 测试有状态 Composable

下面假设测试配置按 baidu、google、sogou 排序，初始启用全部且选中 baidu。实际项目应显式准备配置和 Store 初值，另测空列表与当前引擎被移除。以下示例不依赖插件。

> 下面测试对应[功能提取中的 useEngine](feature-extraction.md#模式-2store-桥接组合式函数)，它调用标准 `useAppStore()`，可用 active pinia 隔离。若实际实现绑定 `WithOut` 全局实例，应先改成显式 pinia 参数/工厂再测试，不能照抄这个 beforeEach。

```typescript
// composables/business/__tests__/useEngine.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useEngine } from '../useEngine'

describe('useEngine', () => {
  beforeEach(() => {
    setActivePinia(createPinia()) // 每次测试前创建新的 pinia 实例
  })

  it('should return current search engine', () => {
    const { selectEngine, engineInfo } = useEngine()
    expect(selectEngine.value).toBe('baidu')
    expect(engineInfo.value.label).toBe('百度')
  })

  it('should switch to next engine', () => {
    const { selectEngine, nextEngine } = useEngine()
    nextEngine()
    expect(selectEngine.value).toBe('google')
  })

  it('should cycle back to first engine', () => {
    const { selectEngine, updateSelectEngine, nextEngine } = useEngine()
    // 切换到最后一个
    updateSelectEngine('sogou')
    nextEngine()
    expect(selectEngine.value).toBe('baidu')
  })
})
```

### 测试含生命周期的 Composable

以下在配置了 DOM 的 Vitest 中挂载真实组件，同时验证卸载后派发事件不再更新状态。仅 spy removeEventListener 无法证明传入的 handler 与原来相同。

```ts
import { mount } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { useNetwork } from '../useNetwork'

it('tracks the network only while mounted', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  try {
    const host = mount({ setup: useNetwork, render: () => null })
    try {
      expect(host.vm.isOnline).toBe(false)
      online.mockReturnValue(true)
      window.dispatchEvent(new Event('online'))
      expect(host.vm.isOnline).toBe(true)
    } finally {
      host.unmount()
    }
    online.mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))
    expect(host.vm.isOnline).toBe(true)
  } finally {
    online.mockRestore()
  }
})
```

### 测试异步 Composable

```typescript
// composables/infrastructure/__tests__/useLocalForage.test.ts
// 需要 IndexedDB 环境：在测试 setup 中引入 fake-indexeddb/auto，
// 或把该测试放到真实浏览器（Playwright/Vitest browser mode）中运行。
import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { useLocalForage } from '../useLocalForage'

describe('useLocalForage', () => {
  it('should get and set items', async () => {
    const { setItem, getItem, loading } = useLocalForage('test')

    await setItem('key1', { name: 'test' })
    expect(loading.value).toBe(false)

    const result = await getItem<{ name: string }>('key1')
    expect(result?.name).toBe('test')
  })

  it('should handle missing items', async () => {
    const { getItem } = useLocalForage('test')
    const result = await getItem('nonexistent')
    expect(result).toBeNull()
  })
})
```

### 测试 Store Bridge Composable

使用真实的 Store 或依赖替身验证业务不变量，例如 [usePageIcon](use-function-pattern.md#4-store-桥接模式) 的稳定 key、重复 key、删除后新增及输入对象不被修改。每个测试持有独立实例；若依赖插件，先把 Pinia 安装到宿主 app 再创建 Store。硬编码全局实例的 WithOut 不会被 setActivePinia 隔离。

### 测试原则

| 原则 | 说明 |
|------|------|
| 每个 test 独立 | 优先给 composable 传 `createPinia()` 的工厂；使用全局 store 时，`setActivePinia` 对 `WithOut` 无效 |
| 只测试公开接口 | 只测 `return` 的值和方法，不测内部实现 |
| Mock 副作用 | 网络请求、浏览器 API 用 `vi.spyOn` / `vi.mock` 隔离 |
| 覆盖边界情况 | 空输入、异常路径、极限值、请求竞态（清空输入、连续请求、卸载） |
| 测试异步行为 | 用 `async/await` + 断言 `loading` 状态变化；用可控 Promise 控制完成顺序 |
| 作用域隔离 | 对 watcher 和 onScopeDispose 验证 stop 后的可观察行为。不要假设仍被持有的 computed 冻结。 |
| 组件生命周期与注入 | 含 `onMounted`、`onUnmounted` 或组件注入依赖时，用测试宿主组件调用 composable，提供所需依赖并实际 mount/unmount；独立 `effectScope` 不创建组件实例，也不触发这些钩子 |

将测试放到项目现有测试目录。DOM 用例需要浏览器或已配置 DOM 环境。技能维护者参见[验证说明](maintenance-strategy.md#发布前检查清单)。
