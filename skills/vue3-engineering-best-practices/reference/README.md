# 资料与示例目录索引

按目录列出本技能全部参考文档与示例，便于按领域浏览和确认文件职责边界。按具体任务症状检索见 [SKILL.md 快速决策表](../SKILL.md#快速决策表)。

## reference/ 规范参考

### architecture/ — 目录结构、模块边界与依赖

| 文件 | 负责什么 |
|---|---|
| [project-structure.md](architecture/project-structure.md) | 规则优先级、同职责先例查找、单/多模块根目录、按使用范围落位及 Nuxt/Widget/组件库/多包适配 |
| [module-boundaries.md](architecture/module-boundaries.md) | 何时建模块、划分步骤、公开入口（`index.ts` / `public.ts`）与模块懒加载路由 |
| [dependency-direction.md](architecture/dependency-direction.md) | 跨层与模块内依赖方向、请求客户端装配、消除反向依赖与移动文件验证顺序 |
| [file-conventions.md](architecture/file-conventions.md) | 文件职责默认路径、API/Service/Query/Util 交叉判断、命名规则与文件内部顺序 |
| [page-organization.md](architecture/page-organization.md) | 页面目录固定位置、页面入口编排职责与简单页面内联边界 |

### components/ — 组件拆分、公开契约与 SFC 组织

| 文件 | 负责什么 |
|---|---|
| [component-design.md](components/component-design.md) | 组件拆分判据、组件私有目录成组/提升规则与公开接口边界 |
| [component-api-design.md](components/component-api-design.md) | 组件库与公开 API 契约：布尔转换/插槽回退、受控与非受控、属性透传、浮层与发布前验证 |
| [script-setup-best-practices.md](components/script-setup-best-practices.md) | `<script setup>` 语法与 TS：props/emits、`defineModel`、插槽与泛型、props 响应式解构、`useTemplateRef`/`useId`、provide/inject、顶层 await |
| [sfc-code-organization.md](components/sfc-code-organization.md) | 常规 SFC 11 步顺序、任务适用范围、简单组件豁免、lint 与初始化例外、评审示例 |

### composables/ — 局部功能与组合式函数

| 文件 | 负责什么 |
|---|---|
| [use-function-pattern.md](composables/use-function-pattern.md) | 单 SFC 内部第 8/11 步局部 `useXxx` 函数的声明顺序、闭包依赖与提取前提 |
| [feature-extraction.md](composables/feature-extraction.md) | 何时提取为独立文件、提取步骤与 `MaybeRefOrGetter` 响应式输入失效模式 |
| [cross-feature-dependencies.md](composables/cross-feature-dependencies.md) | 同级功能间传值、getter、回调、编排、provide 与事件总线的选择及初始化次序 |
| [composable-design-patterns.md](composables/composable-design-patterns.md) | Composable 与纯函数/工厂/API 分工、4 种常见模式、参数/返回值/错误原则及 Vitest 测试写法 |

### state/ — 状态归属与 Pinia

| 文件 | 负责什么 |
|---|---|
| [state-ownership.md](state/state-ownership.md) | 状态持有者决策表（派生/局部/父级/provide/路由/远端缓存/Store/持久化）与单一权威源 |
| [pinia-best-practices.md](state/pinia-best-practices.md) | Store 目录与内部顺序、Setup/Option 风格、组件外实例归属、插件安装时序与 `app.runWithContext` |

### reactivity/ — 响应性、副作用与性能

| 文件 | 负责什么 |
|---|---|
| [reactivity-performance.md](reactivity/reactivity-performance.md) | `ref`/`reactive`/`shallowRef`/`markRaw`/`computed(previous)` 选型、`effectScope`、异步组件懒加载与列表渲染成本 |
| [watchers-and-lifecycle.md](reactivity/watchers-and-lifecycle.md) | `watch`/`watchEffect` 调度、资源清理归属、并发策略与 SSR/懒水合 |

### engineering/ — TypeScript、异步、测试与版本兼容

| 文件 | 负责什么 |
|---|---|
| [typescript-practices.md](engineering/typescript-practices.md) | 类型放置位置、外部数据运行时校验、`exactOptionalPropertyTypes` 与严格检查边界 |
| [async-and-error-handling.md](engineering/async-and-error-handling.md) | 请求适配/独立操作/状态所有者/UI 的异步职责分工、并发语义与失败清理 |
| [testing-strategy.md](engineering/testing-strategy.md) | 按变更风险选择最小有效验证、关键断言与结构调整前后行为对照 |
| [version-compatibility.md](engineering/version-compatibility.md) | Vue 3.3–3.5 API 下限、预编译库兼容性与 3.5.36–3.5.47 需回归的补丁差异 |

### 技能维护

| 文件 | 负责什么 |
|---|---|
| [maintenance-strategy.md](maintenance-strategy.md) | 技能维护与发布策略：更新节奏、版本快照、lint 边界、发布前清单、Golden 评测流程与安全边界 |

## examples/ 可执行示例与评测用例

| 目录 / 文件 | 说明 |
|---|---|
| [examples/architecture/layouts.md](../examples/architecture/layouts.md) | 单模块、多模块懒加载路由、按实例注入请求客户端与组件库的完整目录和代码 |
| [examples/architecture/placement.md](../examples/architecture/placement.md) | 同一 `useSelection` 逻辑随使用范围扩大时的文件归属对照 |
| [examples/components/sfc-order.md](../examples/components/sfc-order.md) | 覆盖完整 11 步的 `CatalogPicker` 单文件组件示范 |
| [examples/components/sfc-refactor.md](../examples/components/sfc-refactor.md) | 从散乱 SFC 重构为局部 `useXxx` 编排与竞态保护的前后对照 |
| [examples/composables/collection.md](../examples/composables/collection.md) | 调用方持有可写状态、composable 仅封装集合写入规则的示例 |
| [examples/composables/manual-trigger.md](../examples/composables/manual-trigger.md) | 手动提交搜索与分页沿用已提交关键字的状态归属示例 |
| [examples/composables/task-lifetime.md](../examples/composables/task-lifetime.md) | 异步联想请求的超时、引擎切换同步失效与作用域清理示例 |
| [examples/golden/README.md](../examples/golden/README.md) | 29 组正/反回归评测用例索引与独立会话评分方式（仅供技能评测，非代码模板） |
