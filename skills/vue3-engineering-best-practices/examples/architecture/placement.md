# 相同职责在不同范围中的位置

假设已有页面 `pages/item-list/ItemListPage.vue`。新增一段选择逻辑时，按实际使用范围决定它的位置。每行代表一种独立情况。

| 情况 | 位置 |
|---|---|
| 页面内的一个派生值 | 直接放入页面第 8 步 |
| 页面入口独用、包含多项状态和操作且无需独立测试 | 第 8 步调用 `useSelection()`，第 11 步定义局部函数 |
| 仅页面的 `ItemPicker` 子组件使用，需要独立测试 | `pages/item-list/components/item-picker/composables/useSelection.ts`，测试与实现同层 |
| 页面入口独用且需要独立测试，或同页不同子树复用 | `pages/item-list/composables/useSelection.ts` |
| 同一模块多页遵循相同规则 | `<模块根>/composables/useSelection.ts` |
| 跨模块且已去除特定模块依赖 | `src/shared/composables/useSelection.ts` |

提取前后，功能调用都在第 8 步。如果依然依赖原模块规则，则通过该模块的公开入口提供。提取文件只复用实现。需要共享同一份状态时，在共同上层调用一次。

下面的简短片段说明每次调用都有独立状态。函数内的结构和接口在移动文件后保持不变。

```ts
import { ref } from 'vue'

export function useSelection() {
  const selectedId = ref<string>()
  function select(id: string) {
    selectedId.value = id
  }
  return { selectedId, select }
}
```
