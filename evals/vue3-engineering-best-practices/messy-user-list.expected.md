# Golden Example: Messy User List

Use `messy-user-list.input.vue` to check whether this skill guides an agent toward the intended Vue 3 Composition API style.

## Task Prompt

```text
Use vue3-engineering-best-practices, refactor this Vue SFC. The team already uses local useXxx feature grouping and top-level props/emits/store declarations. Preserve public behavior and request count; report correctness fixes separately.
```

## Expected Behavior Checklist

- Preserve `<script setup lang="ts">` and keep the template behavior equivalent.
- Add `defineOptions({ name: 'UserList' })` only if the project requires a stable component name; filename inference is acceptable and should not be treated as a defect.
- Order top-level declarations as component options, props, emits, store, environment dependencies, feature calls and coordination, then feature implementations.
- Keep `defineProps` before `defineEmits`; do not leave props/emits mixed into feature logic.
- Group user loading state and actions into a `useUserList()` feature function.
- Group pagination state and actions into a `usePagination()` feature function.
- Group selection state and `emit('select', id)` behavior into a `useSelection()` feature function. Bind its returned action directly in step 8.
- Derive `canCreate` inside the responsible feature in step 11 and return it for destructuring in step 8. Avoid a top-level computed or a separate function just for the expression. If the project provides an environment capability such as `usePermission()`, obtain it in step 7.
- Add a short purpose comment above each feature call and a responsibility comment above each local implementation. Follow the calls to find the implementations in matching order. Independent features and handlers may appear in either order.
- Show pagination and list coordination in step 8. Keep the bodies of search and nextPage above the local feature implementations. Preserve the existing Store import convention.
- Use `try/finally` so `loading` resets if `fetchUsers()` throws.
- Keep the lazy `orgId` watcher and the single mount-time load, or prove equivalent timing. The lazy watcher does not duplicate the mount request. An immediate watcher would also run during SSR.
- `props.pageSize ?? 20` changes behavior for `0`; either treat it as a defect fix and say so, or keep `||` for a pure refactor.
- Do not introduce `useXxxStoreWithOut()` when the project has no such convention. The reason is not “the file is a component”; it is that this component already has setup context and an explicit pinia would be enough.
- Keep page-private logic local. If independent testing warrants a file, prefer the page’s composables directory.
- Do not add an event bus for parent-child selection; keep `defineEmits`.
- Preserve request count: exactly one initial load, and one reload per search/page change.
- Protect data, error and loading from stale requests; dispose must invalidate in-flight work. Treat this as an explicit bug fix, not merely formatting.
- Repeat without the team convention. The same relative order still applies to this multi-feature component. Skip unused steps.

## Acceptable Variations

- Keep local feature implementations at the bottom, or extract when there is a concrete reuse or independent testing benefit.
- Domain-specific feature names may differ. Preserve one load on mount, search, page change and org change, including page resets.
