---
title: SFC Code Organization Order
impact: HIGH
impactDescription: 代码组织混乱会导致维护困难、难以理解组件结构，以及团队成员之间代码风格不一致
type: best-practice
tags: [vue3, composition-api, script-setup, code-organization, maintainability]
---

# SFC 代码组织顺序

## 先判断适用范围

决定文件和子组件归属时先看[组件拆分与组织](component-design.md)。常规组件默认执行 11 步。评审者应能在脚本前半段回答三个问题：调用方能传什么、组件依赖谁、有哪些功能入口。展开某个功能后就能看到它持有的状态、计算、监听和清理。

| 任务 | 适用标准 |
|---|---|
| 新组件或整体重构 | 按下表排列。没有明确项目规则时也执行。适用于业务页面、Widget、公共控件和通用布局。 |
| 新增一个功能 | 在已有对应区块添加声明和实现，保持上下文一致。旧代码混排时安排好本次新增内容，单独指出整体整理建议。 |
| 修复一个缺陷 | 保持最小修改。只移动修复所需的声明，不为统一排序扩大改动。 |
| 仅评审 | 先检查运行时行为，再给出有位置和具体动作的组织建议。没有获得修改任务时不改文件。 |

**简单组件豁免需要同时满足**：单一职责，输入到输出的路径一眼可读，没有需要独立追踪的资源、异步时序或跨功能依赖。一个按钮带样式计算和点击转发、一个计数器带本地步长与确认事件都可简化。即使只有十几行，若同时发起请求、注册监听并对外暴露刷新方法，仍按常规组件处理。单个宏、文件名、行数都不能独立决定分类。

## 标准组织顺序

import 和类型声明在前（局部常量放第 8 步，需要导出的常量放普通 `<script>`）。只保留当前组件需要的步骤，按相对次序检查。以下是本技能的评审约定，Vue 的语义要求独立检查。

| 步骤 | 声明 | 评审重点 |
|---|---|---|
| 1 | `defineOptions` | 需要稳定命名、透传策略等选项时使用。允许按文件名推断。 |
| 2 | `defineProps` | 默认值和校验跟随声明。 |
| 3 | `defineEmits` | 事件名、载荷、触发条件和次数。 |
| 4 | `defineModel` | 保留命名、父子初值、修饰符和受控行为；`defineSlots` 位于本步末尾、`inject` 之前，省略 model 时仍保留此相对顺序。手写受控接口继续用第 2、3 步。 |
| 5 | `inject` | 明确必需依赖、可选默认值与缺失处理。 |
| 6 | Store | 按当前实例获取，按需 `storeToRefs`。 |
| 7 | 环境与实例依赖 | 取得路由、国际化、媒体环境、实例属性和模板引用等。 |
| 8 | 功能声明与页面编排 | 局部常量、功能调用与派生 → 顶层模板事件处理器与跨功能协调 → 组件级监听与初始化。 |
| 9 | `provide` | 下游可用的上下文和修改入口。 |
| 10 | `defineExpose` | 只暴露调用方需要的能力，位于首次顶层 await 之前。 |
| 11 | 功能实现 | 按第 8 步调用顺序放局部 `function useXxx()`，再放私有辅助函数。 |

### 环境、功能与实现

看这次调用在组件中承担的职责。`usePermission()` 只读取已有权限能力、`useConfirmDialog()` 只取得确认服务时放第 7 步。若调用负责加载当前页面的字典、维护某个弹窗的显隐与提交状态，就放第 8 步。函数名和文件位置都不能单独决定步骤。

