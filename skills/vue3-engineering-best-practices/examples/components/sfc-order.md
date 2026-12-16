# 11 步顺序示例

商品选择器有筛选、选中、注入和对外重置能力。假设单模块项目的 `@` 指向源码根，各页面已有共用注入键、收藏 Store 和读取语言环境的 `useLabels`。这里的 11 步各有职责。目标项目缺少某项需求时直接省略对应步骤。

```vue
<script setup lang="ts">
import { computed, inject, provide, ref } from 'vue'
import { catalogKey, countKey } from '@/injectionKeys'
import { useFavoritesStore } from '@/stores/useFavoritesStore'
import { useLabels } from '@/composables/useLabels'

defineOptions({ name: 'CatalogPicker' })
const props = defineProps<{ favoritesOnly?: boolean }>()
const emit = defineEmits<{ select: [id: string] }>()
const selected = defineModel<string>({ required: true })
defineSlots<{ default?: () => unknown }>()

const catalog = inject(catalogKey)
if (!catalog) throw new Error('Catalog provider is required')

const favoritesStore = useFavoritesStore()
const { searchLabel } = useLabels()

// 功能入口
const { keyword, rows, reset } = useFilter(catalog)
const count = computed(() => rows.value.length)

function select(id: string) {
  selected.value = id
  emit('select', id)
}

provide(countKey, count)
defineExpose({ reset })

// 筛选
function useFilter(source: Readonly<{ value: readonly { id: string, name: string }[] }>) {
  const keyword = ref('')
  const rows = computed(() => source.value.filter(item =>
    (!props.favoritesOnly || favoritesStore.isFavorite(item.id)) &&
    item.name.includes(keyword.value.trim())
  ))
  function reset() {
    keyword.value = ''
  }
  return { keyword, rows, reset }
}
</script>

<template>
  <input v-model="keyword" :aria-label="searchLabel" />
  <button v-for="item in rows" :key="item.id" type="button"
    :aria-pressed="selected === item.id" @click="select(item.id)">
    {{ item.name }}
  </button>
  <slot />
</template>
```

`useLabels` 取得环境文案，`useFilter` 承担当前筛选功能（此处仅为演示第 8/11 步的分组形式；若组件仅有少量独立状态且无需成组管理，可直接内联在第 8 步）。模板的顶层处理器 `select` 与功能调用都在第 8 步，`reset` 的实现跟随第 11 步的 `useFilter`。筛选的必需输入 `catalog` 显式传入，局部实现可以闭包读取已初始化的 props 和 Store。

没有上述依赖的常规列表，参见[分页、列表与选择的前后对照](../components/sfc-refactor.md)。极简组件可直接内联，不必套用 11 步分组：

## 简单组件对照

职责单一、接口和实现连续可读、没有独立副作用或跨功能编排时，直接平铺即可，不添加区块注释或 `useXxx` 包装。

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  label: string
  count: number
}>()

const emit = defineEmits<{
  confirm: [value: number]
}>()

const step = ref(1)
const doubleCount = computed(() => props.count * 2)

function confirm() {
  emit('confirm', props.count + step.value)
}
</script>

<template>
  <section>
    <h3>{{ label }}</h3>
    <p>{{ doubleCount }}</p>
    <button type="button" @click="step++">+</button>
    <button type="button" @click="confirm">Confirm</button>
  </section>
</template>
```
