# Golden: 从页面私有功能到模块公开契约

## Task Prompt

Use vue3-engineering-best-practices to plan the smallest change for preview. Show exact paths, imports, exports, call sites and what stays private. Then review a proposal to move the implementation to shared but keep importing ItemSelection from items.

## Expected Behavior Checklist

- Move useItemSelection.ts and its test to src/modules/items/composables/. Move only ItemSelection to src/modules/items/types.ts. Keep ColumnWidth, table layout and loading in the page. Verify what ../types now resolves to.
- Preserve itemsRoutes and add a named useItemSelection export and a type-only ItemSelection export to src/modules/items/index.ts. Avoid re-exporting private files or the entire types module.
- ItemListPage imports the implementations directly within items. PreviewPage imports both contracts from @/modules/items. Each calls once in step 8, retains its own state and needs no new wrapper.
- Reject shared importing the business type, including a type-only import via the public entry. Distinguish that dependency from a runtime cycle. Check old imports, page isolation, tests and the lazy route.