- 第 7 步默认先取 `useAttrs()`、`useSlots()`，再取 `useRoute()`、`useI18n()`、`useMediaQuery()` 等环境能力，最后是 `useId()`、`useTemplateRef()` 或旧版模板 ref。已有 `defineSlots` 时不用再取 slots。
- 第 8 步先放局部常量与值、功能调用与派生。顶层声明的模板事件处理器都放在这里，包括只更新选中项并发出事件的 `select`，也包括翻页后刷新列表的 `onPageChange`。随后注册组件级 `watch`、`onMounted` 等。依赖和注册时序优先。
- 例如 `usePagination()` 先于依赖页码的 `useRows()`，两者都在第 8 步。提取 `useRows.ts` 时保留调用位置，按需显式传递原有闭包依赖。
- 有独立状态、派生值和操作的一组逻辑，优先在第 8 步解构其接口，在第 11 步定义函数。直接调用的局部函数采用可提升的函数声明，避免先调用后声明的 `const` 箭头函数。
- 若第 8 步已有 `const { selectRow } = useSelection()`，模板直接绑定 `selectRow`。函数体、私有监听和清理留在 `useSelection` 内，局部实现位于第 11 步。无需再写转发函数。
- 仅当前页面需要的实现可以留在底部。出现实际复用或独立测试需求时再[提取文件](../composables/feature-extraction.md)。区块较多时用业务名分隔，不需要打印 11 个编号。
- 已经由外部 composable 或子组件实现的功能不再加空壳。没有局部实现时可以直接结束于第 8、9 或 10 步。大型页面可拆子组件，每个 SFC 独立判断。

### 必要例外

先遵循用户要求、该模块明文规范和强制 lint。发现项目已有多种随意排列时，以本规范为默认。若项目要求 `defineModel` 位于 `defineEmits` 之前或开启 `defineExposeLast`，仅调整冲突项，保留其余顺序。

若项目启用的 `no-use-before-define` 或 `@typescript-eslint/no-use-before-define` 确实限制函数声明，只把受限声明前移到首次使用前，保持功能调用和初始化的相对次序。不关闭规则，也不单为排序提取文件。

重排前画出初始化依赖。例如 `useRows` 同步执行 `watch(..., { immediate: true })`，回调读取分页状态，就必须先初始化分页。函数声明提升不能让闭包中的 `const` 提前初始化。即使环境依赖也要等其输入就绪。不要把初始化移到 mounted 或改成延迟 watcher 来满足排序。顶层 await、注册 hook 的先后和 provide 时点同样优先。说明偏离发生在哪里以及保护了什么行为。

顶部宏排序可由 `vue/define-macros-order`（如 `order: ['defineOptions', 'defineProps', 'defineEmits', 'defineModel', 'defineSlots']`）验证。运行时次序、功能边界和是否符合豁免条件需要评审。参考[自动检查边界](../engineering/testing-strategy.md#自动检查的边界)。

## 模板和样式

- 模板按实际渲染结构组织。单个赋值或转发可内联，多步操作使用具名处理器，重复或含分支的派生表达式提到 computed。保留事件修饰符、属性透传、插槽和焦点行为。
- 先沿用项目样式体系。无约定时局部样式使用 SFC 的 `<style scoped>`，按模板区块排列。已有 CSS Modules 时沿用。仅需独立交付或实际共用时提取样式，核对作用域和覆盖顺序。

## 按需对照

[完整 11 步示例](../../examples/components/sfc-order.md)演示相对顺序。[重构前后](../../examples/components/sfc-refactor.md)用于检查拆分是否改变行为。简单组件参见[简单组件对照](../../examples/components/sfc-order.md#简单组件对照)。示例中的依赖和命名不构成额外要求。

## 评审示例

- **行为缺陷**：第 8 步先调用列表，立即执行的请求读取尚未初始化的页码。先创建分页，验证首次请求一次且页码正确。
- **组织建议**：选择事件声明夹在两个请求实现之间，评审者必须展开底部才能确认载荷。将 `defineEmits` 移到第 3 步，顶层模板处理器 `select` 放在第 8 步。
- **无需改动**：单一格式化组件只有 props、computed 和一次事件转发，接口连续可读。不要为其补区块、Store 或 `useXxx`。

参考 [Vue Composition API FAQ](https://vuejs.org/guide/extras/composition-api-faq.html) 和 [script setup](https://vuejs.org/api/sfc-script-setup.html)。
