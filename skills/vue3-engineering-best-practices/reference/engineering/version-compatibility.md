# Vue 版本与补丁差异

稳定测试基线为 Vue 和 @vue/compiler-sfc **3.5.47**。API 下限、目标项目安装版本和库承诺的最低运行时是三个不同的问题。不默认套用 Vue 3.6 RC / Vapor 等预发布特性，仅在目标项目已采用时查对应 release。

## 先判断谁执行这段代码

1. 看目标包的 lockfile、实际解析结果和构建配置。SFC 宏由编译器处理，类型推断还受 TypeScript、vue-tsc 和 IDE 工具影响。确认生产与开发是否使用相同编译器和编译选项。
2. 对预编译库，检查 Vue peer 范围、外部依赖、类型声明和导出路径。在最低支持运行时和当前稳定版挂载消费方样例。不要假定应用的路径别名、自动导入和全局插件在独立包中可用。参见[编译器与旧运行时](https://vuejs.org/about/releases#compiled-code-compatibility-with-older-runtime)。
3. 先对照目标版本复现行为，再建议升级或兼容写法。区分开发依赖、纯类型导入、实际运行的插件。peer 范围不匹配应单独报告，结合使用路径判断影响。

## 稳定 API 下限

- [Vue 3.3](https://blog.vuejs.org/posts/vue-3-3) 支持泛型 SFC、`defineOptions`、`defineSlots`、命名元组 emits、`toRef(getter)` 与 `toValue`。3.3 的 `defineModel` 仍为实验能力。
- [Vue 3.4](https://blog.vuejs.org/posts/vue-3-4) 稳定 `defineModel`，支持 `useModel`、`computed(previous)`、`watch` 的 `once` 与同名 `v-bind` 简写。需要支持 3.3 时保留 props + emit 和显式绑定。
- [Vue 3.5](https://blog.vuejs.org/posts/vue-3-5) 默认开启响应式 props 解构，新增 `useTemplateRef`、`useId`、`onWatcherCleanup`、数值 deep、watch handle 暂停/恢复、`app.onUnmount`、`Teleport defer` 和[懒水合](../reactivity/watchers-and-lifecycle.md#ssr-与水合)。3.4 及以下默认保留 props 对象，用 `watch(() => props.x, ...)` 和回调参数 `onCleanup`。

| 细节 | 门槛和回退 |
|---|---|
| SFC 文件名推断组件名 | `<script setup>` 自 3.2.34 支持，覆盖名称才显式声明。 |
| 静态模板引用类型 | Vue 3.5+ 与 @vue/language-tools 2.1+，旧项目或推断失败时用显式类型。见[模板引用](../components/script-setup-best-practices.md#模板引用)。 |
| 注入与应用级清理 | `app.runWithContext` 自 3.3 起仅在同步回调中提供注入上下文。3.5+ 可用 `app.onUnmount`，低版本提供显式销毁。见[组件外上下文](../state/pinia-best-practices.md#组件外-inject-与应用上下文)。 |
| 作用域与 ID | `onScopeDispose(fn, true)` 自 3.5 起支持抑制无作用域警告，仍需实际归属。多应用使用 `useId` 时可用 `app.config.idPrefix` 区分前缀。 |
| Pinia 4 生态约束 | Pinia 4.1+（ESM 导出）peer 要求 Vue `^3.5.11`、`@vue/devtools-api ^8.2.1`（TypeScript 可选 peer `>=5.6.0`）。Vue 3.3/3.4 项目沿用兼容的 Pinia 版本，不直接升级 Pinia 4；并核对 lockfile、编译器与 SSR renderer 兼容性。 |

## 需要回归的补丁差异

按[官方变更记录](https://github.com/vuejs/core/blob/v3.5.47/CHANGELOG.md)选择会影响当前代码的条目。下表是修复发布版本，具体复现以目标项目为准。

| 修复版本 | 风险和复核方式 |
|---|---|
| 3.5.36 | `once` 包装回调的返回值、空源数组的 immediate 触发。验证异步错误路径和初始化次数。 |
| 3.5.39 / 3.5.41 | `defineModel` 默认值的类型检查、工厂默认值推断。对公共组件运行消费方类型测试。 |
| 3.5.40 / 3.5.45 | 停止作用域时移除 effect、清理期间的作用域归属。验证嵌套清理只执行一次，避免在清理中创建新任务。 |
| 3.5.43 | 嵌套块中顶层 await 的上下文恢复。普通异步函数依然要同步注册生命周期。 |
| 3.5.44 | `defineModel` 的 prop 选项引用解构 props 会被拒绝。默认值不能直接捕获 setup 绑定。另测 once 回调抛错后的停止行为。 |
| 3.5.46 / 3.5.47 | 泛型作用域、类型再导出解析、解构 props 的同名表达式作用域。对比 dev/prod 的运行时 prop，尤其是[可选布尔联合与插槽回退](../components/component-api-design.md#布尔转换与插槽回退)。 |
| 3.5.47 | 多源 watcher 的数值深度按每个源计算，同步重入的 once 回调只执行一次。另修复长寿命 scope 的 watcher 保留已卸载组件的问题。 |

### 多源监听与同步重入

```ts
import { ref, watch } from 'vue'

const a = ref({ name: 'a', details: { rank: 0 } })
const b = ref({ name: 'b' })
let updates = 0
const stop = watch([a, b], () => { updates++ }, { deep: 1, flush: 'sync' })
a.value.name = 'A'
a.value.details.rank++
stop()

const count = ref(0)
const seen: number[] = []
watch(count, value => {
  seen.push(value)
  if (value === 1) count.value++
}, { once: true, flush: 'sync' })
count.value++
```

在 3.5.34 上分别观察到 `0` 和 `[1, 2]`，在 3.5.47 上为 `1` 和 `[1]`。这里故意同步回写以复现历史问题。业务代码优先显式监听 `[() => a.value.name, () => b.value.name]`，把归一化放到写入入口。不要给所有旧项目统一加深一层，也不要把单源数组和多源监听混为一谈。
