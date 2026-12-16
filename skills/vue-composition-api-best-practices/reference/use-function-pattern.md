---
title: UseXxx Function Pattern for Feature Encapsulation
impact: HIGH
impactDescription: 如果不使用 useXxx 模式，功能逻辑会变得分散，难以理解每个功能暴露了什么，也难以追踪功能之间的依赖关系
type: best-practice
tags: [vue3, composition-api, script-setup, use-pattern, code-organization]
---

# UseXxx 函数模式：功能封装

**影响等级：高** - useXxx 模式将相关逻辑封装到自包含的函数中，使功能易于理解、测试和复用。

## 任务清单

常规组件按 [11 步](sfc-code-organization.md) 声明和评审。第 8 步列功能入口，第 11 步放局部实现。优先将持有一组状态、操作和清理的功能封装为局部 `useXxx`。一个按钮处理器或单个计算值允许直接写。独立的纯函数、工厂和数据服务不强制加 use 前缀。

## 搜索与分页

常见错误是分页只改了页码，`fetchResults(keyword)` 发出的参数却始终相同。另一个错误是事件回调和 watcher 都发请求。下面示例采用**手动提交**，初始不请求，提交时重置到第一页，翻页沿用上次已提交的关键字。不要在要求即时搜索的页面偷偷改变触发方式。

```vue
<script setup lang="ts">
import { onScopeDispose, ref } from 'vue'
import { fetchResults, type SearchResult } from './search-api'

const emit = defineEmits<{ select: [item: SearchResult] }>()

const { page, pageSize, changePage } = usePagination()
const { keyword, searchResults, totalItems, isSearching, error, search, loadPage } = useSearch()

function usePagination() {
  const page = ref(1)
  const pageSize = ref(10)
  function changePage(next: number) {
    page.value = next
  }
  return { page, pageSize, changePage }
}

function useSearch() {
  const keyword = ref('')
  let submitted = ''
  const searchResults = ref<SearchResult[]>([])
  const totalItems = ref(0)
  const isSearching = ref(false)
  const error = ref<unknown>(null)
  let active: AbortController | undefined
  let disposed = false

  onScopeDispose(() => {
    disposed = true
    active?.abort()
    active = undefined
    isSearching.value = false
  })

  function search() {
    submitted = keyword.value.trim()
    return loadPage(1)
  }

  async function loadPage(next: number) {
    if (disposed) return
    changePage(next)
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
  return { keyword, searchResults, totalItems, isSearching, error, search, loadPage }
}
</script>
```

此处省略模板。提交绑定 `search`，分页绑定 `loadPage(next)`，选中绑定 `emit('select', item)`。分页先初始化，随后列表通过局部闭包读取已初始化的分页状态。需要跨组件复用时，参考[显式传递分页依赖的列表](../examples/sfc-refactor.md)。测试除了看调用次数，还要比较参数、返回的 total、未提交输入和失败后的展示。

## 核心原则

### 1. 清晰的返回接口

return 语句记录了该功能暴露了什么：

```typescript
function useSearch() {
  // 内部状态 - 不返回
  const abortController = ref<AbortController | null>(null)

  // 公共状态
  const searchQuery = ref('')
  const searchResults = ref<SearchResult[]>([])

  // 公共方法
  const handleSearch = async () => { /* ... */ }

  return {
    // 只暴露需要的内容
    searchQuery,
    searchResults,
    handleSearch
  }
}
```

### 2. 自包含的逻辑

把属于同一功能的状态、计算、操作和清理放在一起。局部功能可以读取明确的组件输入。跨功能触发条件和共享状态要能从入口看出归属。需要防抖时，同时取消等待中的定时器和已经启动的过期请求。见[资源归属](watchers-and-lifecycle.md)。

### 3. 通过参数进行依赖注入

