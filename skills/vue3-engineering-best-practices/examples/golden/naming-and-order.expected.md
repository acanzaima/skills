# Golden: 同一职责的命名和文件内部顺序

## Task Prompt

Use vue3-engineering-best-practices to give exact file paths, main exports, order of declarations and import boundaries for these additions.

## Expected Behavior Checklist

- Use src/modules/items/composables/useFilter.ts and src/modules/items/utils/normalizeLabel.ts. Keep each named export aligned with its filename.
- Keep per-call state inside useFilter. Put dependencies and source state before their consumers, with a small returned interface.
- Use local imports inside the module. Do not create shared files, a public barrel or a service layer for internal reuse alone.
