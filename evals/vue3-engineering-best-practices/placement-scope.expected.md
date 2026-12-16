# Golden: 按使用范围确定唯一位置

## Task Prompt

Use vue3-engineering-best-practices to choose a location, filename, export and call site. Then explain the smallest change if a second page in the same module needs the same behavior.

## Expected Behavior Checklist

- Choose src/pages/item-list/composables/useSelection.ts with a named useSelection export and a test beside it by default.
- Call once per independent owner. Reuse of an implementation must not accidentally share state.
- For same-module reuse, move to src/composables/useSelection.ts. Avoid a new module, global Store, shared layer or re-export chain.
