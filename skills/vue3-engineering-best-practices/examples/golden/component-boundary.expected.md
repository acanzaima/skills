# Golden: 组件私有实现与共享状态

## Task Prompt

Use vue3-engineering-best-practices to define the component and state boundaries with paths and a verification plan.

## Expected Behavior Checklist

- Keep one selected ID in the common parent. Pass values down and report changes by a typed event.
- Keep the keyboard resources and cleanup in the owning child. Put private children under the page’s components directory.
- Check one update per action, both displays, and no active listeners after unmount. Avoid a global Store, bus or duplicated writable state.
