# Week 12 — Final Demo & Presentation Plan

A 15-minute technical presentation in the structure the guide requires: live demo (5 min), architecture deep dive (5 min), code walkthrough (5 min).

## Before presenting — action required (cannot be automated)

1. **Message the Team Lead for fresh `rets_property` and `rets_openhouse` tables.** Photo URLs (especially for sold properties) expire, so stale tables mean broken images during the demo.
2. Re-import with `scripts/import-db.sh`, re-run `npm run db:indexes`, and spot-check that listing photos load.
3. Confirm `frontend/.env` has a working `REACT_APP_GOOGLE_MAPS_API_KEY` and `backend/.env` has `ANTHROPIC_API_KEY` (for the natural-language search demo).

## 1. Live demo (5 minutes)

Flow, in order:

1. **Search** — type "Irvine" in the city filter, Search. Point out the result count and "Showing X–Y of Z".
2. **Sort** — switch to "Price: low to high", then paginate; note the sort survives the page change, then change a filter and note it resets to page 1 and default order.
3. **Paginate** — jump a few pages; call out the ellipsis logic and scroll-to-top.
4. **Detail page** — click a card; show price/stats/description, the photo gallery (thumbnails → lightbox → arrow keys → Escape), the embedded map, Get Directions, and the open house schedule with remarks.
5. **Favorites** — heart a couple of listings, open Favorites, refresh the browser to show persistence, unfavorite one.
6. **Open house calendar** — open the calendar page, move between months, use "+N more" on a busy day to open its paged day list, click an event through to its property.
7. **Natural language search** — type "3 bed 2 bath in Irvine under $900k". Show the interpreted-filters line, then a vague query ("somewhere nice") to show the graceful no-filters message. Show a recent-search chip re-running a query.
8. **Error handling** — stop the backend (`Ctrl+C` on the Express process) mid-demo, trigger a search, show the friendly error + retry; restart and retry succeeds.

## 2. Architecture deep dive (5 minutes)

- Draw the flow: **React (3000) → CRA proxy → Express (5000) → MySQL in Docker (3306)**. React never talks to MySQL directly.
- **Technical decision to defend:** dynamic WHERE-clause building with paired condition/value arrays (`backend/src/search.js`). Every condition pushes exactly one placeholder value, so parameters can never misalign — this is also where the "minPrice + beds count is wrong" debug challenge lives. Contrast with string concatenation and explain SQL injection.
- **Second decision:** the natural-language search validates every field Claude returns before it reaches the query builder (never trust model output), and reuses the exact same `parseSearch`/`buildWhere` path as the regular search.
- **A bug and how it was debugged:** the stale-response flash on Clear→Search (request IDs + AbortController in `ListingsPage`), or the duplicated last page number in pagination (reproduced with a failing test first).

## 3. Code walkthrough (5 minutes)

- Most complex code: `buildWhere`/`buildOrderBy` in `backend/src/search.js`, or the pagination page-number generation with ellipsis.
- Test suite tour: backend (Jest + Supertest, mocked pool, plus MySQL-gated integration suites) and frontend (RTL with mocked fetch); show the coverage report and the natural-search test that proves null/garbage model output never reaches SQL.
- "With more time": TypeScript, server-side photo URL validation, cursor pagination instead of OFFSET for deep pages, deployment (see `docs/deployment.md`).

## Rubric self-check

| Category | Where we score it |
| --- | --- |
| Functionality (25%) | All weeks 1–9 features + all four advanced options (sorting, favorites, calendar, NL search); edge cases (null photos, missing coords, invalid IDs) handled |
| Code quality (20%) | Linted, no dead code, PropTypes, organized `api/ components/ pages/ hooks/ utils/` |
| Testing (20%) | 70%+ coverage targets; edge-case tests incl. debug-challenge regressions |
| Architecture (15%) | Strict React→API→DB layering, REST conventions, parameterized SQL, injected db for testability |
| Problem solving (10%) | Debug challenges documented above with root causes |
| Documentation (10%) | README (setup, API reference, schema), `docs/week-9-performance.md`, this plan |

## Interview-prep answers (bullet form)

- **"Irvine" search path:** controlled input → submit → `searchFor` bumps request id, aborts in-flight fetch → `fetchProperties({city, limit, offset})` → CRA proxy → Express validates via `parseSearch` → `buildWhere` emits `LOWER(TRIM(L_City)) = ?` → pool runs COUNT + page queries → JSON `{total, limit, offset, results}` → state update renders cards.
- **Parameterized queries:** values travel separately from SQL text, so `'; DROP TABLE--` is just data. Without them, any filter becomes an injection vector.
- **EXPLAIN findings:** see `docs/week-9-performance.md` — count query went from a 34.5k-row full scan to a 723-row range scan on `idx_search_city_price`; median latency 432ms → 3.8ms.
- **Why filters reset the page:** page N of the old result set has no meaning against a new WHERE clause; state lives together in `{filters, currentPage}` so one `setSearch` keeps them consistent.
- **10,000 concurrent users:** read replicas + connection pool sizing, Redis cache for hot searches, cursor pagination, CDN for photos, rate limiting, horizontal Express scaling behind a load balancer, move COUNT(*) to an approximate/cached count.
