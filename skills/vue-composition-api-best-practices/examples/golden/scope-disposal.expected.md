# Golden: Owner of a nested watcher

## Task Prompt

Use vue-composition-api-best-practices to prevent notifications from reaching old rooms. Preserve the existing return type, no initial send and no send for a room-only change. Called synchronously in an active effect scope.

## Expected Behavior Checklist

- Register each inner stop with the outer watcher cleanup or use a single text watcher reading the current room if equivalent for batching.
- Do not rely on subsequent watcher callbacks automatically inheriting the original scope. Preserve the returned ref.
- Verify a text edit in A, a switch to B, an edit in B and an edit after owner disposal. Specify same-tick behavior if changing scheduling.
