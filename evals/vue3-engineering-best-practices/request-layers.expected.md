# Golden: 单页 API、查询缓存与独立操作

## Task Prompt

Use vue3-engineering-best-practices. Give the minimum paths, primary exports and state owners. Consider two independent changes to the baseline. First, the page query now needs its own unit test. Second, the page needs an independently callable exportReports operation that coordinates two endpoints and retries the second step only.

## Expected Behavior Checklist

- Keep fetchReports, its DTO and transport conversion in src/api/reports.ts in all variants. No single-request forwarding service.
- Keep the query and private key in a local reports feature in ReportsPage.vue by default. Call the feature in step 8 and configure the query library inside its step 11 implementation. The cache owns the result. No duplicate Store or extra query library.
- Only the independent test requires extracting src/pages/reports/composables/useReportsQuery.ts. Move the private key with it, keep the test adjacent and leave the call in step 8.
- Only the second variant needs src/pages/reports/services/exportReports.ts. Keep the HTTP protocol in the API and view feedback in the caller. A retry must not repeat the completed first operation.
