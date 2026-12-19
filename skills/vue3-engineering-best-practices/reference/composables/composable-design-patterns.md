# 组合式函数设计模式

基于 Vue 3 Composition API 的组合式函数（composable）设计模式总结。

---

## 1. 目录结构示例

先按所有者判断放在组件、页面、模块还是共享层。组件库与 Widget 在各自边界内组织。业务应用的目录和别名不会自动成为包的公共能力。参见[按使用范围放置文件](feature-extraction.md#目录结构示例)。

| 逻辑 | 默认形式 |
|---|---|
| 输入决定输出 | 纯函数，如 `formatDate(value)` |
| 只做一次 DOM 操作 | 普通函数，如 `scrollToElement(target)` |
| 创建独立实例 | 工厂，如 `createStorage(options)` |
| 请求、传输类型与响应解析 | 模块 API，如 `<模块根>/api/users.ts` 内的 `fetchUsers` |
| 独立流程、存储或宿主适配 | [服务与 API 的分工](../architecture/file-conventions.md#遇到职责交叉时) |
| Vue 响应式状态、注入或生命周期 | 组合式函数，如 `useNetwork()` |
| 同页实例共享 | 最近公共上层持有一份状态，向下传值与操作 |
| 需要超出页面生命周期的共享状态与写入规则 | 按[状态归属](../state/state-ownership.md)使用已有上层容器或 Store 及 action |
| 只服务当前 SFC 且不需要独立测试的一组操作 | [第 8、11 步局部功能](use-function-pattern.md) |

## 2. 设计模式

### 模式 1：生命周期绑定的响应式状态

假设多个模块都需要一致的网络状态判断。这里复用实现，每次调用持有自己的监听器。

```typescript
// shared/composables/useNetwork.ts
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

有明确归属的写入规则保留在 Store 内。组合式函数只协调属于自己的输入和状态。组件外访问时确认[Pinia 实例与插件时序](../state/pinia-best-practices.md)。

### 模式 3：生命周期感知

若已有类型化事件总线，沿用其事件映射。以下以 `mitt` 的 `Emitter` 接口为例，显式传入总线实例，避免把事件总线耦合为跨请求的模块级单例。创建时必须处于活动 scope，调用端可以提前退订，保持事件名与载荷类型关联。

```ts
import { onScopeDispose } from 'vue'
import type { Emitter } from 'mitt'

export function useEventBus<Events extends Record<PropertyKey, unknown>>(bus: Emitter<Events>) {
  const stops = new Set<() => void>()
  let disposed = false
  function on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void) {
    if (disposed) throw new Error('Scope already disposed')
    bus.on(event, handler)
    const off = () => {
      if (stops.delete(off)) bus.off(event, handler)
    }
    stops.add(off)
    return off
  }
  onScopeDispose(() => {
    disposed = true
    stops.forEach(off => off())
  })
  return { on, emit: bus.emit }
}
```

SSR 与多应用场景下应按请求或应用实例创建事件总线（例如通过 `provide`/`inject` 注入），不要共享模块顶层单例。KeepAlive 的停用不会销毁 scope，按需在停用时调用 `off`、激活时再订阅，防止重复注册。选择事件总线的条件见[跨功能依赖](cross-feature-dependencies.md)。

### 模式 4：异步资源

封装异步资源加载，提供加载状态。存储实例由上层按需创建并复用，避免每次调用 composable 重复初始化实例。

```typescript
// 假设项目已采用 localforage，调用方传入已创建并复用的 store 实例。
import { computed, getCurrentScope, onScopeDispose, ref } from 'vue'

type AsyncStorage = {
  getItem<T>(key: string): Promise<T | null>
  setItem<T>(key: string, value: T): Promise<T>
}

export function useLocalForage(store: AsyncStorage) {
  const pending = ref(0)
  let disposed = false
  const loading = computed(() => pending.value > 0)

  async function track<T>(start: () => Promise<T>): Promise<T> {
    if (disposed) throw new Error('Scope already disposed')
    pending.value++
    try {
      return await start()
    } finally {
      if (!disposed) pending.value--
    }
  }

  function getItem<T>(key: string): Promise<T | null> {
    return track(() => store.getItem<T>(key))
  }

  function setItem<T>(key: string, value: T): Promise<T> {
    return track(() => store.setItem(key, value))
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      disposed = true
      pending.value = 0
    })
  }

  return { loading, getItem, setItem }
}
```

**特征**：
- 复用外部传入的存储实例，避免按调用重复创建实例
- 提供 `loading` 状态，并行操作用 `pending` 计数，任意任务未完成时 `loading` 保持 `true`；不使用搜索场景的“最新请求覆盖”契约
- `try/finally` 保证状态重置。作用域销毁后拒绝新操作，已有任务结束时跳过回写。调用方在 `await` 后更新组件状态前仍需确认当前作用域有效
- 支持泛型返回值

**何时使用**：封装 IndexedDB、fetch、文件读取等独立并行的异步操作。

## 3. 参数设计原则

优先表达必需的依赖和输入。可选参数多或容易混淆时使用命名 options，例如 timeout 和 maxResults。只需要一次取值时写明快照语义；需要跟随输入变化时接受 ref/getter 并在追踪上下文中读取。回调本身是值时切勿用 `toValue` 执行它。

## 4. 返回值设计原则

### 最小暴露原则

只暴露调用者需要的状态和操作。对外保留 ref 或 computed，便于解构。私有请求标识、定时器和原始 Store 留在内部。若调用方确实需要完整 Store，直接使用它。

### Ref vs Computed

| 返回类型 | 使用场景 | 特征 |
|---------|---------|------|
| getter 形式的 `computed` | 派生状态，依赖其他响应式源 | 禁止替换 .value，返回的对象不自动深只读 |
| `ref` | 独立状态 | 可读写 |
| `readonly(ref)` | 只读状态，内部可修改 | 防止外部篡改 |

## 5. 类型设计原则

### 泛型与输入约束

[存储示例](#模式-4异步资源)只依赖 [localForage 提供的两个方法](https://github.com/localForage/localForage/blob/master/typings/localforage.d.ts)。泛型描述单次调用的值类型，不能约束同一 key 的后续读写。若合法输入来自固定配置，可从配置推导联合类型。对外部提供的任意字符串先做运行时校验。

```ts
const engines = ['local', 'remote'] as const
type EngineId = typeof engines[number]

