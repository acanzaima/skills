# Golden Example: Reactivity And Cleanup

Use `reactivity-cleanup.input.vue` to check whether this skill guides an agent away from common reactivity and side-effect pitfalls.

## Task Prompt

```text
Use vue3-engineering-best-practices to refactor the SFC. Preserve mount timing, fix the initial disabled state, and clean up side effects. The host supplies UserProfile.
```

## Expected Behavior Checklist

- Derive the component from `enabled` inside the responsible display feature with a computed, or use an equivalent shallow reference with correct initialization. Verify initial false and later toggles.
- Show the feature calls in step 8 and put local implementations in step 11. Include a one-line comment above each call and local implementation. Keep each feature's private effects and cleanup together.
- Remove the fetch from `computed`. The unused computed is lazy and the watcher is not immediate. The input has one mount request under stable props.
- Preserve one mount-only initial request and one per userId change. An immediate watcher in setup changes SSR behavior.
- Use `try/finally` so `loading` resets when requests fail.
- Cancel stale user requests with `AbortController` and watcher cleanup; only the latest request may set `user` and `loading`.
- Clean up the `resize` listener with `onScopeDispose` or `onUnmounted`, or use a composable helper that handles cleanup.
- Keep `props.userId` and `props.enabled` reactive. Do not do `const { userId } = props`; on Vue 3.5+ directly destructuring `defineProps()` is acceptable.
- Check HTTP failures, late completion after unmount, and a fetcher ignoring cancellation. Avoid reading window in SSR setup. Use a removable listener with stable identity.

## Acceptable Variations

- The resize logic may be extracted into a `useWindowSize()` composable near the page or in an existing shared directory if multiple unrelated modules use it.
- Vue 3.5+ output may use `onWatcherCleanup()`; Vue 3.0+ output may use the `onCleanup` callback parameter.
