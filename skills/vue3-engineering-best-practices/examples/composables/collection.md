# 外部状态与操作

调用方保留可写状态和 ID 生成策略，组合式函数仅维护集合的写入规则。无需引入额外全局状态。

```ts
import type { Ref } from 'vue'

type Item = { key: string, label: string }

export function useCollection(items: Ref<readonly Item[] | undefined>, createKey: () => string) {
  function add(input: { key?: string, label: string }) {
    const current = items.value ?? []
    const key = input.key ?? createKey()
    if (current.some(item => item.key === key)) throw new Error('Duplicate key')
    items.value = [...current, { ...input, key }]
  }

  function replace(next: Item) {
    if (!items.value?.some(item => item.key === next.key)) return
    items.value = items.value.map(item => item.key === next.key ? { ...next } : item)
  }

  function remove(key: string) {
    if (items.value) items.value = items.value.filter(item => item.key !== key)
  }

  return { add, replace, remove }
}
```
