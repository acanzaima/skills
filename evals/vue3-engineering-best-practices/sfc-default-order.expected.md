# Golden: Default review order in a new module

## Task Prompt

Use vue3-engineering-best-practices to refactor this Vue 3.5 checkout component in a new module with no style guide. The store and currency helper are independent. Preserve the API and all behavior. If using a local function before its declaration, explain the minimal change when project lint also disallows this for function declarations.

## Expected Behavior Checklist

- Apply the relative order props, emits, model, inject, store, currency formatting environment, feature declarations, provide, expose, local implementations.
- Keep discount, the total computed and reset together inside the local pricing or checkout feature. Define submit inside its owning feature. Destructure the necessary members in step 8 before provide and expose. Bind returned actions directly, without forwarding wrappers.
- Give each feature call and local implementation a short comment. A reviewer can trace total and submit from their step 8 bindings to the responsible functions in step 11. Semantic names may vary.
- If lint applies, move just the affected declaration before use. Preserve initialization order and avoid lint suppression or extraction solely to satisfy sorting.
- Skip unused options and empty headings. Do not invent a shared module or change the tax formula.
- Verify quantity and price updates, discount reset, the injected total ref and one add plus one checkout per click.
