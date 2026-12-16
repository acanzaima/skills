# Golden: Review without editing

## Task Prompt

Use vue-composition-api-best-practices to review this component only. The module has no special ordering rules. Report actionable findings and verification steps.

## Expected Behavior Checklist

- Do not edit files or supply a full rewrite. Report the resize leak first with a specific location and the same callback for removal.
- Separately identify the scattered public API and give actionable positions for props and emits before the store. Group measurement setup and cleanup.
- Check mount and unmount cycles and event payload. Do not invent a duplicate load, SSR setup access to window or missing mandatory component name.
