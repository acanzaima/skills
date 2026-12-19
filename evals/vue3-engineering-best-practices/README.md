# Golden 回归用例

这些用例用来判断不同任务能否得到一致、可预测的工程组织。只把输入与任务提示提供给被评测方。清单用于评分，不是生成代码的模板。

两种安装名称共用这套用例。用旧名称评测时只替换提示词中的技能标识，保留输入和评分标准。副本同步和安装验证见[维护策略](../../docs/maintaining.md#旧名称兼容副本)。

## 通用组织规范

| 用例 | 覆盖重点 |
|---|---|
| [placement-scope](placement-scope.expected.md) | 改变实例数量与扩大使用范围的区别 |
| [module-contract](module-contract.expected.md) | 跨模块契约和反向依赖 |
| [public-feature](public-feature.expected.md) | 公开页面逻辑时移动必要类型和测试，保留私有依赖 |
| [incremental-layout](incremental-layout.expected.md) | 存量目录和局部变更 |
| [small-structure](small-structure.expected.md) | 小范围任务不提前分层 |
| [component-boundary](component-boundary.expected.md) | 组件私有实现与共享状态 |
| [naming-and-order](naming-and-order.expected.md) | 同一职责的命名和文件内部顺序 |
| [private-child](private-child.expected.md) | 单独复用私有逻辑与复用整个组件的区别 |
| [mixed-conventions](mixed-conventions.expected.md) | 同一模块多套目录都在用时，按目标调用方选择 |
| [module-transition](module-transition.expected.md) | 首个独立模块与懒加载 |
| [request-layers](request-layers.expected.md) | 单页 API、查询缓存与独立操作 |
| [nuxt-scope](nuxt-scope.expected.md) | 文件路由与 Nuxt 共享目录 |
| [store-style](store-style.expected.md) | Pinia 风格、实例及公开范围 |
| [route-draft](route-draft.expected.md) | 页面复用、守卫、草稿归属与迟到的提交 |

用同一输入在独立会话中重复评测，再仅改变一个条件，例如增加第二个同模块使用方。检查是否只有对应范围改变，不要求逐字相同的实现。

记录每次输出的文件路径、主要导出、状态所有者、跨边界导入和 SFC 步骤。对同一输入逐项比较，先检查规则是否正确，再记录各项出现的不同答案及次数。所有输出一致也可能违反契约。未执行的维度单列 not-run。仓库的自动检查不替代独立会话评测。

## SFC 组织与任务范围

常规 SFC 默认执行 11 步。简单组件豁免针对整个组件。局部修复和只读评审限制了本次任务范围。评测新建、完整重构或新增功能时，沿以下路径检查本次涉及的代码。

1. 折叠第 11 步。只读第 1–10 步能否说清接口、依赖、功能及联动？第 8 步每次功能调用上方是否有一行用途说明，能否看出供模板、其他功能和对外接口使用的成员？
2. 从模板选一个派生值和一个动作，沿第 8 步跳到实现。单个派生值也应归入所属功能。局部功能按调用顺序放在第 11 步，各有一行职责说明。已有外部功能直接跳到对应文件。
3. 检查业务名称是否可理解，依赖和副作用时序是否正确。无明确契约时，语义清楚的不同命名、独立功能的不同排列均可接受。不要按 `useXxx` 数量评分。

| 用例 | 覆盖重点 |
|------|----------|
| [sfc-default-order](sfc-default-order.expected.md) | 无成文规范的常规 SFC，入口和实现顺序 |
| [sfc-feature-ownership](sfc-feature-ownership.expected.md) | 给常规组件增加单个派生值和简单动作，验证从入口跳到已有功能 |
| [messy-user-list](messy-user-list.expected.md) | 混乱 SFC 重构、useXxx 功能分组、声明顺序、请求次数 |
| [simple-clean-component](simple-clean-component.expected.md) | **负向用例**：小组件不应被过度重构 |
| [sfc-dependency-order](sfc-dependency-order.expected.md) | 短组件也有时序约束，局部状态必须先初始化 |
| [sfc-review-only](sfc-review-only.expected.md) | 仅评审多职责组件，区分缺陷与组织问题 |
| [sfc-local-fix](sfc-local-fix.expected.md) | 多职责组件局部修复，限制重排范围 |

## 组件接口、响应性与资源管理

| 用例 | 覆盖重点 |
|------|----------|
| [store-access-composable](store-access-composable.expected.md) | 组件外 Pinia store 访问、显式 pinia、Store Without 边界 |
| [reactivity-cleanup](reactivity-cleanup.expected.md) | 响应式 API 选择、副作用清理、异步请求取消 |
| [search-race](search-race.expected.md) | 搜索清空输入、连续请求竞态、loading 归属、销毁清理 |
| [props-getter](props-getter.expected.md) | Vue 3.5 解构 props 跨函数传参与旧版本变体 |
| [model-default](model-default.expected.md) | model 父子初值、数组默认值实例隔离 |
| [boolean-slot-fallback](boolean-slot-fallback.expected.md) | 可选布尔联合、默认插槽与有效空值 |
| [controlled-model](controlled-model.expected.md) | 仅监听器、显式 undefined 与受控回写 |
| [watch-version-edges](watch-version-edges.expected.md) | 多源 deep、once 同步重入与补丁兼容 |
| [pinia-plugin-order](pinia-plugin-order.expected.md) | 首次创建与插件安装顺序 |
| [shallow-child](shallow-child.expected.md) | triggerRef 与子组件同引用跳过更新 |
| [scope-disposal](scope-disposal.expected.md) | 动态作用域的失效与清理 |

## 使用方式

1. 选择一个 `*.input.*` 文件。只提供输入和任务提示，保留清单用于独立评分。部分用例本身没有缺陷。
2. 使用对应 expected 文件中的 Task Prompt 让 agent 处理输入。
3. 对照 Expected Behavior Checklist，逐项记录证据和 pass、fail 或 not-run。自动检查仅验证配对、索引和选定的示例代码。
4. 如果输出偏离预期，先判断是 reference 缺规则、示例给了错误示范，还是 expected 本身过时，再更新。
