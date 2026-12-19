# 页面组织

页面是一个入口和它所协调的功能集合。页面负责组合，子组件负责独立交互，非视图逻辑按其状态和生命周期选择归属。

## 固定位置

按[项目根目录规则](project-structure.md#确定根目录)找到模块根。新页面使用 `pages/<page>/<Name>Page.vue`。页面私有实现以该目录为根，沿用[相同的职责和命名](file-conventions.md)。没有配套文件时仅创建页面入口。

| 内容 | 位置 |
|---|---|
| 路由或宿主输入、依赖获取、功能间协调 | 页面入口 |
| 仅本页需要的具名 UI 区块 | 页面内 `components/` |
| 页面逻辑需独立测试、入口与子组件直接复用，或多个独立子树直接复用 | 页面内 `composables/` |
| 资源 API 与 DTO、Pinia Store，即使只服务本页 | 所属模块根的 `api/`、`stores/` |
| 仅某个子组件使用的交互逻辑，包括需要单测的逻辑 | 子组件内或其[私有目录](../components/component-design.md#组件文件) |
| 多页直接复用且语义相同的能力 | 提升到所属模块的对应目录，组件组内私有实现仍跟随组件 |

文件路由项目按框架生成规则保留入口。可能被误注册为路由的私有文件放在项目已有的非路由目录，无先例时按[入口适配](project-structure.md#其他入口与工程形态)处理。

## 如何组织页面入口

1. 读取外部输入，确认参数规范化和初始状态的来源。
2. 按[11 步](../components/sfc-code-organization.md)组织。第 7 步读取环境和实例依赖，第 8 步逐项注释、调用并解构功能，显式连接需要联动的动作。提取文件后保留入口和注释。
3. 第 11 步逐项注释并实现页面自身的功能。单个派生值、事件处理器、私有监听、异步工作、错误和清理都放回所属功能。同一事件只保留一个负责人。
4. 子组件接收所需的值和动作，只上报自身交互。页面不越过公开接口修改子组件内部状态。
5. 核对挂载、输入替换、停用与销毁行为。移动文件不改变状态实例数量、初始化顺序、请求次数和清理归属。

仅当整个页面符合[简单组件豁免](../components/sfc-code-organization.md#先判断适用范围)时可直接平铺。不要为满足目录形式而增加占位组件、空 composable、第二个入口或只做代理的容器。

## 路由参数同步与导航守卫

- **可分享的筛选与分页**。页面在第 7 步取 `useRoute()`、`useRouter()`，第 8 步调用筛选功能并将结果传给列表功能。参数校验、规范化和导航由筛选功能实现。已提交值从 URL 派生，未提交输入留在本地。提交只导航，沿用项目的历史记录语义选择 `push` 或 `replace`，保留无关 query 和 hash。规范化后的值相同就跳过。让一个入口负责首次和后续加载，避免点击、守卫和 watcher 重复请求。
- **切换记录与离开**。[同一路由更换参数](https://router.vuejs.org/guide/essentials/dynamic-matching.html#reacting-to-params-changes)可能复用页面，不能只靠 `onMounted`。需要保护[未保存的编辑](../state/state-ownership.md#表单草稿脏状态与提交)时，在页面第 8 步注册[更新和离开守卫](https://router.vuejs.org/guide/advanced/navigation-guards.html#using-the-composition-api)。`onBeforeRouteUpdate` 先比较记录 ID，`onBeforeRouteLeave` 处理离开。守卫只决定是否放行，导航仍可能被取消。确认切换后再按新 ID 失效旧任务、重置草稿和加载，停用或卸载时按所有者清理。
- **应用装配**。全局鉴权与跨模块重定向放在 `src/app/router.ts`，经模块公开入口调用。全局守卫不读取页面私有草稿。使用 Pinia 时核对[实例和插件时序](../state/pinia-best-practices.md#调用上下文)，SSR 与多应用显式传入当前 `pinia`。
- **路由类型**。在现有声明或已纳入 tsconfig 的 `src/app/routeMeta.d.ts` 中[扩展 RouteMeta](https://router.vuejs.org/guide/advanced/meta.html#typescript)，保留顶层 `import 'vue-router'`。避免与 `router.ts` 同名的 `router.d.ts` 被通配收集忽略。验证业务调用方实际获得的字段类型。
