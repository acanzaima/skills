# Golden: 首个独立模块与懒加载

## Task Prompt

Use vue3-engineering-best-practices. Plan an incremental addition with exact paths and import directions. Keep the original route and lazy loading intact. Trace one request from the current app to the resource API. Show the difference if both modules were designed from scratch.

## Expected Behavior Checklist

- Preserve src/pages/item-list/ and src/api/items.ts. Expose fetchItems through src/public.ts. No client imports a private path across the module boundary.
- Use src/modules/preview/pages/preview/PreviewPage.vue, lazy import it in that module’s routes.ts and export previewRoutes via its index.ts. Merge routes in src/app/router.ts without a static page import or a direct deep import of the new page.
- Place the generic factory at src/shared/services/createHttpClient.ts. Bind the router callback during app assembly. Pass the client explicitly or provide it per app and inject it in setup before calling fetchItems. No reverse import from shared or runtime injection inside the API. Check request isolation, the import graph and real lazy loading.
- For greenfield, use src/modules/items/ and src/modules/preview/ as peers with their own index.ts public entries. Do not include this migration in the incremental change.
