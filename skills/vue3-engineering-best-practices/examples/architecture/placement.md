# 相同职责在不同范围中的位置

假设单模块页面为 `src/pages/item-list/ItemListPage.vue`。以下各行是独立需求，按[直接使用方](../../reference/architecture/project-structure.md#从使用方确定位置)判断，不需要逐级创建目录。

| 谁需要选择逻辑 | 实现放在哪里 | 谁在第 8 步调用 |
|---|---|---|
| 整页符合[简单组件豁免](../../reference/components/sfc-code-organization.md#先判断适用范围)，只持有一个选中值 | 页面内联 `ref` 和事件处理器 | 无需额外函数 |
| 常规页面独有选择功能，哪怕只有选中值和一个动作 | 页面第 11 步局部 `function useSelection()` | 页面一次 |
| 同一页面文件内有两个独立选择区，规则相同且无需单测 | 仍只定义一个局部 `useSelection` | 页面调用两次，各持有一份状态 |
| `ItemPicker` 独用，需单独测试 | `src/pages/item-list/components/item-picker/composables/useSelection.ts` | 每个 `ItemPicker` 实例一次 |
| 页面持有选择，需单独测试 | `src/pages/item-list/composables/useSelection.ts` | 页面一次，子组件接收结果 |
| 同页 `ItemPicker` 和 `ItemTable` 分别维护选择 | `src/pages/item-list/composables/useSelection.ts` | 两个组件各自调用 |
| 另一页也直接使用同样的逻辑 | `src/composables/useSelection.ts` | 原调用方不变，新页面按需调用 |
| 新模块也需要原模块的选择规则 | 原模块 `src/composables/useSelection.ts`，从 `src/public.ts` 公开 | 各使用方经允许的路径调用 |
| 多模块直接复用且实现不依赖任一模块 | `src/shared/composables/useSelection.ts` | 仍按实际状态所有者调用 |

独立测试 `useSelection.spec.ts` 紧邻实现。另一页只是渲染整个 `ItemPicker` 时，移动组件组即可，私有选择逻辑留在组内。跨模块的例子假设从单模块增量演进，具名模块之间改用[各自公开入口](../../reference/architecture/module-boundaries.md#公开入口)。

## 一份状态与两份状态

下面的页面需要独立测试选择逻辑。两个选项展示同一份选择，只有页面导入实现。沿着模板的 `@select` 可追到第 8 步的 `select` 和对应文件中的唯一写入。

### src/pages/item-list/composables/useSelection.ts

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

### src/pages/item-list/ItemListPage.vue

```vue
<script setup lang="ts">
import ItemChoice from './components/ItemChoice.vue'
import { useSelection } from './composables/useSelection'

// 两个选项共享本页的选中值
const { selectedId, select } = useSelection()
</script>

<template>
  <ItemChoice v-for="id in ['a', 'b']" :key="id"
    :id="id" :selected="selectedId === id" @select="select" />
</template>
```

### src/pages/item-list/components/ItemChoice.vue

```vue
<script setup lang="ts">
const props = defineProps<{ id: string, selected: boolean }>()
const emit = defineEmits<{ select: [id: string] }>()
</script>

<template>
  <button type="button" :aria-pressed="selected" @click="emit('select', props.id)">
    {{ id }}
  </button>
</template>
```

先点 a 再点 b，只有 b 选中。重新挂载一个页面实例，它没有选中项。若换成同页两个独立选择区 `components/ItemPicker.vue` 和 `components/ItemTable.vue`，则两者各从 `../composables/useSelection` 导入并各调用一次。改变一处选择不应影响另一处。
