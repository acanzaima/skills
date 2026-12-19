# Watcher、资源归属与请求并发

## 选择触发源和调度

- 派生值用 computed。副作用需要指定输入、获取前值或组合多个源时用 watch。自动追踪用 watchEffect，它只收集第一次 await 前读取的依赖。
- `watch(obj, cb)` 直接监听 reactive 对象默认深度追踪。`watch(() => state.obj, cb)` 默认关注引用替换。深层原地修改时新旧值可能是同一对象，需要对比时监听具体字段或创建所需字段快照。
- Vue 3.5+ 的 `deep: 1` 可监听 ref 数组的替换及元素增删，不深入普通元素对象的字段。多源数组另查[补丁差异](../engineering/version-compatibility.md#多源监听与同步重入)。
- 普通 watch 默认惰性。`watch(id, load)` 加 `onMounted(load)` 在挂载前 id 不变时通常只触发一次。改成 immediate 会把首次请求移入 setup，包括 SSR。还要检查数据获取库、路由和激活钩子是否已有加载入口。

| 调度 | 行为与适用场景 |
|---|---|
| 默认 pre | 批处理，通常在父组件更新后、当前组件 DOM 更新前执行。适合查询同步。 |
| post / `watchPostEffect` | 当前组件 DOM 更新后读取布局。`watch(..., { immediate: true, flush: 'post' })` 的首次回调仍会立即执行，挂载前要防空。 |
| sync / `watchSyncEffect` | 响应变更时同步执行，缺少批处理。只在必须立刻失效的小范围源上使用。避免数组高频写入及回写自身。 |
| `await nextTick()` | 等待已排队的 Vue DOM 更新。浏览器绘制、过渡结束、网络完成各有独立信号。 |

`once` 在 3.4+ 可用，immediate 会消耗首次执行。一次性 watcher 停止时也运行 cleanup，不要在其中注册会立刻取消自己异步任务的清理。`pause()` 不清理已有资源，恢复时可能处理暂停期间积累的变更。参见[官方 Watchers](https://vuejs.org/guide/essentials/watchers.html)。

## 哪个生命周期拥有资源

| 归属 | 创建与清理 |
|---|---|
| 单次 watcher 回调 | 立即注册 `onCleanup` 或 3.5+ `onWatcherCleanup`。后者必须在同步调用链执行。前者可跨 await，但晚注册可能错过已经发生的失效。 |
| 一组可替换的副作用 | watcher 内创建 scope，用本次 cleanup 停掉。不要假定后续回调中创建的 watcher 都属于组件。 |
| 组件或 composable | setup 同步创建的 watcher 由组件停止。额外资源用 `onScopeDispose` 或卸载钩子。组件外提供显式 stop，或者要求调用者持有 scope。 |
| KeepAlive | 停用与卸载分别处理。onActivated 首次挂载也执行，启动和停止要幂等。按需求暂停定时器、订阅和请求。 |
| 应用、插件、宿主 | 提供显式销毁入口，3.5+ 可用 `app.onUnmount`。Widget 还要检查预览、实例身份、数据代次和宿主取消协议。 |

```ts
import { effectScope, watch } from 'vue'
import type { Ref } from 'vue'

export function useRoom(room: Ref<string>, connect: (id: string) => void) {
  return watch(room, (id, _, onCleanup) => {
    const scope = effectScope()
    onCleanup(() => scope.stop())
    // connect 同步创建依赖，并在其内部用 onScopeDispose 关闭连接
    scope.run(() => connect(id))
  }, { immediate: true })
}
```

## 先确定并发语义

| 任务 | 建议 | 至少验证 |
|---|---|---|
| 联想、分页、详情 | [最新请求生效](../../examples/composables/task-lifetime.md)，取消和身份校验并用 | A/B 乱序、清空、上下文切换、旧 finally、销毁后再次调用 |
| 文件和并行读取 | 单项状态或 [pending 计数](../composables/composable-design-patterns.md#模式-4异步资源) | 成功、失败交错，最后一项结束才归零 |
| 提交、支付等写操作 | 防重复、幂等键或串行，遵循服务端契约 | 双击、失败重试和顺序。终止客户端等待不能撤销服务端写入。 |
| 配置持久化、跨标签同步 | 按键串行或合并，校验版本和来源 | 慢写覆盖、外部恢复、切换用户、卸载前未完成写入 |

超时应有明确实现或由适配器保证。区分主动取消、过期、超时、空结果及错误。多个 await 后在每次可见提交前检查身份，资源已分配但任务过期时仍需释放。只读预览和 SSR 不默认启动写任务。

## SSR 与水合

请求级 Store、缓存和连接按请求创建。服务端不触发 mounted/unmounted，避免在 setup 创建依赖卸载才能释放的资源。首屏数据使用框架约定或 `onServerPrefetch`，明确如何复用已序列化结果，避免客户端重复拉取。首次渲染的时间、随机数、网络状态、视口和 ID 必须可复现。

Vue 3.5+ 的[异步组件懒水合](https://vuejs.org/guide/components/async.html#lazy-hydration)可按空闲、可见性、媒体查询或交互触发。它只适用于 SSR，区别于客户端动态 import。保留首屏交互和键盘路径，验证触发交互重放。仅在无法消除的局部差异使用 [data-allow-mismatch](https://vuejs.org/guide/scaling-up/ssr.html#hydration-mismatch)，例如限定为 text。不要用它掩盖结构错误、跨请求污染或重复请求。
