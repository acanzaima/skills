# Golden: 现行导入与混合历史目录

## Task Prompt

Use vue3-engineering-best-practices. Choose exact paths, imports and ownership for this incremental change. Preserve existing entry points.

## Expected Behavior Checklist

- Add src/modules/items/hooks/useFilter.ts with a named useFilter export. Use ../../hooks/useFilter from both views. Explain why the live imports win over the unused file and other module.
- Keep updateItem in src/api/items.ts alongside fetchItems. Reuse that contract without a second API directory or forwarding service.
- Call once per view. No moves, unrelated cleanup, new public entry, Store or shared layer.
