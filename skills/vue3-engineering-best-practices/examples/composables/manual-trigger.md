# 手动触发与状态归属

常见错误是分页只改了页码，`fetchResults(keyword)` 发出的参数却始终相同。另一个错误是事件回调和 watcher 都发请求。假设单模块项目的 `@` 指向 `src/`。下面示例采用**手动提交**，初始不请求，提交时重置到第一页，翻页沿用上次已提交的关键字。不要在要求即时搜索的页面偷偷改变触发方式。

```vue
<script setup lang="ts">
import { onScopeDispose, ref } from 'vue'
import { fetchResults, type SearchResult } from '@/api/results'

const emit = defineEmits<{ select: [item: SearchResult] }>()

// 提交搜索、翻页和选择结果
const {
  keyword, page, searchResults, totalItems, isSearching, error,
  search, loadPage, selectResult
} = useSearch()

// 分开保存输入和已提交值，只接受当前查询的结果
function useSearch() {
  const page = ref(1)
  const pageSize = ref(10)
  const keyword = ref('')
  let submitted = ''
  const searchResults = ref<SearchResult[]>([])
  const totalItems = ref(0)
  const isSearching = ref(false)
  const error = ref<unknown>(null)
  let active: AbortController | undefined
  let disposed = false

  function search() {
    submitted = keyword.value.trim()
    return loadPage(1)
  }

  async function loadPage(next: number) {
    if (disposed) return
    page.value = next
    active?.abort()
    const request = new AbortController()
    active = request
    isSearching.value = true
    error.value = null
    try {
      const params = { keyword: submitted, page: page.value, pageSize: pageSize.value }
      const result = await fetchResults(params, { signal: request.signal })
      if (active !== request) return
      searchResults.value = result.list
      totalItems.value = result.total
    } catch (cause) {
      if (active === request) error.value = cause ?? new Error('Search failed')
    } finally {
      if (active === request) {
        active = undefined
        isSearching.value = false
      }
    }
  }

  function selectResult(item: SearchResult) {
    emit('select', item)
  }

  onScopeDispose(() => {
    disposed = true
    active?.abort()
    active = undefined
    isSearching.value = false
  })

  return { keyword, page, searchResults, totalItems, isSearching, error, search, loadPage, selectResult }
}
</script>
```

此处省略模板。提交绑定 `search`，分页绑定 `loadPage(next)`，选中绑定 `selectResult(item)`。此处页码只由本次查询维护，随提交值放在同一功能内部。若分页是独立功能，跨功能协调放在第 8 步，参考[显式传递分页依赖的列表](../components/sfc-refactor.md)。测试除了看调用次数，还要比较参数、返回的 total、未提交输入和失败后的展示。
