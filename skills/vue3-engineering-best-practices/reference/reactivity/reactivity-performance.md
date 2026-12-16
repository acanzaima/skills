# 响应性与性能

先列出数据的所有者、更新方式和观察者，定位实际重算或渲染开销。保留正确的初始化和失效行为。使用新 API 前查[版本与补丁差异](../engineering/version-compatibility.md)。

## 按更新方式选择

| 需求 | 默认选择 | 风险 |
|---|---|---|
| 独立状态、整体替换或需要跟踪嵌套编辑 | `ref` | 需要对外解构时保留 ref |
| 引用稳定、按属性修改的对象 | `reactive` | 替换局部变量无法更新原消费者。解构基本值改用 `toRef` 或 `toRefs` |
| 按引用交付的快照或第三方实例 | `shallowRef` | 原始对象的嵌套写入不会自动通知 |
| 纯派生 | `computed` | 不在 getter 里请求、写入状态或修改输入数组 |
| 无响应性需求 | 普通变量 | 只对将进入响应式图且需要保持身份的对象考虑 `markRaw` |

模板渲染上下文的顶层 ref 可自动解包。普通对象的嵌套 ref 并不普遍解包，深层 reactive 对象属性与数组或 Map 元素的行为也有区别。数组或 Map 中的 ref 元素仍需 `.value`。

### 动态组件如何选型

```ts
import { computed, shallowRef, type Component } from 'vue'

// 由输入唯一决定，首次读取即正确，不需要 watcher 同步第二份状态
const activeComponent = computed(() => props.enabled ? HeavyChart : EmptyState)

// 独立持有、允许外部切换或异步赋值时再考虑浅层容器
const loadedComponent = shallowRef<Component>()
```

`ref` 深层代理按访问惰性发生。把组件定义对象代理化可能引入身份差异和多余开销。

### shallowRef 手动触发更新

```typescript
const list = shallowRef<string[]>(['a', 'b', 'c'])
list.value = [...list.value, 'd'] // 优先更换根引用
```

如果必须保留数组身份，可以在原地修改后 `triggerRef(list)`。它通知直接依赖该 ref 的 effect。对于 `<Child :items="list" />`，父组件重渲染时传递的数组仍是同一引用，子组件可能跳过更新。测试子组件实际输出，跨组件优先换引用。

### markRaw 与对象身份

第三方实例、组件定义等对象需要进入深层响应式容器，且原始身份有意义时，考虑在插入前调用 `markRaw`。

```ts
import { markRaw, reactive } from 'vue'

const cache = markRaw(new Map<string, number>())
const state = reactive({ cache, page: 1 })
// state.cache === cache，修改 page 仍触发更新
```

普通常量、冻结对象和只放在 shallowRef 中的原始快照通常无需额外标记。标记只作用于对象自身。内部未标记的子对象单独进入另一棵 reactive 对象时仍可能被代理。不依赖移除标记来切换模式。

### 浅层 API 和对象身份

- `shallowReactive` 只跟踪根属性，适合按键替换外部快照。`shallowReadonly` 只保护根层，嵌套值仍可能被调用者修改。避免随意嵌入深代理树。
- `toRaw` 适合临时读原始对象，不要长期保存并和代理混作 Map 键，也不要依赖写原始对象触发视图更新。
- `customRef` 只有在确实需要控制 track/trigger 时使用。避免 getter 每次产生新对象导致子组件收到不稳定 props。防抖实现要清理计时器。

