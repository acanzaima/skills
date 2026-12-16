A single-module project already uses a query cache. No folder convention for API or query hooks exists.

```text
src/pages/reports/
├── ReportsPage.vue
└── components/ReportList.vue
```

Only the page entry reads reports. The query needs no independent tests. fetchReports performs one HTTP call, validates its DTO and maps the result. Its cache key has no other consumer. ReportList receives plain props.
