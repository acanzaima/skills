# 三种目录示例

只展示与决策有关的文件。先按[项目约束](../../reference/architecture/project-structure.md)定位真实入口。下面的目录互相独立，不需要一次建齐。

## 单模块应用

两个页面共用筛选逻辑和接口。只有选择器使用键盘操作，并需要独立测试。

```text
src/
├── api/items.ts
├── composables/useFilter.ts
└── pages/
    ├── item-detail/ItemDetailPage.vue
    └── item-list/
        ├── ItemListPage.vue
        └── components/item-picker/
            ├── ItemPicker.vue
            ├── components/
            │   ├── PickerGrid.vue
            │   └── GridCell.vue
            └── composables/
                ├── useKeyboard.ts
                └── useKeyboard.spec.ts
```

列表查询和详情更新都在 `src/api/items.ts`。两个页面各调用一次 `useFilter()`，各持有一份状态。

`ItemPicker.vue` 引用 `./components/PickerGrid.vue`，后者引用 `./GridCell.vue`。若列表页的另一个独立组件也需要键盘逻辑，将实现和测试一起提升到 `pages/item-list/composables/`，其他私有文件不动。

## 多模块应用

应用收集两个模块的路由。预览模块另需使用列表模块拥有的查询。两个模块已共用同一请求客户端。项目的 `@` 指向 `src/`，模块内用相对路径，模块间用别名。

```text
src/
├── app/router.ts
├── shared/
│   ├── injectionKeys.ts
│   └── services/createHttpClient.ts
└── modules/
    ├── items/
    │   ├── index.ts
    │   ├── routes.ts
    │   ├── api/items.ts
    │   └── pages/item-list/ItemListPage.vue
    └── preview/
        ├── index.ts
        ├── routes.ts
        └── pages/preview/PreviewPage.vue
```

### src/modules/items/routes.ts

```ts
export const itemsRoutes = [
  { path: '/items', component: () => import('./pages/item-list/ItemListPage.vue') },
]
```

### src/modules/items/index.ts

```ts
export { itemsRoutes } from './routes'
export { fetchItems } from './api/items'
```

### src/modules/preview/routes.ts

```ts
export const previewRoutes = [
  { path: '/preview', component: () => import('./pages/preview/PreviewPage.vue') },
]
```

### src/modules/preview/index.ts

```ts
export { previewRoutes } from './routes'
```

### src/app/router.ts

```ts
import { itemsRoutes } from '../modules/items'
import { previewRoutes } from '../modules/preview'

export const routes = [...itemsRoutes, ...previewRoutes]
```

评审 `/preview` 时，先从 `app/router.ts` 到 `modules/preview/index.ts`，再从 `routes.ts` 的动态导入找到 `PreviewPage.vue`。页面第 5 步取客户端，第 8 步调用 `usePreview`。从第 11 步的 `fetchItems` 沿 `@/modules/items` 的具名导出找到 `api/items.ts`。应用启动时只需组装路由，避免从任一入口静态导出页面。

如果在单模块项目中首次加入 `preview`，保留旧页面和路由。`src/public.ts` 用 `export { fetchItems } from './api/items'` 公开原查询，预览页改从 `@/public` 导入。仅为新增模块创建 `modules/preview/`。已有公开入口时沿用。

### 请求客户端

单实例 SPA 若已有无状态的 `http`，资源 API 直接导入它，在 `fetchItems()` 内调用 `http('/items')` 即可。下面演示另一种场景，传输和错误处理都依赖当前请求或应用实例。

#### src/shared/services/createHttpClient.ts

```ts
export type HttpClient = (path: string) => Promise<unknown>

export function createHttpClient(
  send: (path: string) => Promise<Response>,
  onHttpError: (status: number) => void,
): HttpClient {
  return async path => {
    const response = await send(path)
    if (!response.ok) {
      onHttpError(response.status)
      throw new Error(`HTTP ${response.status}`)
    }
    return response.json()
  }
}
```

#### src/shared/injectionKeys.ts

```ts
import type { InjectionKey } from 'vue'
import type { HttpClient } from './services/createHttpClient'

export const httpKey: InjectionKey<HttpClient> = Symbol('http')
```

#### src/app/ 中的启动代码

在每次创建应用时执行。`send` 绑定本次请求的传输上下文，`handleHttpError` 由应用实现，使用本实例的路由。可共享注入键，每次创建的客户端独立。

```ts
import { httpKey } from '../shared/injectionKeys'
import { createHttpClient } from '../shared/services/createHttpClient'

app.provide(httpKey, createHttpClient(send, status => handleHttpError(router, status)))
```

#### src/modules/items/api/items.ts

```ts
import type { HttpClient } from '@/shared/services/createHttpClient'

export async function fetchItems(http: HttpClient): Promise<string[]> {
  const data = await http('/items')
  if (!Array.isArray(data) || !data.every(item => typeof item === 'string')) {
    throw new TypeError('Expected a list of strings')
  }
  return data
}
```

#### src/modules/preview/pages/preview/PreviewPage.vue

假设宿主已支持异步 setup。示例只展示服务端读取，实际加载和水合沿用宿主机制，避免客户端重复请求。

```vue
<script setup lang="ts">
import { inject } from 'vue'
import { fetchItems } from '@/modules/items'
import { httpKey } from '@/shared/injectionKeys'
import type { HttpClient } from '@/shared/services/createHttpClient'

const http = inject(httpKey)
if (!http) throw new Error('HTTP client is required')

// 加载本次请求的预览文案
const { previewText } = await usePreview(http)

// 按接口返回顺序将条目合并成一行
async function usePreview(client: HttpClient) {
  const items = await fetchItems(client)
  return { previewText: items.join(', ') }
}
</script>

<template>
  <p>{{ previewText }}</p>
</template>
```

## 公共组件库

```text
packages/ui/
├── package.json
└── src/
    ├── index.ts
    └── components/date-picker/
        ├── DatePicker.vue
        ├── DatePicker.spec.ts
        ├── types.ts
        └── components/CalendarGrid.vue
```

`src/index.ts` 只公开 `DatePicker` 及消费方需要的类型。`CalendarGrid` 保持私有。若样式独立交付，通过包约定的样式出口消费。验证真实消费方从包名导入时的组件类型、样式和构建产物，不要求它读取 `src/`。