详见[官方高级响应式 API](https://vuejs.org/api/reactivity-advanced.html)。

## 派生和追踪

输入决定的结果优先使用 computed。带参数的查询和廉价事件计算可以保留方法。需要双向写入时确认真实写入方，再用显式 setter 或[受控组件接口](../components/component-api-design.md#受控与非受控)。

Vue 3.4+ 的 computed 结果未变化时，不再触发依赖它的 effect；但每次返回新对象会改变引用，无法获得这项收益。只有测量发现热点时再考虑稳定结果引用，不为此到处添加深比较。参见[官方 computed 稳定性说明](https://vuejs.org/guide/best-practices/performance.html#computed-stability)。

### 使用上一次结果

Vue 3.4+ 的 getter 可以读取上次计算值。先完整读完本轮依赖，再决定能否复用结果。初次计算要处理 undefined。

```ts
import { computed, ref } from 'vue'

const count = ref(0)
const state = computed<{ active: boolean }>(previous => {
  const active = count.value > 0
  return previous?.active === active ? previous : { active }
})
```

仅当消费者需要稳定对象身份时使用。只需要布尔值时直接返回布尔值。排查异常重算可在开发环境给 computed/watch 添加 `onTrack`、`onTrigger`，用 [onRenderTracked 和 onRenderTriggered](https://vuejs.org/api/composition-api-lifecycle.html#onrendertracked) 定位组件渲染依赖，结合性能面板验证优化。

避免深度监听整棵 Store，优先监听实际字段或 getter。解构时参考 [Pinia 接口](../state/pinia-best-practices.md#store-接口)。`storeToRefs` 创建引用，实际读取才建立依赖。

## 监听和资源释放

- `watch` 的触发源、首次时机、flush、deep、once 与暂停行为见[调度规则](watchers-and-lifecycle.md#选择触发源和调度)。先检查是否已有挂载或路由加载入口。
- 在创建资源时就注册失效处理。内联监听可用回调参数 `onCleanup`。Vue 3.5+ 的 `onWatcherCleanup` 也可在辅助函数中注册，必须处于 watcher 的同步调用链。不要等到 await 后再绑定清理。
- 取消和迟到结果分别处理。对照[响应式输入失效](../composables/feature-extraction.md#响应式输入与失效)、[超时与销毁](../../examples/composables/task-lifetime.md)和[网络监听](../composables/composable-design-patterns.md#模式-1生命周期绑定的响应式状态)。

### 手动清理模式

```typescript
// 对于不支持生命周期钩子的场景，提供 stop 函数
import { getCurrentScope, onScopeDispose } from 'vue'

export function useInterval(fn: () => void, delay: number) {
  let timer: ReturnType<typeof setInterval> | null = null

  function start() {
    stop()
    timer = setInterval(fn, delay)
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }

  // 组件卸载 / effectScope 销毁时清理；组件内也可用 onUnmounted
  if (getCurrentScope()) onScopeDispose(stop)

  return { start, stop }
}
```

组件外调用者必须显式 `stop()`。3.5+ 的 `onScopeDispose(fn, true)` 只抑制“无 active scope”警告，不会凭空创建清理归属。

### 嵌套、独立作用域与销毁

`effectScope()` 在活动父 scope 内创建时随父级停止。`effectScope(true)` 脱离父级，必须明确谁调用 stop。`scope.run(async () => ...)` 只覆盖同步执行段，await 后创建的副作用需要重新确认归属。

`stop()` 可以停止关联 watcher、执行清理，却不能撤回已发出的请求或使所有外部引用失效。在 Vue 3.5 中，仍被保留的 computed 读值时可以重新计算，不要依赖 stop 冻结返回值。参见 [effectScope 源码](https://github.com/vuejs/core/blob/v3.5.47/packages/reactivity/src/effectScope.ts) 与 [computed 源码](https://github.com/vuejs/core/blob/v3.5.47/packages/reactivity/src/computed.ts)。

需动态切换时，清理旧 scope，并在新 scope 中重新运行初始化。具体示例见[房间切换](watchers-and-lifecycle.md#哪个生命周期拥有资源)。

只有需要成组释放、动态切换或隔离测试时再引入额外作用域。单个 watch 可保留返回的停止函数。KeepAlive 停用时单独处理轮询、监听与连接，暂停 watcher 无法取消已经开始的工作。

## 组件懒加载

普通视图内的重型子组件可以延迟加载。路由组件使用[路由加载函数](../architecture/module-boundaries.md#路由与懒加载)。

### defineAsyncComponent

```typescript
import { defineAsyncComponent } from 'vue'

// ✅ GOOD: 懒加载重型组件
const HeavyChart = defineAsyncComponent(() =>
  import('./components/HeavyChart.vue')
)
```

### 动态 import + shallowRef

```typescript
// ✅ GOOD: 过期加载不得覆盖最新选择；组件外需由调用方停止 watcher
const activeCom = shallowRef<Component>()
const loadError = shallowRef<unknown>(null)

watchEffect(async (onCleanup) => {
  let stale = false
  onCleanup(() => { stale = true })
  loadError.value = null
  if (!condition.value) {
    activeCom.value = LightComponent
    return
  }
  try {
    const mod = await import('./components/HeavyComponent.vue')
    if (!stale) activeCom.value = mod.default
  } catch (error) {
    if (!stale) {
      loadError.value = error
      activeCom.value = LightComponent
    }
  }
})
```

`Suspense` 在当前验证基线仍是实验性 API，先确认框架和项目约定。检查加载失败、重试和过期导入，服务端应用还需验证[首屏与水合](watchers-and-lifecycle.md#ssr-与水合)。仅判断浏览器全局存在不能保证两端首屏一致，浏览器状态可在挂载后同步。

## 列表与渲染成本

- 用稳定的数据身份作为 key，验证插入、排序和删除后输入状态及焦点仍对应正确实例。
- `v-once` 只用于永不变化的内容。`v-memo` 的依赖需要覆盖全部渲染输入。仅依赖 id 会漏掉同 id 的内容替换。
- 虚拟滚动先测量真实渲染、滚动和更新成本，再考虑动态高度、键盘导航、打印和首屏要求。按已有依赖选实现，不按条数直接添加库。
- 在相同数据和操作下比较优化前后的渲染次数、响应时间、子组件输出和销毁后资源。验证方法见[测试策略](../engineering/testing-strategy.md)。