function isEngineId(value: unknown): value is EngineId {
  return engines.some(id => id === value)
}
```

### 返回类型推断

局部函数优先推断。复用推断结果时用 `ReturnType<typeof useNetwork>`。发布公共包时检查生成的 .d.ts 不泄漏内部路径和实现类型，需要稳定边界时显式声明公开接口。泛型 `getItem<T>` 不能证明存储中的数据符合 T，外部数据先按 unknown 解析和校验。

## 6. 错误处理原则

### 静默失败 vs 抛出异常

| 场景 | 策略 | 原因 |
|------|------|------|
| 非关键搜索建议等 | 可降级，保留必要的诊断渠道 | 不阻塞核心操作 |
| 业务列表/详情获取 | 暴露 error、重试与空数据的区别 | 不能把加载失败伪装为没有数据 |
| 关键操作 | 抛出异常 | 必须让调用方感知 |
| 生命周期清理 | 尽力释放所有资源并记录异常 | 不因一个清理失败跳过其余资源 |

由承担操作的层决定失败语义，避免多处重复捕获和反馈。见[错误处理](../engineering/async-and-error-handling.md)。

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

在常规 SFC 中，上述逻辑归入第 11 步的[局部功能](use-function-pattern.md)。例如将 `visible` 和 `openEditor` 都放在 `useEditor` 内，第 8 步解构使用。需要在调用方保留状态所有权时，可[通过 ref 和函数传递明确依赖](../../examples/composables/collection.md)。焦点、键盘和清理逻辑若需要独立测试或跨文件复用，再按使用范围提取文件。

## 8. 异步任务

先判断任务之间是替代、并行、按序合并还是串行写入。明确谁拥有取消权和结果提交权。过期的 catch 和 finally 也要失效。具体测试片段见[任务失效示例](../../examples/composables/task-lifetime.md)。

## 9. 测试 Composable

纯计算检查输入和返回值。watcher 和 onScopeDispose 用 effectScope 隔离。包含组件生命周期、provide 或 inject 的逻辑应在宿主组件中验证。

### 测试含生命周期的 Composable

以下在配置了 DOM 的 Vitest 中挂载真实组件，同时验证卸载后派发事件不再更新状态。仅 spy removeEventListener 无法证明传入的 handler 与原来相同。

```ts
import { mount } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { useNetwork } from './useNetwork'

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

### 测试异步与 Store

使用可控 Promise 验证乱序完成、失败、清空和销毁。每个测试持有独立的 Store 实例。依赖插件时先安装 Pinia 再创建 Store。对已绑定到模块单例的封装，仅设置 active Pinia 无法替换其内部实例。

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

遵循项目已有测试发现规则，无约定时 `useNetwork.spec.ts` 紧邻 `useNetwork.ts`。DOM 用例需要浏览器或已配置 DOM 环境。
