# Pinia 状态与组件外访问

先根据[状态归属](state-ownership.md)判断是否需要 Store。按共同变化的状态和写入规则划分 Store，默认使用所属模块的 `stores/useXxxStore.ts`。跨模块暴露[公开契约](../architecture/module-boundaries.md#公开入口)。已有 Store 路径沿用原约定。

## 文件与声明顺序

先确认项目已使用 Pinia，沿用同模块既有风格。没有先例时默认一份 Store 一个文件，使用 Setup Store，具名导出与文件同名，id 在应用内唯一。保留已有 id、持久化键和插件契约。两种写法均受 [Pinia 支持](https://pinia.vuejs.org/core-concepts/#setup-stores)。

- **Setup Store** 按依赖 → state → computed getters → actions → 监听与清理 → return 组织。返回全部属于 Store 的状态，不能隐藏或将其改成只读来限制写入。不要把注入的路由实例等外部依赖作为 Store 自有状态返回。
- **Option Store** 沿用 `state → getters → actions`，项目扩展选项按插件要求放置。不要为统一风格迁移已有 Store。
- Store 内部返回完整状态与模块向外公开最小契约分别处理。跨模块只公开消费方需要的查询、操作或只读视图。

## 调用上下文

一般调用中，显式传入的实例优先。未传参时会尝试注入上下文与 active Pinia。即便没有抛错，也要确认使用的是本次请求或应用的实例。参考 [Pinia 组件外使用](https://pinia.vuejs.org/core-concepts/outside-component-usage.html)。

因此，是否报错取决于**调用时机和实例归属**，而不是代码写在 `.vue` 还是 `.ts` 文件里：

| 调用位置 | 是否有上下文 | 结果 |
|----------|--------------|------|
| 组件 `setup()` 内 | 有 | `useStore()` 正常 |
| 从 `setup()` **同步**调用的 composable | 仍有注入上下文 | `useStore()` 正常 |
| 单应用 SPA，`app.use(pinia)` 之后 | 没有注入上下文，但有 `activePinia` | 通常也能工作，但依赖隐式全局状态 |
| SSR / 多应用 / 并行测试 | 实例可能不同或互相覆盖 | 必须显式传入对应 pinia |
| `app.use(pinia)` 之前、未设置 `activePinia` 的测试或工具脚本 | 都没有 | 抛错 |

> “能工作”不等于“应该依赖”。显式传入 pinia 仍然更适合 SSR、多实例和测试隔离。

## 插件和首次创建时序

显式传入实例解决了 Store 归属。还要检查首次调用发生在何时。例如持久化、审计或自定义属性依赖插件时，先完成所有注册和安装，再创建对应 Store。

```ts
const pinia = createPinia()
pinia.use(persistPlugin)
app.use(pinia)
const settings = useSettingsStore(pinia)
```

[Pinia 插件](https://pinia.vuejs.org/core-concepts/plugins.html)不会追溯应用到已创建的 Store。检查模块顶层调用、国际化、路由守卫、SSR 初始化和测试 beforeEach。对照两个 Store 分别在安装前后首次创建，断言插件执行次数和实例身份。没有插件依赖的提前读取无需机械重排。纯类型扩展不代表运行时已经安装插件。

## 组件外 inject 与应用上下文

插件/工具需要读取 `app.provide()` 的依赖时，Vue 3.3+ 可在 `app.runWithContext(() => inject(KEY))` 的**同步回调**中取得依赖，再显式传给后续异步工作。它不创建组件实例，不触发组件生命周期，也不会跨 await 保留注入上下文。Pinia 的实例归属仍优先用 `useStore(pinia)` 表达；不要为了普通 store 访问增加一层上下文包装。

应用级监听器或连接需要应用级销毁入口；Vue 3.5+ 可注册 `app.onUnmount(dispose)`。这不代替 SSR 请求级资源管理，也不保证服务端渲染结束会调用应用卸载。

参考：[Vue Application API](https://vuejs.org/api/application.html#app-runwithcontext)。

## Store 接口

- 直接访问 state 或 getter 无需额外包装。需要解构响应式字段时用 `storeToRefs(store)`。[绑定的 action](https://pinia.vuejs.org/core-concepts/#destructuring-from-a-store) 可以直接解构。
- 共同维护的写入规则优先进入 action。组合多个 Store 或提供额外派生能力时才引入桥接，避免只有一层转发。
- 组件外默认直接调用 `useXxxStore(pinia)`。项目已有 `useXxxStoreWithOut()` 封装时，先核对是否绑定全局实例。仅在已有的单应用、无需请求隔离的代码中沿用，不在新项目中引入。
- 测试不同实例时确认没有模块顶层缓存旧 Store。检查插件注册和首次访问的先后顺序。
