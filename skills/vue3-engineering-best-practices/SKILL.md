---
name: vue3-engineering-best-practices
description: "Vue 3 工程最佳实践。Use for predictable project structure, module boundaries, file naming, component design and code review in Vue 3 + TypeScript. 适用于新建、修改、重构与评审项目目录、页面、SFC 和 composable。覆盖依赖方向、状态归属、Composition API、script setup、Pinia、响应式性能、SSR 与测试。常规 SFC 默认按 11 步组织和评审。"
license: MIT
metadata:
  author: github.com/acanzaima
  version: 2.0.0
  tags: [vue3, architecture, composition-api, script-setup, typescript, pinia, composables, reactivity, testing]
---

# Vue 3 工程最佳实践

以 Vue 3.3+、Composition API 和 TypeScript 为默认技术栈。**让相同职责的代码落在可预测的位置，让评审者能从统一入口找到接口、依赖、状态与实现。** 规范给出通用决策和默认位置。示例只用于说明，不能据此增加业务流程、项目依赖或无关文件。

## 执行顺序

1. **限定范围**。区分新建、整体重构、增量开发、局部修复和只读评审。查看目标包、入口、相邻文件和调用方。只改任务涉及的内容。评审只给具体位置、影响和最小建议。
2. **确定约束**。优先遵循用户要求、运行时与框架约束、项目明文规范和强制 lint。目录、命名和 Store 风格分别从近到远查找[同职责先例](reference/architecture/project-structure.md#规则优先级)，没有稳定先例才用默认值。常规 SFC 始终按 11 步评审，只调整直接冲突的步骤。
3. **确定归属和职责**。先确认调用方、状态所有者和生命周期，再按下表决定文件位置、命名和内部顺序。只读取本次决策所需的参考。先复用已有实现，不预建空目录、占位抽象或转发层。
4. **验证结果**。核对实际工具链、依赖方向、调用契约和行为。架构设计任务给出必要的文件树、归属及依赖关系。局部修改无需附带全项目设计。

发生冲突时，依次保证 **运行时正确性和公开契约 → 模块边界和状态归属 → 目录、命名和代码顺序 → 按需优化**。评审区分行为缺陷、越界依赖和组织建议。先复核实际约束，不用低优先级偏好扩大改动。

## 默认组织规范

| 顺序 | 判断 | 默认做法 |
|---|---|---|
| 1 | 项目根 | 先定位包和入口。单模块用 `src/`，多模块用 `src/modules/<module>/`，应用装配在 `src/app/`。存量首次新增独立模块时保留原根，只将新模块放入 `modules/`。见[项目目录](reference/architecture/project-structure.md)。 |
| 2 | 模块边界 | 按共同变化的职责、状态归属和公开契约划分。模块外只经公开入口，内部直接引用具体实现。见[模块划分](reference/architecture/module-boundaries.md)。 |
| 3 | 页面与组件 | 页面位于 `<模块根>/pages/<page>/<Name>Page.vue`。页面协调功能，子组件负责独立 UI 和交互。见[页面组织](reference/architecture/page-organization.md)与[组件拆分](reference/components/component-design.md)。 |
| 4 | 文件归属 | API 与传输类型按资源放在 `<模块根>/api/<resource>.ts`，Store 也归所属模块。其余实现按实际使用方选最小范围，从文件内、组件、页面到模块。独立测试不扩大范围。跨模块仍有明确归属时由原模块公开，只有与模块无关且实际共用的能力进入 `src/shared/`。见[位置对照](examples/architecture/placement.md)。 |
| 5 | 职责与命名 | 在选定范围内用 `components/<Name>.vue`、`composables/use<Name>.ts` 等统一形式。目录 kebab-case，组件 PascalCase，普通 TS 文件 camelCase。见[文件职责和内部顺序](reference/architecture/file-conventions.md)。 |
| 6 | 状态与依赖 | 每项状态有一个权威来源。复用实现与共享实例分别判断。上层协调下层，通用层不反向依赖具体模块。见[状态归属](reference/state/state-ownership.md)和[依赖方向](reference/architecture/dependency-direction.md)。 |
| 7 | 单文件组件 | 新建 SFC 默认使用 `<script setup lang="ts">` → `<template>` → `<style>`，缺失块跳过。脚本使用下方 11 步。 |

## 11 步 SFC 评审规范

**常规 `<script setup>` 默认按以下相对顺序组织。新项目和没有成文约定的模块同样适用。** import 和类型声明在前（局部常量放第 8 步，需要导出的常量放普通 `<script>`）。跳过不存在的步骤，不为凑齐顺序添加宏、依赖、空注释或包装函数。

```text
 1  defineOptions                 组件选项，按需声明
 2  defineProps                   输入和默认值
 3  defineEmits                   输出事件
 4  defineModel                   双向绑定，保留已有受控契约
 5  inject                        注入依赖
 6  Store                         例如 useAppStore()
 7  环境与实例依赖                例如 useRoute()、useI18n()、useTemplateRef()
 8  功能声明与页面编排             局部常量、功能调用与派生、顶层模板事件处理器、跨功能协调、组件级监听与初始化
 9  provide                       向下游提供依赖
10  defineExpose                  公开方法
11  功能实现                      局部 function useList() 等实现和私有辅助函数
```

| 场景 | 怎么做 |
|---|---|
| 新建、整体重构 | 默认按 11 步。多项职责、跨功能联动或需要单独管理副作用时，第 8 步列出功能入口，第 11 步集中局部实现。 |
| 特别简单的组件 | 仅当职责单一、接口和实现可以连续读完、没有需要独立追踪的副作用或跨功能编排时，允许直接写 props、派生值和事件处理。无需区块或 `useXxx` 包装。 |
| 增量开发、局部修复 | 新增声明落到对应位置。局部修复保持最小差异，不借机重排全文件。 |
| 只做评审 | 先报行为缺陷，再按 11 步指出具体顺序偏差、阅读成本和建议位置。简单组件符合豁免时不提格式意见。 |
| 与硬约束冲突 | 用户明确要求、模块明文规范、强制 lint 或初始化依赖优先。仅偏离必要步骤，说明原因，其余步骤照常。 |

按职责和依赖判断，不能仅凭行数、目录或已有代码没有分组就豁免。`defineSlots` 放在第 4 步末尾。第 7 步取得已有环境能力，第 8 步组织具体功能。功能返回的事件处理器直接使用，提取成文件后调用位置不变。重排前核对立即执行的 watcher、暂时性死区和顶层 await。详见[顺序、例外与评审示例](reference/components/sfc-code-organization.md)。

## 版本兼容性

稳定验证基线为 **Vue 3.5.47**。以目标包的运行时、编译器和消费者下限为准。3.3 可用 `defineOptions`、`defineSlots` 与 `toValue`。3.4 起使用稳定版 `defineModel`。3.5 起默认启用响应式 props 解构，并支持 `useTemplateRef`、`useId`、`onWatcherCleanup` 和数值 deep。参见 [API 下限、兼容写法与补丁差异](reference/engineering/version-compatibility.md)。不默认启用 RC/Vapor。

## 快速决策表

按目录浏览全部文档与示例见[资料索引](reference/README.md)。

| 领域 | 问题 | 参考阅读 |
|---|---|---|
| 架构 | 新项目、存量演进、Nuxt、组件库与多包 | [项目目录](reference/architecture/project-structure.md)、[三种目录示例](examples/architecture/layouts.md) |
| 架构 | 模块公开入口、懒加载、请求客户端 | [模块边界](reference/architecture/module-boundaries.md)、[依赖方向](reference/architecture/dependency-direction.md) |
| 架构 | 组件私有文件、API、服务、工具和查询 | [位置对照](examples/architecture/placement.md)、[文件约定](reference/architecture/file-conventions.md) |
| 架构 | 页面拆分与状态共享 | [页面组织](reference/architecture/page-organization.md)、[组件拆分](reference/components/component-design.md)、[状态归属](reference/state/state-ownership.md) |
| 组件 | 新建、重构或评审 SFC | [SFC 代码组织](reference/components/sfc-code-organization.md)、[11 步示例](examples/components/sfc-order.md)、[SFC 重构示例](examples/components/sfc-refactor.md) |
| 组件 | Props/emits、`defineModel`、泛型、provide/inject | [script setup 最佳实践](reference/components/script-setup-best-practices.md)（含 [Provide/Inject](reference/components/script-setup-best-practices.md#provideinject-与-typescript)） |
| 组件 | 受控组件、透传、插槽、布尔转换、浮层 | [组件公共 API](reference/components/component-api-design.md) |
| 组合式函数 | 局部功能分组与提取独立文件 | [useXxx 函数模式](reference/composables/use-function-pattern.md)、[功能提取](reference/composables/feature-extraction.md)、[手动触发示例](examples/composables/manual-trigger.md) |
| 组合式函数 | 多个功能相互影响与协调 | [跨功能依赖](reference/composables/cross-feature-dependencies.md)、[外部状态与操作](examples/composables/collection.md) |
| 组合式函数 | 设计新的 composable 与测试写法 | [组合式函数设计模式](reference/composables/composable-design-patterns.md)（含 [测试](reference/composables/composable-design-patterns.md#9-测试-composable)） |
| 状态与响应性 | 新建 Store、内部顺序与组件外访问 | [Pinia 风格与实例归属](reference/state/pinia-best-practices.md) |
| 状态与响应性 | watcher 时序、卸载、SSR 和请求并发 | [副作用与异步任务](reference/reactivity/watchers-and-lifecycle.md)、[任务失效示例](examples/composables/task-lifetime.md) |
| 状态与响应性 | 页面慢、浅层响应式与动态组件选型 | [响应性与性能](reference/reactivity/reactivity-performance.md) |
| 工程与维护 | 类型、接口、DTO 与运行时校验 | [TypeScript 实践](reference/engineering/typescript-practices.md) |
| 工程与维护 | 查询、写入、超时、取消与错误展示 | [异步与错误处理](reference/engineering/async-and-error-handling.md) |
| 工程与维护 | 按变更风险选择验证方法 | [测试策略](reference/engineering/testing-strategy.md) |
| 工程与维护 | Vue 3.3–3.5 API 下限与补丁差异 | [版本兼容性](reference/engineering/version-compatibility.md) |
| 工程与维护 | 回归评测与维护发布 | [Golden 回归用例](examples/golden/README.md)、[维护与更新策略](reference/maintenance-strategy.md) |

## 关键约束

- 纯派生用 computed，独立状态优先 ref。浅层响应仅在更新方式匹配时采用。跨组件传递时核对引用是否改变。
- 读写遵循组件契约。props 不直接修改，事件和 model 保留初值、载荷与次数。跨函数传响应式输入时保留 ref 或 getter。
- 按调用上下文取得正确的 Store 实例，解构 state/getter 用 `storeToRefs`。Store 桥接、事件总线和项目私有封装按需使用。
- watcher、订阅和异步任务在所有者生命周期内创建、失效和清理。避免迟到结果覆盖当前状态。

## 完成前验证

- [ ] 对相同职责和使用范围，能否根据同一规则推导出相同的路径、命名和主要导出？确认公开入口与依赖方向。检查旧导入、路由、自动发现、类型出口和循环依赖。
- [ ] 页面和子组件的状态有明确所有者，事件、插槽、URL、请求及错误处理契约可验证。
- [ ] 常规 SFC 按实际存在的 11 步检查相对顺序。说明必要偏离，校验简单组件豁免条件。
- [ ] 在目标项目使用已有检查命令，标明未执行项。技能源仓库的 `npm test` 仅用于维护技能。
- [ ] 按项目配置运行类型检查、lint 和相关测试。涉及异步状态时覆盖竞态与清理。
- [ ] 对比请求次数、初始化时序、组件卸载或停用后的行为。将有意修复的缺陷与等价重构分开说明。
- [ ] 仅沿用适用的项目封装，局部修复不附带整文件重排。
