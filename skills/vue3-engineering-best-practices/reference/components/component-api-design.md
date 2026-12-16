# 组件公共 API 与组件库

先找调用点、类型声明、文档和交互测试。写出调用方可观察的行为，再决定是否更换宏。组件库同样遵循[11 步顺序](sfc-code-organization.md)，不能为了排序改动公开接口。

## 布尔转换与插槽回退

类型声明会生成运行时选项。升级 SFC 编译器后，导入或再导出的联合类型可能从无法推断变成包含 Boolean 的构造器数组。缺省的可选 Boolean 通常得到 `false`。空字符串或属性名形式也受构造器顺序影响，`[Boolean, String]` 优先做布尔转换，`[String, Boolean]` 优先保留字符串。参见 [Boolean casting](https://vuejs.org/guide/components/props.html#boolean-casting)。

假设约定为缺省或 undefined 时回退到默认插槽，false/null 关闭，空字符串和 0 是有效输入。保留缺省值语义可以使用显式默认值。下面以模板判别各状态，避免用真值测试吞掉 0。

```vue
<script setup lang="ts">
const props = withDefaults(defineProps<{
  content?: string | number | false | null | undefined
  label: string
}>(), { content: undefined })
</script>

<template>
  <slot v-if="props.content === undefined">{{ props.label }}</slot>
  <span v-else-if="props.content !== false && props.content !== null">{{ props.content }}</span>
</template>
```

开启 `exactOptionalPropertyTypes` 时，`?` 允许省略字段。这个接口还允许显式传入 undefined，因此将它列入联合类型，确保 `withDefaults` 和消费方的 `:content="undefined"` 都能通过类型检查。

若接口只允许 false，类型声明仍可能推导出 Boolean。需要运行时约束时使用运行时声明和 validator。`default: undefined` 无法区分未传和显式传 undefined。确实要区分时优先设计显式模式，兼容旧 API 时集中封装原始传参判定，并测试驼峰、中划线、无参数、动态切换。不要依赖实例内部字段具有响应性。

- 给内容型 prop 分别测试缺省、undefined、null、false、0、空字符串、函数与同名插槽的优先级。按接口支持的类型选择。确认空插槽、注释占位和 fallback 的行为。
- 在渲染过程中调用插槽和渲染函数，保留依赖收集。不要在 setup 时执行一次并缓存 VNode。`defineSlots` 提供静态提示，无法验证运行时插槽内容。

## 受控与非受控

普通双向绑定适合 [defineModel](script-setup-best-practices.md#definemodel-实现双向绑定)。已有组件库先列出行为矩阵。以下是一种常见契约，具体取决于组件文档。

| 输入 | 显示值来自 | 用户修改后 |
|---|---|---|
| 缺省 modelValue，仅有 defaultValue | 内部状态，初始化一次 | 内部修改，发 change |
| 仅有更新监听器，没有 modelValue | 仍为非受控 | 若契约规定只发 change，不能多发 update |
| 显式传 modelValue，包括 undefined | 父级 | 发 update，父级不回写时不擅自更新显示值 |
| 多轴组件 | 分别判断选择、展开、可见性 | 各轴独立约束事件和默认值 |

还要问模式能否在同一次挂载中切换，defaultValue 后续变化是否重置状态，清空、输入法合成和修饰符会触发几次事件。对象型 model 直接改嵌套字段可能绕过 setter 和更新事件，按契约创建新值。

Vue 3.5.47 中 `defineModel` 底层的 [useModel](https://github.com/vuejs/core/blob/v3.5.47/packages/runtime-core/src/helpers/useModel.ts) 在缺少配对的 prop 或更新监听器时可在本地更新，仍会发出更新事件。因此仅有监听器的行为可能不同于上表。保留已有控制函数，直到有测试证明可等价替换。手写 setup 使用 [useModel](https://vuejs.org/api/composition-api-helpers.html#usemodel) 时自行声明 props 和 emits。

## 属性透传与事件

- 包装原生控件时使用 `defineOptions({ inheritAttrs: false })`，把 `v-bind="$attrs"` 放到真实交互元素。多根节点需要明确接收位置。若样式给外壳，转发时过滤 class/style，避免重复绑定。
- [useAttrs](https://vuejs.org/guide/components/attrs.html#accessing-fallthrough-attributes-in-javascript) 反映最新值，不能依赖 watch 监听 attrs 变化。需要响应式依赖时声明 prop。每次渲染读取最新值，更新后副作用可用 `onUpdated`，避免在里面回写渲染依赖。
- [已声明的事件](https://vuejs.org/guide/components/events.html#declaring-emitted-events) 会从透传监听器中移除。声明 click 后由组件负责转发。测试禁用、loading、键盘和鼠标激活，确认每次操作只发一次。
- 公共实例通过 `defineExpose` 暴露必要的 focus、reset 等能力。区分挂载前、`v-if` 消失、异步组件和泛型实例。`useId` 适合 DOM 关联，列表 key 使用业务身份。

## 浮层与宿主

Vue 3.5 的 [Teleport defer](https://vuejs.org/guide/built-ins/teleport.html#deferred-teleport) 允许目标在同一挂载或更新周期内稍后出现。跨异步周期的宿主需要显式等待，例如 `<Teleport v-if="root" :to="root">`。DOM 位置改变后，组件注入和事件关系仍沿逻辑树。

按实例或 Provider 持有浮层和关闭逻辑。确认关闭、过渡结束、停用及卸载分别释放哪些资源。嵌套浮层只让最上层响应 Escape，按打开层数管理滚动锁，关闭时恢复焦点。验证多实例隔离、动态目标与宿主先销毁。

## 发布前验证

使用库自己的 tsconfig 和构建入口，检查导出的 props、emits、slots、公开实例及泛型在消费端的推断。至少用一个实际消费方挂载关键组件。重点对照生产与开发构建的 props 选项、插槽回退及监听器次数。类型检查通过不能证明渲染结果一致。
