# Golden: 组件私有逻辑和独立测试

## Task Prompt

Use vue3-engineering-best-practices. Give the resulting paths and minimal import changes. Compare two independent changes to the baseline. First, ItemSummary also uses useKeyboard with its own listener lifetime. Second, a different page uses the entire ItemPicker and none of its private files directly. Separately, list what to check before these moves with automatic component imports.

## Expected Behavior Checklist

- Group the picker under src/pages/item-list/components/item-picker/. Keep ItemPicker.vue and ItemPicker.spec.ts together. Import ItemPicker.vue directly from its new location and update the test import. No new index.ts.
- Within that folder keep components/PickerGrid.vue and components/GridCell.vue together. Use composables/useKeyboard.ts with useKeyboard.spec.ts beside it. Do not promote the implementation for testing.
- With the second consumer, move only the keyboard implementation and its test to src/pages/item-list/composables/. Call per owner, check separate cleanup, and leave both child components private.
- With the second page, move the whole picker group to src/components/item-picker/ and update the page imports. Preserve private relative imports and tests inside that group. No src/composables/useKeyboard.ts or public barrel.
- For automatic imports, check the configured scan scope, generated names, type declarations and collisions before changing paths.
