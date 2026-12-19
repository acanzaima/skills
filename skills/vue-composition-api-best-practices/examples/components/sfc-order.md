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

// 筛选商品并提供匹配数量
const { keyword, rows, count, reset } = useFilter(catalog)

// 选择商品并通知父组件
const { select } = useSelection()

provide(countKey, count)
defineExpose({ reset })

// 按收藏范围和关键字筛选，重置时只清空关键字
function useFilter(source: Readonly<{ value: readonly { id: string, name: string }[] }>) {
  const keyword = ref('')
  const rows = computed(() => source.value.filter(item =>
    (!props.favoritesOnly || favoritesStore.isFavorite(item.id)) &&
    item.name.includes(keyword.value.trim())
  ))
  const count = computed(() => rows.value.length)

  function reset() {
    keyword.value = ''
  }
  return { keyword, rows, count, reset }
}

// 先更新绑定的商品 ID，再发出选择事件
function useSelection() {
  function select(id: string) {
    selected.value = id
    emit('select', id)
  }
  return { select }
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

先读到 `defineExpose` 为止。第 7 步的 `useLabels` 取得环境文案，第 8 步列出筛选和选择两项功能。可以直接看出 `count` 给下游、`reset` 给父组件、`select` 给模板使用。

查匹配数量时，从 `count` 所在行跳到 `useFilter`，能同时看到筛选规则和数量计算。`count` 只有一个派生表达式，仍随筛选实现。查点击时的事件顺序，从 `select` 所在行跳到 `useSelection`。它只有一个动作，也有明确的业务职责。两项功能互不依赖，调换时保持第 11 步与调用顺序一致即可。

涉及跨功能协调时，参见[分页、列表与选择的前后对照](../components/sfc-refactor.md)。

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
