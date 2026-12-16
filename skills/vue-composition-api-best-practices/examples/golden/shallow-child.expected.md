# Golden: Shallow ref passed to a child

## Task Prompt

Use vue-composition-api-best-practices to fix the stale Summary display with the existing row prop. Summary renders only row.count and receives no other inputs. Preserve shallow storage.

## Expected Behavior Checklist

- Explain why triggering the parent effect may leave the child with the same plain object reference.
- Replace the root row with a new object preserving other fields. Avoid forced remounts or a broad deep watcher.
- Verify both button text and child text across successive clicks with a real parent and child.