跨功能的回调传递本次变化需要的值，例如 `onPageChange(page)`。示例见[分页回调](cross-feature-dependencies.md#模式-1回调模式推荐用于简单通信)。如果分页只负责修改状态，在页面组合“切换页码和请求列表”即可，见[列表重构示例](../examples/sfc-refactor.md)。

### 4. Store 桥接模式

当组合式函数封装 store 访问时，需提供干净的接口来隐藏 store 实现细节：

> 下面从 setup 同步调用标准 store，并接受项目的稳定 ID 生成器；组件外改为显式 pinia 工厂。

```typescript
// 页面图标管理 composable - 封装 store 访问
export const usePageIcon = (createKey: () => string) => {
  // setup 同步调用；组件外使用时可改为显式传入 pinia 的工厂
  const appStore = useAppStore()

  // 当前 page
  const curPage = computed(() => appStore.selectCategory.key)

  // 当前 page icons
  const curPageIcons = computed(() => appStore.pageIconMap[curPage.value] || [])

  // 新增 page icon
  const addPageIcon = (icon: PageItemWithOptionalKey, page?: string) => {
    const pageKey = page ?? curPage.value
    const icons = appStore.pageIconMap[pageKey] ?? []
    const item: PageItem = { ...icon, key: icon.key ?? createKey() }
    if (icons.some(existing => existing.key === item.key)) {
      throw new Error(`Duplicate icon key: ${item.key}`)
    }
    if (!appStore.pageIconMap[pageKey]) appStore.addPageIconInfo(pageKey)
    appStore.updatePageIconInfo(pageKey, [...icons, item])
  }

  // 更新 page icon
  const updatePageIcon = (icon: PageItem, page: string) => {
    const icons = appStore.pageIconMap[page]
    if (!icons) return
    const targetIdx = icons.findIndex((i) => i.key === icon.key)
    if (targetIdx !== -1) {
      const next = icons.map((item, index) => index === targetIdx ? { ...icon } : item)
      appStore.updatePageIconInfo(page, next)
    }
  }

  // 删除 page icon
  const removePageIcon = (icon: PageItem, page?: string) => {
    const icons = appStore.pageIconMap[page ?? curPage.value]
    if (icons) {
      appStore.updatePageIconInfo(
        page ?? curPage.value,
        icons.filter((item) => item.key !== icon.key)
      )
    }
  }

  return {
    curPage,
    curPageIcons,
    addPageIcon,
    updatePageIcon,
    removePageIcon
  }
}
```

**Store 桥接模式的收益：**

`createKey` 由项目稳定 ID 工具提供，不使用数组长度；新增时不修改调用方输入。Pinia 允许直接修改 state，这不是框架反模式；本例统一通过 action 更新，是为了沿用项目的数据写入契约。相关业务不变量也可以直接放在 store action，无需为了转发增加桥接层。
- 组件无需了解 store 内部结构
- 业务逻辑集中在一处
- 便于在无需更新所有组件的情况下更改 store 结构
- 可按项目约定配合 `useXxxStore(pinia)` 或 `useXxxStoreWithOut`，适用于非组件场景

## 命名约定

SFC 局部的 `function useXxx()` 默认只服务当前页面，可以依赖外层 props、emit 或 Store。使用项目明确规定的其他命名时，仍保持第 8 步声明、第 11 步实现。复用时再明确输入契约与作用域。

| 模式 | 示例 | 使用场景 |
|---------|---------|----------|
| `useXxx` | `useSearch()` | 组件内部的功能封装 |
| `useXxx` | `useNetwork()` | 外部组合式函数导入 |
| `useXxxStore(pinia)` | `useAppStore(pinia)` | 组件外部的通用 Pinia 访问 |
| `useXxxStoreWithOut` | `useAppStoreWithOut()` | 项目封装的组件外 store 访问（仅已有约定时） |
| `useXxx`（桥接） | `usePageIcon()` | Store 桥接组合式函数 |

## 何时提取到外部文件

跨组件复用、独立测试或明确业务边界足以抵消额外文件和参数的成本时，再提取。单纯转发 Store 不是独立职责。

提取时保留输入契约（包括 `createKey`）和实例归属；组件内传入项目现有的稳定 ID 生成器，不引入长度计数 key 或全局 pinia。

## 功能实现检查清单

编写 `useXxx` 函数时：

- [ ] 属于本功能的状态、计算、监听和生命周期在同一实现中，跨功能编排留在页面入口
- [ ] 为每次 watcher、scope 或组件持有的资源注册相应清理，切换和销毁时都能生效
- [ ] 只返回组件需要的内容
- [ ] 内部实现细节被隐藏
- [ ] 拆分没有改变请求次数、初始化时序或清理时机
- [ ] 没有为了“分组”而把单个 computed / 单个 `ref` 包装成函数

## 参考

- [Vue.js Composables](https://vuejs.org/guide/reusability/composables.html)
- [Vue.js Composition API FAQ](https://vuejs.org/guide/extras/composition-api-faq.html)
