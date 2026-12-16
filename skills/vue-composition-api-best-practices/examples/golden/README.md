# Golden 回归用例

这些用例用于验证 skill 是否能稳定引导 agent 输出符合预期的 Vue 3 Composition API 代码。它们不是完整标准答案，而是输入代码与行为清单。

## SFC 组织与任务范围

常规 SFC 默认执行 11 步，简单组件可以简化。局部修复和只读评审限制了本次任务范围。检查声明相对顺序和功能职责，不按 useXxx 数量评分。

| 用例 | 覆盖重点 |
|------|----------|
| [sfc-default-order](sfc-default-order.expected.md) | 无成文规范的常规 SFC，入口和实现顺序 |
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
