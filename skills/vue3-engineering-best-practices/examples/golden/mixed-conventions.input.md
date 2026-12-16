This existing package has no written naming guide.

```text
src/
├── api/items.ts
├── composables/useViewport.ts
├── modules/items/
│   ├── views/list/index.vue
│   ├── views/detail/index.vue
│   ├── hooks/useSort.ts
│   └── composables/useOldSort.ts
└── modules/media/composables/useSort.ts
```

Both active items views import useSort from ../../hooks/useSort and fetchItems from the existing centralized API. useOldSort has no consumers and is deprecated. Add useFilter for both items views, with independent values. The same resource now needs an updateItem request.
