# 异步任务失效

```typescript
import { onScopeDispose, ref, watch, type Ref } from 'vue'

interface Engine {
  id: string
  fetchSuggestions(query: string, options: { signal: AbortSignal }): Promise<string[]>
}

export function useSuggestion(
  engine: Readonly<Ref<Engine>>,
  { timeout = 5000, maxResults = 10 } = {}
) {
  const suggestions = ref<string[]>([])
  const loading = ref(false)
  const error = ref<unknown>(null)
  let active: AbortController | undefined
  let disposed = false

  function clear() {
    const previous = active
    active = undefined
    previous?.abort()
    suggestions.value = []
    error.value = null
    loading.value = false
  }

  async function search(keyword: string) {
    if (disposed) return
    clear()
    const query = keyword.trim()
    if (!query) return
    const controller = new AbortController()
    const { signal } = controller
    active = controller
    loading.value = true
    const timer = setTimeout(() => controller.abort(new Error('Search timed out')), timeout)
    try {
      // 适配器可能忽略 abort。超时和主动取消都应结束等待。
      const cancelled = new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
      const data = await Promise.race([
        engine.value.fetchSuggestions(query, { signal }),
        cancelled
      ])
      if (active === controller) suggestions.value = data.slice(0, maxResults)
    } catch (cause) {
      if (active === controller) error.value = cause ?? new Error('Search failed')
    } finally {
      clearTimeout(timer)
      if (active === controller) {
        active = undefined
        loading.value = false
      }
    }
  }

  // 引擎由调用方提供，切换时即使没有再次输入也要让旧结果失效
  watch([engine, () => engine.value.id], clear, { flush: 'sync' })
  onScopeDispose(() => {
    disposed = true
    clear()
  })

  return { suggestions, loading, error, search, clear }
}
```

在组件 setup 或活动 scope 同步调用。这里的 engine 是由调用者提供的稳定适配器 ref。切换引擎、关闭建议或修改查询条件时作废旧请求。其他上下文（账号、权限、开关）变化时，由调用者同步调用 clear。示例约定新查询会清空旧建议，超时返回空列表并暴露错误。若已有接口采用保留旧结果或不同的方法签名，沿用原契约。

`clear` 先移除提交权限，再 abort。主动取消时旧 catch 和 finally 均不得写入；超时仍属于当前请求，应暴露错误。底层服务仍须尽量响应 signal 并释放资源。并发策略与测试场景见[请求并发](../../reference/reactivity/watchers-and-lifecycle.md#先确定并发语义)。
