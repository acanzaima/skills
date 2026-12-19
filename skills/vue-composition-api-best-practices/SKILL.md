---
name: vue-composition-api-best-practices
description: "Vue 3 工程最佳实践。Use for predictable project structure, module boundaries, file naming, component design, refactoring, and code review in Vue 3 + TypeScript (SPA, SSR, Nuxt, monorepo, component library). Covers Composition API, script setup, defineModel, Vue Router, Pinia, composables, form state, reactivity, effectScope, and testing. 适用于新建、修改、重构与评审项目目录、页面、SFC 和 composable。常规 SFC 默认按 11 步组织和评审。"
license: MIT
metadata:
  internal: true
  author: github.com/acanzaima
  version: 2.0.0
  tags: [vue3, architecture, composition-api, script-setup, typescript, pinia, composables, reactivity, testing]
---

# Vue 3 工程最佳实践

默认使用 Vue 3.3+、Composition API 和 TypeScript。**让阅读路径可预测。** 同一项目中，按职责和使用范围找到文件，从路由或调用点进入 SFC，只读第 1–10 步就能说清组件做什么、依赖谁、各功能如何协作。需要细节时，在 IDE 中从功能调用跳到第 11 步或外部文件，查看状态、写入和清理。

沿用项目词汇和公开契约。新名称要让人读出业务含义和角色，如 `useSelection` 管理选择、`selectRow` 选中一行。评审关注语义和可定位性，允许同样清楚的不同用词。

## 执行顺序

