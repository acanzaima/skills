---
title: SFC Code Organization Order
impact: HIGH
impactDescription: 代码组织混乱会导致维护困难、难以理解组件结构，以及团队成员之间代码风格不一致
type: best-practice
tags: [vue3, composition-api, script-setup, code-organization, maintainability]
---

# SFC 代码组织顺序

## 先判断适用范围

常规组件默认执行 11 步。评审者应能在脚本前半段回答三个问题：调用方能传什么、组件依赖谁、有哪些功能入口。展开某个功能后就能看到它持有的状态、计算、监听和清理。

| 任务 | 适用标准 |
|---|---|
| 新组件或整体重构 | 按下表排列。没有明确项目规则时也执行。适用于业务页面、Widget、公共控件和通用布局。 |
| 新增一个功能 | 在已有对应区块添加声明和实现，保持上下文一致。旧代码混排时安排好本次新增内容，单独指出整体整理建议。 |
| 修复一个缺陷 | 保持最小修改。只移动修复所需的声明，不为统一排序扩大改动。 |
| 仅评审 | 先检查运行时行为，再给出有位置和具体动作的组织建议。没有获得修改任务时不改文件。 |

**简单组件豁免需要同时满足**：单一职责，输入到输出的路径一眼可读，没有需要独立追踪的资源、异步时序或跨功能依赖。一个按钮带样式计算和点击转发、一个计数器带本地步长与确认事件都可简化。即使只有十几行，若同时发起请求、注册监听并对外暴露刷新方法，仍按常规组件处理。单个宏、文件名、行数都不能独立决定分类。

## 标准组织顺序

import、类型、纯常量先放好。只保留当前组件需要的步骤，按相对次序检查。以下是本技能的评审约定，Vue 的语义要求独立检查。

| 步骤 | 声明 | 评审重点 |
|---|---|---|
| 1 | `defineOptions` | 需要稳定命名、透传策略等选项时使用。允许按文件名推断。 |
| 2 | `defineProps` | 默认值和校验跟随声明，`defineSlots` 可紧随输入接口。 |
| 3 | `defineModel` | 保留命名、父子初值、修饰符和受控行为。手写受控接口继续用第 2、5 步。 |
| 4 | `inject` | 明确必需依赖、可选默认值与缺失处理。 |
| 5 | `defineEmits` | 事件名、载荷、触发条件和次数。 |
| 6 | Store | 按当前实例获取，按需 `storeToRefs`。 |
| 7 | 外部 composables | 从其他模块导入的组合式函数，包括框架、UI 和领域依赖。 |
| 8 | 功能声明与编排 | 按依赖顺序列出局部功能、跨功能事件和初始化入口。单个派生值直接内联。 |
| 9 | `provide` | 下游可用的上下文和修改入口。 |
| 10 | `defineExpose` | 只暴露调用方需要的能力，位于首次顶层 await 之前。 |
| 11 | 功能实现 | 按第 8 步的声明顺序组织局部 `function useXxx()` 和具名方法。 |

### 如何把功能放到第 8 和第 11 步

- 有独立状态、派生值和操作的一组逻辑，优先在第 8 步解构其接口，在第 11 步定义函数。直接调用的局部函数采用可提升的函数声明，避免先调用后声明的 `const` 箭头函数。
- 把跨功能协调留在第 8 步，例如翻页后刷新。功能独占的 watcher、请求和清理放进对应实现。不要仅为一个 ref 或简单 computed 添加包装。
- 仅当前页面需要的实现可以留在底部。出现复用或独立测试价值时再提取，提取后在第 7 步调用。区块较多时用业务名分隔，不需要打印 11 个编号。
- 已经由外部 composable 或子组件实现的功能不再加空壳。没有局部实现时可以直接结束于第 8、9 或 10 步。大型页面可拆子组件，每个 SFC 独立判断。

### 必要例外

先遵循用户要求、该模块明文规范和强制 lint。发现项目已有多种随意排列时，以本规范为默认。若项目要求 emits 紧随 props，仅调整冲突项，不放弃后续顺序。

重排前画出初始化依赖。例如 `useRows` 同步执行 `watch(..., { immediate: true })`，回调读取分页状态，就必须先初始化分页。函数声明提升不能让闭包中的 `const` 提前初始化。若第 7 步的外部函数依赖第 8 步局部状态，先声明必要状态再调用；不要把初始化移到 mounted 或改成延迟 watcher 来满足排序。顶层 await、注册 hook 的先后和 provide 时点同样优先。说明偏离发生在哪里以及保护了什么行为。

宏排序可由 `vue/define-macros-order` 部分验证。运行时次序、功能边界和是否符合豁免条件需要评审。参考[自动检查边界](maintenance-strategy.md#自动检查的边界)。

## 完整顺序示例

商品选择器有筛选、选中、注入和对外重置能力。示例假设 `./catalog` 已提供商品列表的 InjectionKey、只读条数的 InjectionKey、收藏 Store 和文案函数。这里的 11 步各有职责。目标项目缺少某项需求时直接省略对应步骤。

```vue
<script setup lang="ts">
import { computed, inject, provide, ref } from 'vue'
import { catalogKey, countKey, useFavoritesStore, useLabels } from './catalog'

defineOptions({ name: 'CatalogPicker' })
const props = defineProps<{ favoritesOnly?: boolean }>()
const selected = defineModel<string>({ required: true })
const catalog = inject(catalogKey)
if (!catalog) throw new Error('Catalog provider is required')
const emit = defineEmits<{ select: [id: string] }>()

const favorites = useFavoritesStore()
const { searchLabel } = useLabels()

// 功能入口
const { keyword, rows, reset } = useFilter(catalog)
const count = computed(() => rows.value.length)
provide(countKey, count)
defineExpose({ reset })

// 筛选
function useFilter(source: Readonly<{ value: readonly { id: string, name: string }[] }>) {
  const keyword = ref('')
  const rows = computed(() => source.value.filter(item =>
    (!props.favoritesOnly || favorites.has(item.id)) &&
    item.name.includes(keyword.value.trim())
  ))
  function reset() {
    keyword.value = ''
  }
  return { keyword, rows, reset }
}

// 选择
function select(id: string) {
  selected.value = id
  emit('select', id)
}
</script>

<template>
  <input v-model="keyword" :aria-label="searchLabel" />
  <button v-for="item in rows" :key="item.id" type="button"
    :aria-pressed="selected === item.id" @click="select(item.id)">
    {{ item.name }}
  </button>
  <slot />
</template>
```

没有上述依赖的常规列表，参见[分页、列表与选择的前后对照](../examples/sfc-refactor.md)。极简组件参见[计数器](../examples/golden/simple-clean-component.input.vue)。

## 评审示例

- **行为缺陷**：第 8 步先调用列表，立即执行的请求读取尚未初始化的页码。先创建分页，验证首次请求一次且页码正确。
- **组织建议**：选择事件声明夹在两个请求实现之间，评审者必须展开底部才能确认载荷。将 `defineEmits` 移到第 5 步，选中操作保留在第 11 步。
- **无需改动**：单一格式化组件只有 props、computed 和一次事件转发，接口连续可读。不要为其补区块、Store 或 `useXxx`。

参考 [Vue Composition API FAQ](https://vuejs.org/guide/extras/composition-api-faq.html) 和 [script setup](https://vuejs.org/api/sfc-script-setup.html)。
