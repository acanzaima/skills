# Golden: 按使用范围确定唯一位置

## Task Prompt

Use vue3-engineering-best-practices to choose the paths, imports, export and call sites. Compare two independent changes to the baseline. First, both children must display and update one selection. Second, a new page in this module directly uses the same logic with independent state.

## Expected Behavior Checklist

- Choose src/pages/item-list/composables/useSelection.ts with a named useSelection export and useSelection.spec.ts beside it.
- Both children import ../composables/useSelection and call once per instance in step 8. An edit in one leaves the other unchanged.
- For one selection, keep the same tested file. Only ItemListPage.vue imports ./composables/useSelection and calls it once. Pass the result down and report changes up. Check one update per action and isolation between page instances.
- For the extra page, move the implementation and test to src/composables/. Keep the two original owners and add the new one. Avoid a module, global Store, shared layer or re-export chain.