1. **限定改动**。新建或整体重构才规划整体结构。增量开发只为新增职责选位置。局部修复不附带迁移和重排。只读评审不改文件。
2. **找现行实现**。从目标包的真实入口追踪注册、导入和调用方。已有文件负责这项契约时就地扩展。遵循用户要求、框架约束、项目明文规范和强制 lint。目录、命名、导出和 Store 风格分别查[同职责先例](reference/architecture/project-structure.md#规则优先级)，仅对缺少依据的项使用默认值。
3. **分清实现和实例**。谁直接使用这段实现，决定是否拆文件和放在哪里。谁写入、共享和释放状态，决定在哪里调用、调用几次。仅通过 props 接收结果的子组件和配套测试都不扩大实现范围。
4. **检查改动**。先验证行为和公开契约，再查模块边界与状态归属，最后查位置、命名和声明顺序。不要为套用示例增加依赖、空目录、转发层或业务流程。

## 默认组织规范

| 按顺序判断 | 无项目约定时的做法 |
|---|---|
| 属于哪个模块 | `src/` 是单模块根。单一视图可只用 `App.vue`。增加页面不自动建模块。多个能力各自满足[模块条件](reference/architecture/module-boundaries.md#何时建立模块)时，新项目用 `src/modules/<module>/`。存量项目保留原根，只把新模块放进 `modules/`。 |
| 有固定位置吗 | 应用装配在 `src/app/`。相对于模块根，页面用 `pages/<page>/<Name>Page.vue`，资源 API 与 DTO 用 `api/<resource>.ts`，Store 用 `stores/use<Name>Store.ts`。仅一页调用也一样。 |
| 要拆文件吗 | 常规 SFC 先在文件内封装自身功能，第 8 步调用、第 11 步实现。跨文件复用或需要独立测试再[提取 composable](reference/composables/feature-extraction.md)。独立 UI 考虑[子组件](reference/components/component-design.md)，脱离视图可独立调用的多步流程考虑服务。 |
| 放到哪一层 | 从组件私有子树、页面、模块中选能覆盖直接调用方的[最小范围](reference/architecture/project-structure.md#从使用方确定位置)。模块内直达实现，跨模块走所有者的公开入口。只有实际跨模块共用且不依赖具体模块的能力进 `src/shared/`。 |
| 文件叫什么 | 在所选范围下用 `components/<Name>.vue`、`composables/use<Name>.ts`、`services/<operation>.ts` 或 `utils/<action>.ts`。目录 kebab-case，组件 PascalCase，普通 TS 文件 camelCase。单一操作的具名导出与文件同名。见[职责和内部顺序](reference/architecture/file-conventions.md)。 |

例如，同页的 `ItemPicker` 和 `ItemTable` 按相同规则各自选择，就从页面 `composables/useSelection.ts` 导入，各调用一次。若两者展示同一份选择，由共同父级持有并向下传值。没有其他调用或独立测试需求时可留在父级文件。见[位置和调用对照](examples/architecture/placement.md)。

## 11 步 SFC 评审规范

新建 SFC 默认按 `<script setup lang="ts">` → `<template>` → `<style>` 排列。**常规脚本按以下相对顺序组织和评审。** import 和类型声明在前。跳过不存在的块和步骤，不补空注释或包装函数。

```text
 1  defineOptions                 组件选项，按需声明
 2  defineProps                   输入和默认值
 3  defineEmits                   输出事件
 4  defineModel                   双向绑定，保留受控契约。defineSlots 放本步末尾
 5  inject                        注入依赖
 6  Store                         例如 useAppStore()
 7  环境与实例依赖                例如 useRoute()、useI18n()、useTemplateRef()
 8  功能入口与跨功能协调          调用功能、解构所需的值和动作，按需协调多个功能
 9  provide                       向下游提供依赖
10  defineExpose                  公开方法
11  功能实现                      按调用顺序封装局部 function useXxx()，集中各自的状态、派生、动作和副作用
```

**常规 SFC 的第 8 步是功能目录。** 只放功能调用、所需成员的解构和跨功能协调。每个功能调用上方写一行简短注释说明用途，用 `const { rows, count, reload } = useList()` 取出模板、其他功能或对外接口需要的成员。直接绑定返回的动作。需要联动时在这里编排，例如先重置分页再重新加载。依赖和执行时序优先，独立功能之间无需固定先后。

**第 11 步按功能封装实现。** 每个局部 `function useXxx()` 上方写一行注释说明职责。即使只有一个 `computed`、一个 `ref` 或一个事件处理器，也归入所属功能。比如在 `useList` 内计算并返回 `count`，由第 8 步解构取得。避免为每个表达式单建函数。见[完整示例](examples/components/sfc-order.md)。

| 场景 | 怎么做 |
|---|---|
| 新建、整体重构 | 默认按 11 步。第 7 步取已有环境能力，第 8 步调用本组件的功能。提取到外部文件后保留调用和注释，只移走对应实现。 |
| 特别简单的组件 | 豁免只适用于整个 SFC。仅当职责单一、接口和实现可以连续读完、没有需要独立追踪的副作用或跨功能编排时，允许直接写派生值和事件处理。无需功能注释或 `useXxx` 包装。 |
| 增量开发、局部修复 | 新增声明落到对应位置。局部修复保持最小差异，不借机重排全文件。 |
| 只做评审 | 先报行为缺陷，再按 11 步指出具体顺序偏差、阅读成本和建议位置。简单组件符合豁免时不提格式意见。 |
| 与硬约束冲突 | 用户明确要求、模块明文规范、强制 lint 或初始化依赖优先。仅偏离必要步骤，说明原因，其余步骤照常。 |

重排前核对立即执行的 watcher、暂时性死区和顶层 await。见[顺序、例外与评审示例](reference/components/sfc-code-organization.md)。

## 版本兼容性

稳定验证基线为 **Vue 3.5.47**。以目标包的运行时、编译器和消费者下限为准。3.3 可用 `defineOptions`、`defineSlots` 与 `toValue`。3.4 起使用稳定版 `defineModel`。3.5 起默认启用响应式 props 解构，并支持 `useTemplateRef`、`useId`、`onWatcherCleanup` 和数值 deep。参见 [API 下限、兼容写法与补丁差异](reference/engineering/version-compatibility.md)。不默认启用 RC/Vapor。

## 完成前验证

- **位置与依赖**。从真实调用点反查入口、主要导出和实现。移动后检查旧导入、别名、类型、自动发现、循环依赖与懒加载。
- **阅读路径**。常规 SFC 折叠第 11 步后，能否看清各项功能及联动？从第 8 步任选一个动作或派生值，沿调用跳到所属功能，核对入口用途和局部实现的职责说明。
- **状态与行为**。每项状态有一个权威来源。派生用 computed，独立状态优先 ref，跨函数保留 ref 或 getter。核对 Store 实例和 `storeToRefs`、props 单向数据流、事件与 model 的值和次数。验证请求时序、过期结果、停用和清理。
- **范围与证据**。检查实际存在的 SFC 步骤，保留必要偏离。用目标项目已有的类型检查、lint 和相关测试验证，注明未执行项。把行为修复与等价重构分开说明。
- **交付**。设计任务给出必要的路径、导出、所有者和调用关系。评审按风险列出具体位置、影响和最小修复，区分行为缺陷、越界依赖与组织建议。没有问题时不凑建议。

## 资料索引与按需查阅

只读当前决策需要的文档。先查规则，遇到边界问题再对照示例。

| 目录 | 文档 | 适用场景 |
|---|---|---|
| `reference/architecture/` | [project-structure.md](reference/architecture/project-structure.md) | 现行约定、项目根、最小范围、Nuxt、Widget、组件库、多包 |
| `reference/architecture/` | [module-boundaries.md](reference/architecture/module-boundaries.md) | 模块划分、公开入口、路由表与懒加载 |
| `reference/architecture/` | [dependency-direction.md](reference/architecture/dependency-direction.md) | 跨层导入、请求客户端装配、反向依赖与迁移 |
| `reference/architecture/` | [file-conventions.md](reference/architecture/file-conventions.md) | 默认路径、命名、API/服务/查询/纯函数、文件内部顺序 |
| `reference/architecture/` | [page-organization.md](reference/architecture/page-organization.md) | 页面编排、URL 参数与路由守卫 |
| `reference/components/` | [component-design.md](reference/components/component-design.md) | 组件拆分、私有目录成组、自动发现与提升 |
| `reference/components/` | [component-api-design.md](reference/components/component-api-design.md) | 受控行为、布尔转换、插槽回退、属性透传与浮层 |
| `reference/components/` | [script-setup-best-practices.md](reference/components/script-setup-best-practices.md) | 宏、泛型、响应式解构、模板引用、注入与顶层 await |
| `reference/components/` | [sfc-code-organization.md](reference/components/sfc-code-organization.md) | 11 步、简单组件豁免、lint 和初始化例外、评审示例 |
| `reference/composables/` | [use-function-pattern.md](reference/composables/use-function-pattern.md) | 第 8、11 步的局部功能和闭包依赖 |
| `reference/composables/` | [feature-extraction.md](reference/composables/feature-extraction.md) | 提取条件、步骤与响应式输入 |
| `reference/composables/` | [cross-feature-dependencies.md](reference/composables/cross-feature-dependencies.md) | 功能间传值、回调、编排、provide 与事件总线 |
| `reference/composables/` | [composable-design-patterns.md](reference/composables/composable-design-patterns.md) | 常见模式、参数、返回值、错误与 Vitest 测试 |
| `reference/state/` | [state-ownership.md](reference/state/state-ownership.md) | 局部与共享状态、路由、缓存、表单草稿与提交 |
| `reference/state/` | [pinia-best-practices.md](reference/state/pinia-best-practices.md) | Store 风格与内部顺序、实例归属、插件安装 |
| `reference/reactivity/` | [reactivity-performance.md](reference/reactivity/reactivity-performance.md) | 响应深度、对象身份、effectScope、渲染成本 |
| `reference/reactivity/` | [watchers-and-lifecycle.md](reference/reactivity/watchers-and-lifecycle.md) | watch 调度、清理、并发、SSR 与水合 |
| `reference/engineering/` | [typescript-practices.md](reference/engineering/typescript-practices.md) | 类型归属、外部数据校验与严格检查 |
| `reference/engineering/` | [async-and-error-handling.md](reference/engineering/async-and-error-handling.md) | 请求分工、并发策略与失败恢复 |
| `reference/engineering/` | [testing-strategy.md](reference/engineering/testing-strategy.md) | 按变更风险验证、lint 覆盖范围 |
| `reference/engineering/` | [version-compatibility.md](reference/engineering/version-compatibility.md) | Vue API 下限、补丁差异、Pinia 与预编译库 |
| `reference/engineering/` | [security-boundaries.md](reference/engineering/security-boundaries.md) | 模板、URL、外部脚本、SSR 与存储安全 |
| `examples/architecture/` | [layouts.md](examples/architecture/layouts.md) | 单模块、多模块懒加载、请求客户端、组件库 |
| `examples/architecture/` | [placement.md](examples/architecture/placement.md) | 选择逻辑的路径、导入和实例对照 |
| `examples/components/` | [sfc-order.md](examples/components/sfc-order.md) | 完整 11 步与简单组件对照 |
| `examples/components/` | [sfc-refactor.md](examples/components/sfc-refactor.md) | 分页、列表与选择的重构前后对照 |
| `examples/composables/` | [collection.md](examples/composables/collection.md) | 由调用方持有可写状态 |
| `examples/composables/` | [draft.md](examples/composables/draft.md) | 表单提交快照、继续编辑与切换记录 |
| `examples/composables/` | [manual-trigger.md](examples/composables/manual-trigger.md) | 手动提交与分页沿用已提交关键字 |
| `examples/composables/` | [task-lifetime.md](examples/composables/task-lifetime.md) | 超时、切换上下文和作用域清理 |
