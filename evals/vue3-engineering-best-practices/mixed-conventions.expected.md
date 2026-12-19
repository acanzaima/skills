# Golden: 现行导入与混合历史目录

## Task Prompt

Use vue3-engineering-best-practices. Choose exact paths, imports and ownership for this incremental change. Preserve existing entry points. Then consider a tie. The two module directories are named hooks/ and logic/. Both target views import equivalent live examples from both directories. No other evidence distinguishes those directories.

## Expected Behavior Checklist

- Add src/modules/items/hooks/useFilter.ts with a named useFilter export. Use ../../hooks/useFilter from list and detail. Their shared precedent takes priority over the unrelated settings view, deprecated file and other module.
- Keep updateItem in src/api/items.ts alongside fetchItems. Reuse that contract without a second API directory or forwarding service.
- Call once per view. No moves, unrelated cleanup, new public entry, Store or shared layer.
- In the tie, the package's composables/ convention matches neither live candidate. Choose hooks/ by repository-relative path order only as a last resort. Explain the local choice without declaring a project-wide standard or creating a third directory.
