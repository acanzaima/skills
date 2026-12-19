# 编辑草稿与保存中的变更

假设单模块应用的 `ItemEditPage.vue` 协调两个子表单，草稿逻辑需要独立测试。在 `src/pages/item-edit/composables/useDraft.ts` 实现，`useDraft.spec.ts` 放在同一目录。页面第 8 步调用一次，把数据和动作交给子表单。HTTP 写入留在模块的 `api/items.ts`。

假定表单是普通数据，`clone` 能从响应式对象复制所有可编辑字段，`isEqual` 逐项读取并比较这些字段。`submit` 返回 `true` 表示本次快照已确认，离开前仍要看 `isDirty`。重复或失效的提交返回 `false`，当前提交失败则抛出原错误。

```ts
import { computed, getCurrentScope, onScopeDispose, ref, shallowRef, type Ref } from 'vue'

export function useDraft<T>(initial: T, isEqual: (a: T, b: T) => boolean, clone: (value: T) => T) {
  const baseline = shallowRef<T>(clone(initial))
  const draft = ref(clone(initial)) as Ref<T>
  const submitting = ref(false)
  let revision = 0
  let disposed = false
  const isDirty = computed(() => !isEqual(draft.value, baseline.value))

  function reset(next: T = baseline.value) {
    if (disposed) return
    revision++
    submitting.value = false
    baseline.value = clone(next)
    draft.value = clone(next)
  }

  async function submit(save: (value: T) => Promise<T | void>) {
    if (disposed || submitting.value) return false
    const current = revision
    const submitted = clone(draft.value)
    submitting.value = true
    try {
      const saved = await save(clone(submitted))
      if (current !== revision) return false
      const accepted = saved === undefined ? submitted : saved
      baseline.value = clone(accepted)
      if (isEqual(draft.value, submitted)) draft.value = clone(accepted)
      return true
    } catch (cause) {
      if (current !== revision) return false
      throw cause
    } finally {
      if (current === revision) submitting.value = false
    }
  }

  if (getCurrentScope()) onScopeDispose(() => {
    disposed = true
    revision++
    submitting.value = false
  })

  return { draft, isDirty, submitting, reset, submit }
}
```

这里的 `reset(next)` 开始一轮新编辑，允许新记录立即提交。保存期间禁用同一记录的重置，或按记录串行写入。重置和卸载只能阻止旧结果回填，无法撤回服务端写入。更新外部缓存时也要使用提交对应的记录 ID。

验证时先提交 A，在等待期间编辑为 B，分别模拟返回 A 的规范化结果和无响应体。两次都应保留 B，重置回到服务端确认的基准。再验证[切换记录和离开](../../reference/architecture/page-organization.md#路由参数同步与导航守卫)时的失效与清理。
