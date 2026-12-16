The existing single-module application owns the items rules. Its manually assembled router loads ItemListPage lazily.

```text
src/
├── main.ts
├── app/router.ts
├── api/items.ts
└── pages/item-list/ItemListPage.vue
```

Add a separately owned preview module with its own runtime dependencies, public route and PreviewPage. It consumes the stable fetchItems query owned by the original module. The two modules already need the same HTTP transport. Its failure callback needs the current app router. There is no existing shared client or module export convention.
