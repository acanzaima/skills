# 功能间依赖与协调

先确定谁提供值、谁执行动作、谁安排顺序。把共同决策留在最近的上层。跨模块依赖另见[公开入口与方向](../architecture/dependency-direction.md)。

| 关系 | 默认做法 |
|---|---|
| 只需要本次输入 | 传入值或普通参数 |
| 持续读取响应式输入 | 传 ref 或 getter，接收方在追踪上下文读取 |
| 只需通知一个调用方 | 传回调，组件间用 emits |
| 多个功能需要联动 | 第 8 步显式编排动作。跨功能派生值通过参数接收输入，由负责该规则的功能计算并返回 |
| 多层组件需要同一上下文 | 就近 provide 和类型化 inject，明确缺省行为 |
| 跨实例共享状态 | 先检查[状态归属](../state/state-ownership.md)，必要时使用 Store |
| 一对多的瞬时通知且没有合适的共同入口 | 按需沿用类型化事件总线，绑定清理和退订 |

## 依赖顺序

- 先初始化被读取的状态，再注册可能同步执行的监听和副作用。函数声明提升不能让闭包捕获的 const 提前初始化。
- 可直接依赖稳定的组件输入。会改变上层状态或触发其他功能的动作优先显式传递。参数列表过长时按能力组合依赖，不传整个组件实例。
- 一个动作有一个负责协调的入口。避免事件回调和 watcher 同时执行相同的副作用。多个功能互相回调时优先把决策移到上层。
- 单纯读写 Store 不需要桥接。出现独立派生、跨 Store 协作或外部依赖适配时才增加 composable。属于一个 Store 的不变量优先放在 action。

## 编排片段

调用方决定如何执行任务，组合式函数只负责构造一致的参数。

```ts
import { ref } from 'vue'

export function useSearchWithPagination(load: (params: { query: string, page: number, size: number }) => Promise<void>) {
  const searchQuery = ref('')
  const currentPage = ref(1)
  const pageSize = ref(20)

  function changePage(page: number) {
    currentPage.value = page
    return load({ query: searchQuery.value, page, size: pageSize.value })
  }

  function search() {
    return changePage(1)
  }

  return { searchQuery, currentPage, pageSize, changePage, search }
}
```

核对依赖方向、初始化次数、同一动作的触发次数和销毁后的行为。参数变化如何影响正在执行的任务见[异步与错误处理](../engineering/async-and-error-handling.md)。
