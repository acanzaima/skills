# script setup 最佳实践

组织整份 SFC 时遵循[11 步顺序](sfc-code-organization.md)。本页按 API 展示片段，省略无关部分。将片段用于常规 SFC 时，派生、动作和副作用放进第 11 步的所属功能，第 8 步调用并解构。先核对目标项目的[编译器、运行时和类型工具](../engineering/version-compatibility.md)。改动公共接口前先确认[组件契约](component-api-design.md)。

## 组件名与选项

Vue 3.2.34 起可以从文件名推断组件名。只有需要覆盖名称、保持重命名前的缓存匹配，或配置透传等选项时才用 `defineOptions`。普通 `<script>` 可用于命名导出等模块级内容。避免在 setup 里依赖 Options API 的实例状态。

## TypeScript 集成

### 带类型的 Props

类型声明适合复杂输入，运行时声明适合保留 validator、转换和默认值。两种写法均支持类型推断。`PropType<T>` 不能代替外部数据校验。

```vue
<script setup lang="ts">
interface Props {
  title: string
  count?: number
  labels?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  count: 0,
  labels: () => ['one'] // 可变对象/数组用工厂，每个实例独立
})
</script>
```

运行时声明也可以用 `PropType` 表达复杂对象和字面量联合。

```typescript
import type { PropType } from 'vue'

interface User { id: string; name: string }
type Size = 'small' | 'large'

const props = defineProps({
  user: { type: Object as PropType<User>, required: true },
  size: { type: String as PropType<Size>, default: 'small' }
})
```

同一次 `defineProps` / `defineEmits` 调用不能同时传类型参数和运行时声明。类型到运行时的转换基于 AST，不支持把需要完整类型分析的条件类型用于整个 props 对象。`withDefaults` 只设置默认值，不会让之后的普通解构获得响应式；数组/对象默认值使用工厂。3.5 直接解构默认值（如 `const { labels = ['one'] } = defineProps<Props>()`）不需要工厂。

### 编译器提升与透传

`defineProps`、`defineEmits` 的运行时选项会提升到模块作用域，不要引用 setup 内的响应式变量。`defineModel` 的 prop 选项也有这个限制。3.5.44 起编译器会拒绝 `const { seed } = defineProps<...>()` 后使用 `defineModel({ default: seed })`。优先由父级初始化。测试默认值时还要区分缺省、undefined 和 Boolean 转换。

