# Golden: Pinia plugin installation

## Task Prompt

Use vue-composition-api-best-practices to fix missing persisted state at first access. The persist plugin must run on creation. Keep each app isolated.

## Expected Behavior Checklist

- Explain that explicit pinia selects the instance but pending plugins must be installed before the first store is created.
- Register the plugin, install Pinia on the app, then create the store. Check transitive first use in imported modules.
- Verify one plugin invocation per settings store, repeated access and isolation across two apps. No singleton or WithOut wrapper.
