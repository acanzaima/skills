# Golden: 文件路由与 Nuxt 共享目录

## Task Prompt

Use vue3-engineering-best-practices. Place the three additions and state what must stay out of route discovery and the shared runtime.

## Expected Behavior Checklist

- Keep the two route entries. Put the private UI in app/views/search/components/SearchPanel.vue and import it explicitly. Verify no new route was generated.
- Place the shared Vue component at app/components/StatusBadge.vue. Do not put Vue UI under root shared/ or create src/modules/.
- Use shared/utils/formatLabel.ts for the helper with no Vue or Nitro imports. Check resolution in both consumers.
