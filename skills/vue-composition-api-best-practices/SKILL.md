---
name: vue-composition-api-best-practices
description: "Vue 3 组合式 API / script setup / TypeScript 的编写、重构与评审参考。Use when writing, refactoring, or reviewing Vue 3 SFCs, composables, Pinia store access, or reactivity/performance issues. 触发词：script setup, composable, useXxx, defineProps, defineEmits, defineModel, Pinia, storeToRefs, shallowRef, 响应式, 性能, 重构, 代码评审。常规 SFC 默认按 11 步组织和评审，简单组件可简化。Vue 2 / 纯 Options API 不适用。"
license: MIT
metadata:
  author: github.com/acanzaima
  version: 1.3.0
  tags: [vue3, composition-api, script-setup, typescript, pinia, composables, reactivity, performance]
---

让评审者从脚本顶部读出组件的对外接口、依赖和功能，再按需跳到实现。适用于 Vue 3.3+ 和 TypeScript。

## 先确定任务和模块

1. 看目标文件、同模块相邻组件、项目规范、lint 和构建入口。分别识别业务页面、公共组件库、Widget/插件、SPA 与 SSR。应用的自动导入、全局 Store 和路径别名不一定适用于库或独立测试。
2. 查 package.json、lockfile 和实际安装的 Vue、SFC 编译器、构建插件、vue-tsc、Pinia 与 peerDependencies。区分运行时与类型依赖。发布库还要核对消费方 Vue 下限。
3. 按下表决定改动范围。先读最相关的一篇 reference，沿必要链接补充。只请求评审时只报告问题，不修改文件。

## 11 步 SFC 评审规范

**常规 `<script setup>` 默认按以下相对顺序组织。新项目和没有成文约定的模块同样适用。** import、类型声明和模块常量在前。跳过不存在的步骤，不为凑齐顺序添加宏、依赖、空注释或包装函数。

```text
 1  defineOptions                 组件选项，按需声明
 2  defineProps                   输入和默认值
 3  defineModel                   双向绑定，保留已有受控契约
 4  inject                        注入依赖
 5  defineEmits                   输出事件
 6  Store                         例如 useAppStore()
 7  外部 composables              例如 useI18n()
 8  功能声明与页面编排             例如 const { rows, refresh } = useList()
 9  provide                       向下游提供依赖
10  defineExpose                  公开方法
11  功能实现                      例如 function useList() {}
```

| 场景 | 怎么做 |
|---|---|
| 新建、整体重构 | 默认按 11 步。多项职责、跨功能联动或需要单独管理副作用时，第 8 步列出功能入口，第 11 步集中局部实现。 |
| 特别简单的组件 | 仅当职责单一、接口和实现可以连续读完、没有需要独立追踪的副作用或跨功能编排时，允许直接写 props、派生值和事件处理。无需区块或 `useXxx` 包装。 |
| 增量开发、局部修复 | 新增声明落到对应位置。局部修复保持最小差异，不借机重排全文件。 |
| 只做评审 | 先报行为缺陷，再按 11 步指出具体顺序偏差、阅读成本和建议位置。简单组件符合豁免时不提格式意见。 |
| 与硬约束冲突 | 用户明确要求、模块明文规范、强制 lint 或初始化依赖优先。仅偏离必要步骤，说明原因，其余步骤照常。 |

按职责和依赖判断，不能仅凭行数、目录或已有代码没有分组就豁免。`defineSlots` 放在输入接口附近。重排前核对立即执行的 watcher、暂时性死区和顶层 await。详见[顺序、例外与评审示例](reference/sfc-code-organization.md)。

## 规则分级

| 层级 | 内容 | 应用方式 |
|---|---|---|
| A 正确性 | 类型和运行时契约、响应式、作用域归属、清理、竞态、Store 隔离 | 先验证行为。新 API 可用不意味着要迁移已有写法。 |
| B 代码组织 | 上述 11 步是技能的默认评审规范。`WithOut`、`useEmitt`、目录结构和业务封装是项目约定 | 排序与是否引入封装分别判断。仅在项目具备相应条件时沿用封装。 |
| C 按需选型 | `v-memo`、虚拟列表、浅层响应式、实验性 Suspense | 先确认收益、更新方式和风险。 |

