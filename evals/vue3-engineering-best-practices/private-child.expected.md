# Golden: 组件私有逻辑和独立测试

## Task Prompt

Use vue3-engineering-best-practices. Give the resulting paths and minimal import changes. Then change only one condition. ItemSummary also uses useKeyboard, with its own listener lifetime. Separately, list what to check before applying these moves in a project with automatic component imports.

## Expected Behavior Checklist

- Group the picker under src/pages/item-list/components/item-picker/. Keep ItemPicker.vue and ItemPicker.spec.ts together. Import ItemPicker.vue directly from its new location and update the test import. No new index.ts.
- Within that folder keep components/PickerGrid.vue and components/GridCell.vue together. Use composables/useKeyboard.ts with useKeyboard.spec.ts beside it. Do not promote the implementation for testing.
- With the second consumer, move only the keyboard implementation and its test to src/pages/item-list/composables/. Call per owner, check separate cleanup, and leave both child components private.
- For automatic imports, check the configured scan scope, generated names, type declarations and collisions before changing paths.
