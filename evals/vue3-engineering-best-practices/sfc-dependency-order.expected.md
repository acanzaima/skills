# Golden: Initialization before an eager dependency

## Task Prompt

Use vue3-engineering-best-practices to refactor this short SFC for readability. The external useRows runs its getter synchronously in setup and automatically reloads on input changes.

## Expected Behavior Checklist

- Apply the regular order because the component coordinates pagination and automatic requests, even in a short file.
- Move props to the top. In step 8 obtain page and the next-page action from a local pagination feature before calling the imported useRows with its eager getter. Keep the ref and the increment inside the step 11 implementation. Bind the action directly. Do not report a step 7 exception.
- Include a short comment above both calls and above the local pagination implementation. Only pagination needs a local implementation.
- Expose refresh after initialization. No deferral to mount, duplicate watcher, empty wrapper or extra manual request.
- Check page 1 at setup and one request per page or org change.
