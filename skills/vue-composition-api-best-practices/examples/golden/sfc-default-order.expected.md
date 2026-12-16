# Golden: Default review order in a new module

## Task Prompt

Use vue-composition-api-best-practices to refactor this Vue 3.5 checkout component in a new module with no style guide. The store and currency helper are independent. Preserve the API and all behavior.

## Expected Behavior Checklist

- Apply the relative order props, model, inject, emits, store, external currency helper, feature declarations, provide, expose, local implementations.
- Make discount, total, reset and checkout easy to locate. A local pricing function or direct derived value with named operations is fine. Keep reset accessible before expose.
- Skip unused options and empty headings. Do not invent a shared module or change the tax formula.
- Verify quantity and price updates, discount reset, the injected total ref and one add plus one checkout per click.
