This existing package has no written naming guide.

```text
src/
├── api/items.ts
├── composables/useViewport.ts
├── modules/items/
│   ├── views/list/index.vue
│   ├── views/detail/index.vue
│   ├── views/settings/index.vue
│   ├── hooks/useSort.ts
│   ├── composables/usePreferences.ts
│   └── composables/useOldSort.ts
└── modules/media/composables/useSort.ts
```

The list and detail views import useSort from ../../hooks/useSort and fetchItems from the existing centralized API. Only settings imports usePreferences from ../../composables/usePreferences. useOldSort has no consumers and is deprecated. Add useFilter for list and detail, with independent values. The same resource now needs an updateItem request.
