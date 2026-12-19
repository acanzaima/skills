# SFC 重构示例：从散乱逻辑到 useXxx 编排

这个示例展示如何把一个 `<script setup>` 中分散的状态、监听器和方法，整理成可浏览、可测试、依赖清晰的功能块。

## 重构前

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/useUserStore'

const props = defineProps<{
  projectId: string
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

const userStore = useUserStore()

const keyword = ref('')
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const rows = ref<ProjectItem[]>([])
const selectedId = ref('')

const hasRows = computed(() => rows.value.length > 0)
const canCreate = computed(() => userStore.permissions.includes('project:create'))

async function fetchList() {
  loading.value = true
  try {
    const res = await fetchProjectList({
      projectId: props.projectId,
      keyword: keyword.value,
      page: page.value,
      pageSize: pageSize.value
    })
    rows.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function onSearch() {
  page.value = 1
  fetchList()
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  fetchList()
}

function selectRow(row: ProjectItem) {
  selectedId.value = row.id
  emit('select', row.id)
}

watch(() => props.projectId, () => {
  page.value = 1
  fetchList()
}, { immediate: true })
</script>
```

## 重构后

下面保留原例的 immediate 初始化、请求参数和次数。分页、列表、选择的声明和实现按相同顺序排列。项目 API `fetchProjectList(params, { signal })` 应透传取消信号。假设单模块项目已配置 `@` 指向源码根。两段省略模板，前例另省略接口与类型导入。

另有两处行为修复。只允许最新请求提交数据、错误和 loading，销毁后忽略过期回填。请求失败时将错误存入 error 供模板消费。若原项目依赖异常上抛，保留其错误处理契约。

```vue
<script setup lang="ts">
import { computed, ref, watch, onScopeDispose } from 'vue'
import { useUserStore } from '@/stores/useUserStore'
import { fetchProjectList, type ProjectItem } from '@/api/projects'

const props = defineProps<{
  projectId: string
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

const userStore = useUserStore()

// 切换页码或回到首页
const { page, pageSize, getPage, resetPage, changePage } = usePagination()

// 查询项目列表并提供创建权限
const {
  keyword,
  rows,
  loading,
  error,
  total,
  hasRows,
  canCreate,
  fetchList
} = useProjectList({
  getPage,
  getProjectId: () => props.projectId,
  getPermissions: () => userStore.permissions
})

// 选择项目并通知父组件
const { selectedId, selectRow } = useSelection()

function onSearch() {
  resetPage()
  fetchList()
}

function onPageChange(nextPage: number) {
  changePage(nextPage)
  fetchList()
}

// 首次加载和切换项目时都从第一页查询
watch(() => props.projectId, onSearch, { immediate: true })

// 维护页码和每页条数，查询时读取当前分页参数
function usePagination() {
  const page = ref(1)
  const pageSize = ref(20)

  function getPage() {
    return { page: page.value, pageSize: pageSize.value }
  }

  function resetPage() {
    page.value = 1
  }

  function changePage(nextPage: number) {
    page.value = nextPage
  }

  return {
    page,
    pageSize,
    getPage,
    resetPage,
    changePage
  }
}

// 按权限决定能否创建项目，列表只接受最新请求的结果
function useProjectList(deps: {
  getPage: () => { page: number; pageSize: number }
  getProjectId: () => string
  getPermissions: () => readonly string[]
}) {
  const keyword = ref('')
  const rows = ref<ProjectItem[]>([])
  const loading = ref(false)
  const error = ref<unknown>(null)
  const total = ref(0)
  let requestId = 0
  let controller: AbortController | null = null
  let disposed = false

  const hasRows = computed(() => rows.value.length > 0)
  const canCreate = computed(() => deps.getPermissions().includes('project:create'))

  async function fetchList() {
    if (disposed) return
    const current = ++requestId
    controller?.abort()
    const ac = new AbortController()
    controller = ac
    loading.value = true
    error.value = null
    try {
      const res = await fetchProjectList({
        projectId: deps.getProjectId(),
        keyword: keyword.value,
        ...deps.getPage()
      }, { signal: ac.signal })
      if (current !== requestId) return
      rows.value = res.list
      total.value = res.total
    } catch (cause) {
      if (current === requestId && !ac.signal.aborted) error.value = cause
    } finally {
      if (current === requestId) loading.value = false
    }
  }

  onScopeDispose(() => {
    disposed = true
    requestId++
    controller?.abort()
    loading.value = false
  })

  return {
    keyword,
    rows,
    loading,
    error,
    total,
    hasRows,
    canCreate,
    fetchList
  }
}

// 记录选中行并向父组件发送项目 ID
function useSelection() {
  const selectedId = ref('')

  function selectRow(row: ProjectItem) {
    selectedId.value = row.id
    emit('select', row.id)
  }

  return {
    selectedId,
    selectRow
  }
}
</script>
```

## 关键变化

| 改动 | 目的 |
|------|------|
| 顶部按 props、emits、store、功能声明组织 | 让评审者从顶部读出接口、依赖和初始化顺序 |
| 列表、分页、选择分别放进 `useXxx` 函数 | 让每个功能的状态、计算属性和方法自包含 |
| 页面在 `onPageChange` 中依次调用 `changePage` 和 `fetchList` | 顶部可见翻页与加载的关系，分页功能无需依赖列表 |
| 列表通过 `getPage`、`getProjectId` 和 `getPermissions` 读取当前输入 | 提取 `useProjectList` 时无需直接读取页面的 Store 和 props |
| `canCreate` 由 `useProjectList` 计算并返回 | 列表负责判断是否展示创建入口。即使只有一行派生，也能从第 8 步跳到它所属的实现 |
| 模板直接使用 `useSelection()` 返回的 `selectRow` | 第 8 步能看到绑定，第 11 步保留实现，无需再写转发函数 |

## 何时继续提取到外部文件

只服务当前页面的局部功能可以保留在底部。若需独立测试，将 `useProjectList` 移至本页 `composables/useProjectList.ts`。它的调用仍在第 8 步，位于 `usePagination()` 之后。`useSelection` 只读本组件的 `emit`，可使用闭包。若提取它，则传入选择回调。同一业务多个页面采用相同契约时再提升到模块。只有脱离项目列表规则后仍通用的分页能力才适合共享。参见[目录归属](../../reference/composables/feature-extraction.md#目录结构示例)。
