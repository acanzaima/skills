A single-module project has this page. Its imports are explicit. No public path or automatic component registry depends on ItemPicker.

```text
src/pages/item-list/
├── ItemListPage.vue
└── components/
    ├── ItemPicker.vue
    ├── ItemPicker.spec.ts
    └── ItemSummary.vue
```

Only ItemPicker needs a private PickerGrid child and a separately tested useKeyboard composable. PickerGrid renders a private GridCell and has no other companion files. The page and ItemSummary do not use these private implementations.
