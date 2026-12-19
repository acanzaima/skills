# 何时提取文件

先分清两件事。把相关逻辑收进局部函数，方便从 SFC 顶部读出功能。需要从其他文件调用或单独测试其中的契约时，再把函数移到独立文件。同一 SFC 创建两份独立状态可以调用两次局部函数。组件挂载测试也不要求把内部逻辑导出。

| 实际职责 | 默认形式 |
|---|---|
| 整个 SFC 符合[简单组件豁免](../components/sfc-code-organization.md#先判断适用范围) | 可以在组件内直接写状态、派生值和处理器 |
| 常规 SFC 私有功能，包括单个派生值或处理器 | [第 8 步调用，第 11 步在所属功能内实现](use-function-pattern.md) |
| 只有一个调用方且无需独立测试的缓存查询 | 查询配置放进所属功能，沿用[已有查询约定](../architecture/file-conventions.md#遇到职责交叉时) |
| 独立 UI 和交互 | [子组件](../components/component-design.md) |
| 需要独立测试或跨文件复用的 Vue 状态和副作用 | 外部 composable |
| 纯计算、格式化和校验 | 普通函数 |
| HTTP 请求、独立操作或对接外部依赖 | 按[职责表](../architecture/file-conventions.md#遇到职责交叉时)分别选 API、服务或工厂 |
| 单个 Store 独有的写入约束 | Store action |

## 目录结构示例

按[直接使用方](../architecture/project-structure.md#从使用方确定位置)确定最小范围，再按[文件约定](../architecture/file-conventions.md)命名。`ItemPicker` 和它的私有子组件共用 `useSelection`，文件在 `item-picker/composables/`。若页面入口也直接调用，移到页面的 `composables/`。独立测试始终紧邻实现。参见[同一文件的归属对照](../../examples/architecture/placement.md)。

## 提取步骤

1. 列出读写的外部值、被调用的方法、初始化时机和清理归属。将隐式依赖缩小到传值、getter、ref 或回调。
2. 区分快照与持续追踪。返回需要被解构的响应式值时保留 ref 或 computed。调用方不需要的内部细节保持私有。
3. 调用次数与位置不变。组件外调用时明确注入和生命周期要求。不要把原本每次创建的状态移到模块顶层。
4. 拆分导致大量透传、循环依赖或单纯转发时，重新检查边界。复查输入替换、错误、竞态和销毁后的状态。

## 响应式输入与失效

以下片段假定调用方在活动作用域内调用，`searchAPI` 由项目提供并接收取消信号。

```typescript
// ✅ 好 — 接受值、ref 或 getter；生命周期由当前 setup/effectScope 持有
import { ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'

export function useSearch(query: MaybeRefOrGetter<string>) {
  const results = ref<string[]>([])
  const error = ref<unknown>(null)

  watch(
    () => toValue(query),
    async (q, _old, onCleanup) => {
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      error.value = null
      if (!q.trim()) {
        results.value = []
        return
      }
      try {
        // searchAPI 是项目 API，需接收 signal；即使它忽略 abort，也不提交过期结果
        const data = await searchAPI(q, { signal: controller.signal })
        if (!controller.signal.aborted) results.value = data
      } catch (cause) {
        if (!controller.signal.aborted) error.value = cause
      }
    },
    // 静态值不会自己变化，必须 immediate 才会发出首次请求
    { immediate: true }
  )

  return { results, error }
}
```

在资源创建处记录所有者。单次监听重跑时用 onCleanup，作用域结束时用 onScopeDispose，要求组件实例的挂载和卸载使用组件钩子。见[资源归属](../reactivity/watchers-and-lifecycle.md#哪个生命周期拥有资源)。

## 参考

- [Vue.js Composables](https://vuejs.org/guide/reusability/composables.html)
- [VueUse - Collection of Vue Composition Utilities](https://vueuse.org/)
- [Vue.js Composition API FAQ](https://vuejs.org/guide/extras/composition-api-faq.html)
