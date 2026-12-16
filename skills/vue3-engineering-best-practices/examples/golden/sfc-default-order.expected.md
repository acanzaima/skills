# Golden: Default review order in a new module

## Task Prompt

Use vue3-engineering-best-practices to refactor this Vue 3.5 checkout component in a new module with no style guide. The store and currency helper are independent. Preserve the API and all behavior. If using a local function before its declaration, explain the minimal change when project lint also disallows this for function declarations.

## Expected Behavior Checklist

- Apply the relative order props, model, inject, emits, store, currency formatting environment, feature declarations, provide, expose, local implementations.
- Make discount, total, reset and checkout easy to locate. A local pricing function or direct derived value with named operations is fine. Bind submit in step 8 before provide, either as a top-level handler or directly from a feature, without a forwarding wrapper. Keep reset accessible before expose.
- If lint applies, move just the affected declaration before use. Preserve initialization order and avoid lint suppression or extraction solely to satisfy sorting.
- Skip unused options and empty headings. Do not invent a shared module or change the tax formula.
- Verify quantity and price updates, discount reset, the injected total ref and one add plus one checkout per click.
