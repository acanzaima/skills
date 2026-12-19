# 文件职责、命名与内部顺序

沿用[现行约定](project-structure.md#规则优先级)。下表路径相对于所属模块根或[最小使用范围](project-structure.md#从使用方确定位置)。例如同一项 `useFilter`，页面私有时从页面目录找 `composables/`，多页共用才从模块根找。

## 一个职责对应一个默认位置

| 职责 | 默认路径 | 决定位置的条件 |
|---|---|---|
| 页面入口 | `pages/<page>/<Name>Page.vue` | 模块根。适配宿主输入，组合功能 |
| 独立 UI | `components/<Name>.vue` | 有私有实现文件时按[组件目录](../components/component-design.md#组件文件)成组。仅增加测试时保持单文件入口 |
| 组合式函数 | `composables/use<Name>.ts` | 依赖 Vue 的状态、派生、注入或生命周期 |
| Pinia Store | `stores/use<Name>Store.ts` | 所属模块根。先确认确需共享实例与写入契约，见[状态归属](../state/state-ownership.md) |
| 请求适配 | `api/<resource>.ts` | 资源所属模块根。请求、传输类型（DTO）、校验和响应转换放在一起 |
| 独立流程或适配器 | `services/<operation>.ts` | 有独立调用契约的多步流程或基础设施适配，如存储、宿主桥接、客户端工厂。无需 Vue 实例 |
| 纯函数 | `utils/<action>.ts` | 结果只由显式输入决定，不读写隐式状态 |
| 共用类型、常量 | `types.ts`、`constants.ts` | 私有内容留在使用文件。传输类型随接口，运行时注入键随最近的提供方和使用方放 `injectionKeys.ts` |
| 配套测试 | `<name>.spec.ts` | 与被测文件同层，去掉原扩展名，如 `ItemPicker.spec.ts`。测试发现规则优先 |
| 模块公开入口、路由 | `index.ts`、`routes.ts` | 具名模块根按需设置。单模块与过渡期旧根的例外见[公开契约](module-boundaries.md#公开入口) |

## 遇到职责交叉时

- 新增请求先按资源名和接口路径查找已有实现。即使只有列表页读取，或接口专供该页，`fetchItems` 也放在 `<模块根>/api/items.ts`。详情页新增 `updateItem` 时写入同一文件。一次请求加 DTO 映射可直接调用 API。
- 多步上传若只封装传输协议，仍归 API。需要协调多个独立操作、决定补偿或重试，并能脱离视图调用时，才提取 `services/uploadFile.ts`。进度展示、当前任务和资源释放归实际[状态所有者](../engineering/async-and-error-handling.md)。不建只转发参数的层。
- 已有查询缓存时，常规 SFC 把查询键、请求配置和结果派生放在第 11 步的[所属功能](../composables/use-function-pattern.md)中。已有完整查询函数可直接在第 8 步调用。跨文件复用或需要独立测试时才按最小范围提取 `composables/useItemsQuery.ts` 或 `composables/useUpdateItemMutation.ts`。已有 `queries/` 或框架约定时沿用。
- 查询键随使用方保存，多处共享同一失效契约时放最近共同范围的 `queryKeys.ts`。远端结果由现有缓存持有，HTTP 请求仍归模块 API。不为组织代码新增缓存库。
- 纯函数先留在调用文件。提取时按一个独立操作一个文件，如 `utils/normalizeLabel.ts`。仅为它服务的辅助函数保持私有。一组必须共同变化的成对操作可按共同对象聚合，如 `utils/dateRange.ts` 中的解析和序列化。无共同契约的同类函数分别命名。

## 其他配套文件

- 应用装配按需放 `src/app/router.ts`、`src/app/plugins/`、`src/app/layouts/<Name>Layout.vue`。模块专用布局按模块组件处理。
- 应用全局样式及设计变量放 `src/styles/`，由启动入口引入。组件样式优先留在 SFC，独立配套样式跟随组件。
- `assets/`、`directives/v<Name>.ts`、`locales/<locale>.json` 跟随最近使用范围。全局指令注册和语言包的装配由 `src/app/` 负责，保留框架已有资源处理与加载方式。

## 命名

名字应让读者从调用处看出对象、职责或动作。`useSelection` 和 `useUserSelection` 在各自上下文中都可以很清楚。优先保持项目词汇和同类命名形式一致，避免仅为匹配示例改名。`useData`、`handleClick` 等名字无法区分业务职责时，改用 `useProjectList`、`selectRow` 等具体名称。

1. 沿用任务指定名称、公开接口和同范围词汇。无先例时从职责选一个词根。页面 `ItemListPage` 去掉 `Page` 后转 kebab-case 得 `pages/item-list/`。组件 `ItemPicker` 保留多词 PascalCase，成组时用 `components/item-picker/ItemPicker.vue`。已有 `index.vue` 约定时沿用。
2. 普通 TS 文件用 camelCase，默认具名导出。单一操作与文件同名。组合式函数用 `useXxx`，Store 用 `useXxxStore`，普通函数用动词，工厂用 `createXxx`，类型用 PascalCase。
3. 资源文件沿用资源名称和单复数，省略路径参数和动作。例如 `GET /order-items` 与 `PATCH /order-items/:id` 对应 `api/orderItems.ts`，分别导出 `fetchOrderItems` 和 `updateOrderItem`。传输类型留在此处。文件名不随首个调用页或 HTTP 方法改变。
4. 内部实现省略目录已表达的限定词，如 `items/composables/useFilter.ts`。多个同类职责用对象区分，如 `useTagFilter` 和 `useDateFilter`。公共名称保留足以区分来源的词根，如 `order-items/routes.ts` 导出 `orderItemsRoutes`。
5. 不并建 `hooks/` 和 `composables/` 等同义目录。避免同层同名文件和目录，以及 `common.ts`、`helpers.ts`、`data.ts`。`types.ts` 或 `constants.ts` 中独立变化的契约先归还各自所有者，再按需拆分。

## 文件内部顺序

1. import 沿用项目路径与排序规则。缺省按外部依赖、项目公开入口、局部依赖排列，同一范围内用相对路径直达实现。保留有副作用的导入和样式覆盖顺序。
2. 普通 TS 模块按类型、常量、主要导出、私有实现排列。局部类型可紧邻使用方。避免导入即创建 Store、发请求或注册监听。
3. `useXxx` 内部按输入和依赖 → 源状态 → 派生状态 → 操作 → 监听和清理 → 返回接口排列，缺项跳过。资源创建后需要立即绑定清理、立即执行或注册次序影响行为时，保留必要时序。单次请求的清理跟随创建它的回调。
4. 新建 SFC 默认按 `<script setup>`、`<template>`、`<style>` 排列，缺失块跳过。脚本按[11 步](../components/sfc-code-organization.md)，Store 见[内部顺序](../state/pinia-best-practices.md#文件与声明顺序)。
