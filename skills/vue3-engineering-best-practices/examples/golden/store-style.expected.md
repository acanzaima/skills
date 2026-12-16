# Golden: Pinia 风格、实例及公开范围

## Task Prompt

Use vue3-engineering-best-practices. State the path, internal ordering and public boundary. Repeat with an established Option Store convention in editor.

## Expected Behavior Checklist

- Default to src/modules/editor/stores/useDraftStore.ts with a named Setup Store. Check app-wide id uniqueness. Dependencies, state, getters, actions, optional watchers/cleanup, return. No unnecessary watcher.
- Return all Store-owned state for Pinia. Only publish a narrow read contract through src/modules/editor/index.ts. Do not expose the Store or a mutable singleton across the boundary.
- When editor already uses Option Stores, follow state, getters, actions without migrating existing code. Verify independent app instances and the required cross-page lifetime.