## 版本兼容性

本技能面向 **Vue 3.3+**，部分功能需要更高的次版本号：

| 特性 | 最低版本 | 参考 |
|---------|:---:|---|
| `defineOptions`、`defineSlots`、泛型 SFC、命名元组 emits | 3.3+ | [script-setup](reference/script-setup-best-practices.md) |
| 组件名按文件名推断（`<script setup>`） | 3.2.34+ | [script-setup](reference/script-setup-best-practices.md) |
| `toValue()`、`toRef(getter)` | 3.3+ | [script-setup](reference/script-setup-best-practices.md) |
| `defineModel`、`useModel`、同名 `v-bind` 简写 | 3.4+ | [script-setup](reference/script-setup-best-practices.md) |
| `computed(previous)`、`watch` 的 `once` 选项 | 3.4+ | [reactivity](reference/reactivity-performance.md) |
| `useTemplateRef()` | 3.5+ | [script-setup](reference/script-setup-best-practices.md) |
| `useId()` / `app.config.idPrefix` | 3.5+ | [script-setup](reference/script-setup-best-practices.md) |
| `onWatcherCleanup()` | 3.5+ | [reactivity](reference/reactivity-performance.md) |
| 响应式 props 解构（直接解构 `defineProps()`） | 3.5+ 默认开启；旧版本默认用 `props.xxx` / `toRef`，`withDefaults` 仅设置默认值 | [script-setup](reference/script-setup-best-practices.md) |
| `useTemplateRef()` 静态模板类型推断 | 3.5+ 且 `@vue/language-tools` 2.1+ | [script-setup](reference/script-setup-best-practices.md) |
| `watch` 数值 `deep`、watch handle `pause/resume` | 3.5+ | [reactivity](reference/reactivity-performance.md) |
| `app.runWithContext()` | 3.3+，仅同步注入上下文 | [组件外上下文](reference/store-without-pattern.md#组件外-inject-与应用上下文) |
| `app.onUnmount()`、`onScopeDispose(fn, true)`、`Teleport defer`、懒水合 | 3.5+ | [版本与补丁差异](reference/version-compatibility.md) |

以 **Vue 3.5.47** 为稳定验证基线。多源数值 deep、once 重入和宏编译受补丁版本影响，先查[版本与补丁差异](reference/version-compatibility.md)。不默认启用 RC/Vapor。

## 快速决策表

| 问题 | 参考阅读 |
|---------|-------------|
| 新建、重构或评审 SFC | [SFC 代码组织](reference/sfc-code-organization.md) |
| 某个功能的逻辑分散在很多行中 | [useXxx 函数模式](reference/use-function-pattern.md) |
| 相同逻辑在多个组件中重复 | [功能提取](reference/feature-extraction.md) |
| 两个功能相互影响，但不知道正确的处理模式 | [跨功能依赖](reference/cross-feature-dependencies.md) |
| Props/emits 类型安全、`defineModel` 使用 | [script setup 最佳实践](reference/script-setup-best-practices.md) |
| 在 composables/工具函数/插件中无法访问 Store | [组件外 Store 访问](reference/store-without-pattern.md) |
| 如何组织新的组合式函数文件 | [组合式函数设计模式](reference/composable-design-patterns.md) |
| 受控组件、透传、插槽、布尔转换、浮层 | [组件公共 API](reference/component-api-design.md) |
| watcher 时序、卸载、SSR 和请求并发 | [副作用与异步任务](reference/watchers-and-lifecycle.md) |
| 页面感觉慢，可能是响应性问题 | [响应性与性能](reference/reactivity-performance.md) |
| 如何测试组合式函数 | [组合式函数测试](reference/composable-design-patterns.md#9-测试-composable) |
| 类型安全的 `provide`/`inject` | [script setup - Provide/Inject](reference/script-setup-best-practices.md#provideinject-与-typescript) |
| 10+ 个功能的大型页面，全部参数注入太冗长 | [跨功能依赖 - 模式 6](reference/cross-feature-dependencies.md#模式-6页面级编排混合策略) |
| 想看完整 SFC 重构前后对照 | [SFC 重构示例](examples/sfc-refactor.md) |
| 想验证 skill 是否稳定引导重构 | [Golden 回归用例](examples/golden/README.md) |
| 想维护或发布新版本 | [维护与更新策略](reference/maintenance-strategy.md) |

## 速查表

### 响应式 API 选择

```
基本类型            → ref
需要深层响应         → ref
纯派生值/按条件选组件 → computed
按引用替换的大对象或异步加载的组件 → shallowRef，跨组件更新优先换引用
引用稳定且需要深层响应的对象 → 可用 reactive，避免解构丢失追踪
无需响应式          → 普通变量；对象需要进入响应式图但不应被代理时才用 markRaw
```

### Store 访问规则

```
组件 setup 内 / setup 中同步调用的 composable → useAppStore()
组件外且能拿到 pinia                        → useAppStore(pinia)，依赖插件时先注册并安装
SSR、多应用、测试隔离                       → 显式传入对应 pinia，不要依赖全局单例
项目已有 WithOut 约定，且确认单应用/非请求隔离 → useAppStoreWithOut()
解构 state/getters → storeToRefs(store)，绑定的 action 可直接解构
```

> 判断标准是**调用时能否拿到正确的 pinia 实例**，不是文件是 `.vue` 还是 `.ts`。

### 反模式 TOP 5

| # | 反模式 | 正确做法 |
|---|--------|---------|
| 1 | 普通解构 props 导致属性替换不再被追踪 | 直接用 `props.xxx` / `toRef`；Vue 3.5+ 可直接解构 `defineProps()`，传给 watcher/composable 时用 getter |
| 2 | 组件外没有 active pinia 时直接用 `useXxxStore()` | 传入 `pinia`；仅项目已有 `useXxxStoreWithOut()` 约定时沿用 |
| 3 | 将不需要深层响应的组件定义对象做深层代理 | 纯派生用 `computed`，独立持有的组件引用可用 `shallowRef`；大型数据需要嵌套变更驱动 UI 时保留 `ref`，整体替换时再考虑 `shallowRef` |
| 4 | 混用 Options API + `<script setup>` | 只选一种风格（`<script>` + `inheritAttrs` 等官方例外除外） |
| 5 | 事件监听、定时器、请求不清理 | 按资源归属注册清理，过期请求同时防止迟到的结果回写 |

### 依赖模式速查

| 场景 | 推荐模式 |
|------|---------|
| 父子组件通信 | Props + Emits |
| 兄弟功能交互 | 回调参数（`onXxxChange`） |
| 跨层级局部共享 | Provide + Inject（优先 `InjectionKey`） |
| 全局共享状态 | Pinia |
| 复杂一对多通知 | 事件总线（`mitt` / 项目封装的 `useEmitt`），仅作备选 |
| 共享状态 | Store 桥接组合式函数（先确认新增了什么职责） |
| 功能编排 | 组合式函数编排模式 |
| 大型页面多功能编排 | 混合策略（核心链显式 + 叶子闭包） |

## 完成前验证

- [ ] 常规 SFC 按实际存在的 11 步检查相对顺序。说明必要偏离，校验简单组件豁免条件。
- [ ] 在目标项目使用已有检查命令，标明未执行项。技能源仓库的 `npm test` 仅用于维护技能。
- [ ] 按项目配置运行类型检查、lint 和相关测试。涉及异步状态时覆盖竞态与清理。
- [ ] 对比请求次数、初始化时序、组件卸载或停用后的行为。将有意修复的缺陷与等价重构分开说明。
- [ ] 仅沿用适用的项目封装，局部修复不附带整文件重排。
