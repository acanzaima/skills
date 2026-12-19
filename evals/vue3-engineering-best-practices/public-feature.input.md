The items module owns the rules for useItemSelection. Selection is local to each caller. The preview page now needs the same rules and the stable ItemSelection type. Both modules have public entries, @ resolves to src, and there is no reverse dependency.

```text
src/modules/
├── items/
│   ├── index.ts
│   ├── routes.ts
│   └── pages/item-list/
│       ├── ItemListPage.vue
│       ├── types.ts
│       └── composables/
│           ├── useItemSelection.ts
│           └── useItemSelection.spec.ts
└── preview/
    ├── index.ts
    └── pages/preview/PreviewPage.vue
```

The items entry exports itemsRoutes. The composable imports ItemSelection from ../types. ItemListPage uses both ItemSelection and a private ColumnWidth type from that same file. The page also owns its table layout and loading. No other consumers exist.
