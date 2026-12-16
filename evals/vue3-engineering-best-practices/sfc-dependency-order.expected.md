# Golden: Initialization before an eager dependency

## Task Prompt

Use vue3-engineering-best-practices to refactor this short SFC for readability. The external useRows runs its getter synchronously in setup and automatically reloads on input changes.

## Expected Behavior Checklist

- Apply the regular order because the component coordinates pagination and automatic requests, even in a short file.
- Move props to the top. Both page and useRows belong to step 8. Keep page before the eager getter even when useRows is imported. Do not report a step 7 exception.
- Expose refresh after initialization. No deferral to mount, duplicate watcher, empty wrapper or extra manual request.
- Check page 1 at setup and one request per page or org change.
