# Golden: Assess a model migration

## Task Prompt

Use vue-composition-api-best-practices to evaluate replacing the helper with defineModel on Vue 3.5.47. Only presence of the model prop selects controlled mode, even if undefined. Uncontrolled mode uses defaultValue once and emits only change. Controlled mode waits for parent feedback and emits update and change.

## Expected Behavior Checklist

- Do not replace the helper without proving equivalence. Explain that the Vue model helper pairs the prop and listener for controlled updates.
- Check listener only, prop only, explicit undefined with a listener, paired binding, and a parent declining to write back.
- Preserve change counts, default initialization and controlled display. Avoid value !== undefined as a presence test.
