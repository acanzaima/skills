A Nuxt 4 package has this layout. Every Vue file under app/pages is scanned as a route. There is no private view convention.

```text
app/pages/dashboard.vue
app/pages/search.vue
app/components/ActionButton.vue
shared/utils/normalizeLabel.ts
server/api/search.get.ts
```

Add a SearchPanel component only for search.vue, a StatusBadge component used on both pages, and a pure formatLabel helper needed by the Vue app and the Nitro endpoint.
