# 状态归属

每个可变值先明确四件事。谁提供当前值，谁有权写入，哪些实例需要共享，何时释放或重置。由此选择最小的持有范围。

| 状态语义 | 默认持有者 | 关键验证 |
|---|---|---|
| 可由其他数据推导 | 就近 computed 或纯函数 | 输入替换后结果正确，不同步维护两份副本 |
| 局部交互、临时输入 | 当前组件 | 多实例独立，重置时机明确 |
| 同级组件共同读写 | 最近公共父级或其调用的 composable | 值向下传递，意图向上报告 |
| 深层组件树的局部上下文 | 最近 provider 提供只读视图和动作 | 多个 provider 独立，明确缺失处理 |
| 需要链接恢复、浏览器导航的状态 | 经校验的路由参数 | 直接进入、清空、前进与后退 |
| 远端数据 | 已有数据层或明确的查询所有者 | 缓存键、失效和更新策略一致 |
| 跨页面共享且超出页面生命周期 | 对应模块的 Store 或现有上层容器 | 作用域、动作入口和隔离策略 |
| 持久化状态 | 业务所有者加存储适配 | 初始化、版本、读取和写入失败 |

## 归属规则

- 每项状态有一个权威来源。草稿与已提交值可以不同，但必须有明确的同步时机。避免用两个 watcher 互相回写。
- 提取 composable 复用的是实现。函数内部创建的 ref 默认按调用分配。需要共享实例时在共同上层调用一次，再通过明确的接口分发。
- 派生结果优先计算。已有查询缓存时由它维护远端结果与失效，避免再完整复制到 Store。见[查询入口与键的位置](../architecture/file-conventions.md#遇到职责交叉时)。需要缓存副本或乐观更新时写清失效和合并策略。
- 模块顶层的可写对象会跨调用保留。SSR 按请求、嵌入式组件按宿主实例隔离。资源跟随实际所有者释放，区分输入失效、停用、卸载和应用销毁。
- 使用 Pinia 先查[实例归属与安装顺序](pinia-best-practices.md)。异步状态见[并发与错误处理](../engineering/async-and-error-handling.md)。

## 表单草稿、脏状态与提交

- **隔离草稿与权威源**。编辑已有记录时从权威数据（Props、查询缓存或 Store）拷贝出本地草稿，不直接原地修改外部对象。明确外部数据变化时的同步策略：切换记录 ID 时显式重置草稿与基准快照；后台轮询刷新不应静默覆盖用户尚未保存的编辑。
- **脏状态由派生得出**。`isDirty` 优先比较当前草稿与基准快照，不在各个输入事件中手工维护布尔开关，避免改回原值或重置后状态失准。
- **提交防重与失败保底**。提交属于[不能重复的写入](../engineering/async-and-error-handling.md#并发语义)：`submitting` 期间忽略重复点击，仅在服务端确认成功后推进基准快照并更新权威源；提交失败时保留用户草稿与明确错误提示，不清空输入。
- **拆分与离开拦截**。多区块表单由最近公共上层（页面或表单容器）持有草稿、校验与提交，子表单组件通过明确接口或只读视图加动作交互。需要阻止误离开时，在页面入口用 `onBeforeRouteLeave` 读取 `isDirty`，参见[路由守卫](../architecture/page-organization.md#路由参数同步与导航守卫)。

```ts
import { computed, ref, shallowRef, type Ref } from 'vue'

export function useDraft<T>(initial: T, isEqual: (a: T, b: T) => boolean, clone: (value: T) => T) {
  const baseline = shallowRef<T>(clone(initial))
  const draft = ref(clone(initial)) as Ref<T>
  const submitting = ref(false)
  const isDirty = computed(() => !isEqual(draft.value, baseline.value))

  function reset(next: T = baseline.value) {
    baseline.value = clone(next)
    draft.value = clone(next)
  }

  async function submit(save: (value: T) => Promise<T | void>) {
    if (submitting.value) return
    submitting.value = true
    try {
      const saved = await save(clone(draft.value))
      reset(saved === undefined ? draft.value : saved)
    } finally {
      submitting.value = false
    }
  }

  return { draft, isDirty, submitting, reset, submit }
}
```
