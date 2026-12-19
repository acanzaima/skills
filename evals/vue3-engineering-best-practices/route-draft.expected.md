# Golden: 复用路由、草稿归属与提交时序

## Task Prompt

Use vue3-engineering-best-practices to plan the files and page coordination. Explain how to protect edits and verify request timing, including a rejected save and cancelled navigation.

## Expected Behavior Checklist

- Keep the API in src/api/items.ts. Extract src/pages/item-edit/composables/useDraft.ts and its adjacent test. Call once from the page in step 8. Both panels use that owner. No second writable source, new Store or global access to page state.
- Read the route in step 7. Coordinate update and leave protection in step 8. Only a change of record or actual leave prompts. Preserve the draft if navigation is cancelled at any point. Do not reset or fetch twice from a guard and a watcher.
- Compare against a separate baseline. A successful save advances it to the canonical item or the submitted snapshot. Newer edits survive and remain dirty. A failed current save retains edits, exposes the error and permits retry.
- Test duplicate clicks, a tab change, a rejected switch and an accepted switch. Neither old success nor failure nor finally may overwrite the new record or unlock a newer save. Check disposal and per-page isolation.
