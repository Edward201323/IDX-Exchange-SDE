# Week 9 performance checkpoint

The read-only report in [week-9-query-plan.json](week-9-query-plan.json) captures all six supported filters on the existing database. Reproduce it from the repository root with `node backend/scripts/explain.js`. It runs EXPLAIN and EXPLAIN ANALYZE, reads index definitions/counts, and writes that report; it does not change data or indexes.

```sql
SELECT * FROM rets_property
WHERE LOWER(TRIM(L_City)) = 'irvine'
  AND L_Zip = '92618'
  AND L_SystemPrice >= 300000
  AND L_SystemPrice <= 2000000
  AND L_Keyword2 >= 3
  AND LM_Dec_3 >= 2
ORDER BY id ASC LIMIT 20;
```

The script uses the same query builder and parameter bindings as the API. The SQL above is a readable equivalent.

## Reading the plan

These column meanings follow the [MySQL 8 EXPLAIN documentation](https://dev.mysql.com/doc/refman/8.0/en/explain-output.html).

| Column | Meaning | Captured six-filter plan |
| --- | --- | --- |
| `id` | SELECT identifier | `1` |
| `select_type` | Kind of SELECT | `SIMPLE`, without a subquery or union |
| `table` | Table read | `rets_property` |
| `partitions` | Partitions accessed | `null`, nonpartitioned |
| `type` | Access method | `ref`, equality lookup through an index |
| `possible_keys` | Candidate indexes | ZIP, price, beds, baths, normalized city/price |
| `key` | Chosen index | `idx_L_Zip` |
| `key_len` | Bytes of key used | `83`; not a row count |
| `ref` | Values compared against the index | `const`, the ZIP parameter |
| `rows` | Estimated rows examined | `269`; an estimate, not returned rows |
| `filtered` | Estimated percentage surviving remaining conditions | About `1.25%` |
| `Extra` | Additional work | `Using where`, remaining filters evaluated |

The page and count queries both select the existing ZIP index. The actual page execution examined 42 indexed rows to find 20 matches, stopping at the limit. EXPLAIN ANALYZE recorded about 9.92 ms for this execution. Its estimate of about 3.36 output rows is imperfect; actual execution is the better evidence. The count query cannot stop after 20 matches.

## Composite index evidence

The existing migration in `backend/scripts/indexes.js` already creates `idx_search_city_price` on `(LOWER(TRIM(L_City)), L_SystemPrice)`. Equality on the normalized city narrows the range before the price constraint. This also matches the query expression used for inconsistent casing and whitespace.

The [original October 11 benchmark](query-performance-2026-10-11T18-10-48-022Z.json), for Irvine + minimum price 300,000 + 3 beds, recorded:

| Evidence | Before indexes | After indexes |
| --- | --- | --- |
| Count access | `ALL` table scan; no chosen index | `range` using `idx_search_city_price` |
| Count estimated rows | 34,545 | 723 |
| Matching properties | 548 | 548 |
| Median count + page duration | 432.044 ms | 3.809 ms |

These are historical measurements from the actual index addition, not new November before/after results. They include client overhead and cache effects. The current six-filter plan appropriately chooses a different, more selective ZIP index. No redundant composite index was added solely to make this checkpoint look new. The existing `db:benchmark` script can remeasure the workload, but on an already-indexed database its “before” phase is also indexed.

## Application performance and recovery

- Express already logs timestamp, method, URL, status, and `durationMs` after each response.
- Listings, details, and open-house requests support cancellation, preventing stale UI updates after navigation.
- The gallery and cards lazily load thumbnails/listing photos. The map iframe loads lazily.
- Favorites store only card fields instead of full MLS rows.
- A tested error boundary catches render failures and offers recovery; asynchronous fetch errors remain handled at the page level.
- The production build has no warnings. Tested Chrome flows have no React/browser warnings or uncaught JavaScript exceptions (rechecked 2026-12-06, after giving duplicated MLS rows unique React keys). CRA's development server still emits upstream webpack middleware deprecations in its terminal.