3.4+ 支持 `<UserCard :title />`，等价于 `<UserCard :title="title" />`。按模板工具链和已有风格选择。`v-bind`、`$attrs`、监听器的透传边界见[组件公共 API](component-api-design.md#属性透传与事件)。

### 带类型的 Emits

Vue 3.3+ 用具名元组描述每个事件的载荷。已有运行时校验时保留它，事件名数组只能约束名称。

```ts
const emit = defineEmits<{
  update: [value: { id: string, name: string }]
  delete: [id: string]
}>()
```

## defineModel 实现双向绑定

新增普通双向绑定可用 Vue 3.4+ 的 `defineModel`。已有组件先检查[受控与非受控](component-api-design.md#受控与非受控)，保留控制模式和事件契约。手写 setup 可用 `useModel(props, 'count')`，仍须声明 prop 和更新事件。

```vue
<script setup lang="ts">
const model = defineModel<string>()
const count = defineModel<number>('count', { required: true })
</script>

<template>
  <input v-model="model" />
  <button type="button" @click="count++">{{ count }}</button>
</template>
```

命名 `v-model:count` 用在父组件调用处。原生 input 使用无参数的 `v-model`。可选 model 的值可能是 undefined，required 收窄类型，初值仍由调用方提供。

子组件 `defineModel({ default: 1 })` 配合父组件 `const value = ref<number>()`、`<Child v-model="value" />`，会出现父值 `undefined`、子值 `1`，默认值不会自动回写父组件。优先在父组件初始化 `ref(1)`；确需子组件默认值时，明确允许未绑定/未初始化的行为，不要用挂载时无条件 emit 掩盖契约问题。

3.4 之前或已有手写受控接口时，可保留显式回写。

```ts
import { computed } from 'vue'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const inputValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
```

### defineModel 修饰符（3.4+）

```vue
<script setup lang="ts">
const [model, modifiers] = defineModel<string>({
  set(value) {
    if (modifiers.capitalize) {
      return value.charAt(0).toUpperCase() + value.slice(1)
    }
    return value
  }
})
</script>

<template>
  <!-- 修饰符由父组件传入，子组件这里只绑普通 v-model -->
  <input v-model="model" />
</template>
```

父组件写 `<MyForm v-model.capitalize="text" />` 时，子组件通过 `modifiers.capitalize` 读取修饰符；不要在子组件里假设修饰符一定存在。

## 插槽与泛型

### defineSlots（3.3+）

```vue
<script setup lang="ts">
interface Item {
  id: string
}

const slots = defineSlots<{
  default?: (props: { message: string }) => any
  item?: (props: { item: Item }) => any
}>()
</script>
```

`defineSlots` 只接受类型参数，不生成运行时插槽校验；它同时返回 slots 对象，与 `useSlots()` 的返回值相同，不必重复调用 `useSlots()`。

### 泛型组件（3.3+）

```vue
<script setup lang="ts" generic="T extends string | number">
const props = defineProps<{
  items: T[]
  selected: T
}>()

const emit = defineEmits<{
  select: [item: T]
}>()
</script>
```

泛型组件适合列表、选择器、表格列等“元素类型由调用方决定”的场景；注意泛型组件的模板引用类型需要 `ComponentExposed` 等工具类型，不能直接用 `InstanceType`。

## 跨函数保留响应性

### 解构 Props 的版本边界

- `const props = defineProps<...>()` 后再 `const { count } = props` 只取当前值，任何版本都无法追踪后续替换。3.4 及以下默认使用 `props.count`、`toRef` 或 `toRefs`。
- Vue 3.5+ 可直接解构 `defineProps`。编译器在同一 setup 内转换访问，解构绑定仍然只读。它不是 ref，直接 `watch(count, ...)` 会编译报错。跨函数传递持续变化的值时，调用方传 getter，接收方在响应式上下文读取。
- 不写入 props 的嵌套数据。需要独立编辑时区分草稿和已提交值，明确重置时机。

```ts
const { count = 0 } = defineProps<{ count?: number }>()
useCounter(() => count)
watch(() => count, handleCount)
```

### toRef 的 getter 形式

Vue 3.3+ 可用 `const id = toRef(() => props.id)` 传给要求只读 ref 的函数。读取 .value 时执行 getter，适合直接访问属性。`toRef(props, 'id')` 也会跟随来源，但不能借此写入 prop。`ref(props.id)` 仅以当前值初始化本地状态。接受 getter 时可直接传 `() => props.id`。参见 [toRef](https://vuejs.org/api/reactivity-utilities.html#toref)。

### toValue() vs unref()

- 接受值/ref/getter：声明 `MaybeRefOrGetter<T>`，在 `watch(() => toValue(source), ...)` 或 effect 内读取，才能追踪 getter 的依赖。
- 接受 `MaybeRef<T>`，且函数本身是回调或数据：使用 `unref()`，避免意外执行函数。
- 不需要响应输入变化时可只读取一次，但应把“初始化快照”写入接口契约。

## Store 访问模式

在第 6 步调用 Store。从 setup 同步调用的 composable 共享组件的注入上下文。组件外按调用时机传入受当前应用或请求管理的 Pinia。依赖插件时先安装再首次创建 Store。详见[实例归属与插件时序](../state/pinia-best-practices.md)。

```ts
import { storeToRefs } from 'pinia'
import { useAppStore } from '@/stores/useAppStore'

const store = useAppStore()
const { theme } = storeToRefs(store)
const { toggleTheme } = store
```

## 模板引用

第 7 步取得引用。3.5+ 的 `useTemplateRef` 返回只读浅层 ref，3.5 配合语言工具 2.1+ 可推断静态引用。动态组件和推断失败时显式提供类型。旧版用与模板同名的 `ref<T | null>(null)`。挂载前、条件移除和异步加载期间均检查空值。

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

const input = useTemplateRef<HTMLInputElement>('input')

// 向父组件提供输入框聚焦命令
const { focus } = useInputFocus()

defineExpose({ focus })

// 仅在输入框已经挂载时移动焦点
function useInputFocus() {
  function focus() {
    input.value?.focus()
  }
  return { focus }
}
</script>

<template>
  <input ref="input" />
</template>
```

`v-for` 的 [ref 数组顺序不保证与源数组相同](https://vuejs.org/guide/essentials/template-refs.html#refs-inside-v-for)。需要按业务 ID 定位时使用函数 ref 配合 Map，回调收到 null 时删除对应条目。

### useId（Vue 3.5+）

在第 7 步调用 `useId()`，用于 label、输入框和 ARIA 关联。保持服务端和客户端的调用顺序一致，不在 computed 里创建。它保证应用内唯一，不保证路由切换后重置。多应用使用 `app.config.idPrefix` 区分实例。列表 key 使用数据身份。

### Provide/Inject 与 TypeScript

注入键是运行时值。放在提供者和消费者最近共同范围的 `injectionKeys.ts`，避免子组件反向导入父 SFC。下例页面从本层导入，直接子组件从上一级导入。

```ts
// injectionKeys.ts
import type { InjectionKey, Ref } from 'vue'

export const themeKey: InjectionKey<Readonly<Ref<'light' | 'dark'>>> = Symbol('theme')
```

```ts
// 页面入口
import { provide, readonly, ref } from 'vue'
import { themeKey } from './injectionKeys'

// 提供当前页面的主题
const { theme } = useTheme()

provide(themeKey, readonly(theme))

// 每个页面实例独立持有主题，默认使用浅色
function useTheme() {
  const theme = ref<'light' | 'dark'>('light')
  return { theme }
}
```

```ts
// components/ThemeLabel.vue
import { inject } from 'vue'
import { themeKey } from '../injectionKeys'

const theme = inject(themeKey)
if (!theme) throw new Error('Missing theme provider')
```

`inject(key)` 仍需处理缺失。可选依赖使用与契约相符的默认值，必需依赖明确失败。需要写入时由提供方公开操作。字符串键配合泛型只能约束消费端。

### 顶层 await 与实例上下文

`<script setup>` 顶层 `await` 会生成 `async setup()`，按 Vue 核心的用法需要父级 `Suspense` 处理；`Suspense` 仍是实验性 API，框架项目遵循其异步组件约定。编译器会恢复顶层 await 后的组件上下文，但普通 async 函数、异步回调或手写 async setup 不能假定有同样恢复机制。需要组件实例的生命周期、inject 和清理应在有效上下文中同步注册。`defineExpose` 放在顶层 await 之前。

大型对象和动态组件参考[动态组件如何选型](../reactivity/reactivity-performance.md#动态组件如何选型)。版本边界与编译示例见[兼容性说明](../engineering/version-compatibility.md)。

## 参考资料

- [Vue.js script setup](https://vuejs.org/api/sfc-script-setup.html)
- [Vue.js TypeScript with Composition API](https://vuejs.org/guide/typescript/composition-api.html)
- [Vue.js defineModel](https://vuejs.org/api/sfc-script-setup.html#definemodel)
- [Vue.js defineOptions](https://vuejs.org/api/sfc-script-setup.html#defineoptions)
- [Vue.js useTemplateRef](https://vuejs.org/api/composition-api-helpers.html#usetemplateref)
- [Vue.js useId](https://vuejs.org/api/composition-api-helpers.html#useid)
- [Vue.js provide/inject](https://vuejs.org/guide/components/provide-inject.html#working-with-reactivity)
- [Vue.js toValue](https://vuejs.org/api/reactivity-utilities.html#tovalue)
