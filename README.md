# IDX Exchange — Property Search Application

A Zillow/Redfin-style property search experience backed by real MLS data: a searchable, filterable, sortable listings grid with pagination; property detail pages with photo galleries, an embedded map, and open house schedules; persistent favorites; an open house calendar; and a Claude-powered natural language search. Built for the IDX Exchange SDE internship (all 12 weeks, including every Week 9 advanced option and the bonus material).

![Listings page with filters, sort control, and the property grid](docs/screenshots/listings.jpg)

![Property detail page with the photo gallery, property facts, and embedded map](docs/screenshots/property-detail.jpg)

## Tech stack

| Layer | Technology | Version |
| --- | --- | --- |
| Frontend | React (Create React App), React Router | React ^18.3.1, react-router-dom ^6.30.6, react-scripts 5.0.1 |
| Backend | Node.js + Express | Node ≥22 (tested on v22.23.2), Express ^5.3.0 |
| Database | MySQL 8 in Docker | mysql2 ^3.24.5 driver |
| AI | Anthropic Claude API | @anthropic-ai/sdk ^1.15.0, model `claude-sonnet-5` |
| Testing | Jest, Supertest, React Testing Library | backend 182 tests, frontend 150 tests |

Data flow: **React (port 3000) → CRA dev proxy → Express API (port 5000) → MySQL (port 3306)**. React never connects to MySQL directly.

## Local setup (fresh machine)

Prerequisites: Node.js 22+ and npm, Docker Desktop, Git.

1. **Clone and install**
   ```bash
   git clone <repo-url> && cd IDX-Exchange-SDE
   npm ci --prefix backend
   npm ci --prefix frontend
   ```
2. **Get the data** — download `rets_property.sql` and `rets_openhouse.sql` from the company FTP (see the internship guide for credentials) into `sql/`. The dumps are gitignored.
3. **Start MySQL and import**
   ```bash
   ./scripts/setup-db.sh      # starts the idx-mysql-local Docker container with a `rets` database
   ./scripts/import-db.sh     # imports both SQL files
   npm run db:indexes --prefix backend   # creates the search indexes
   ```
4. **Configure the backend** — copy `backend/.env.example` to `backend/.env` and fill in the MySQL credentials. Optional: add `ANTHROPIC_API_KEY` (from console.anthropic.com) to enable natural language search, and `ANTHROPIC_MODEL` to override the default `claude-sonnet-5`.
5. **Configure the frontend** — copy `frontend/.env.example` to `frontend/.env` and set `REACT_APP_GOOGLE_MAPS_API_KEY` (Maps Embed API key restricted to `http://localhost:3000/*`). Without it the detail page shows a map fallback instead of the embed.
6. **Run**
   ```bash
   npm run dev --prefix backend     # Express on http://localhost:5000
   npm start --prefix frontend      # React on http://localhost:3000
   ```
7. **Verify** — `curl http://127.0.0.1:5000/api/health` should return `{"status":"ok","database":"connected"}`.

Tests and lint:

```bash
npm test --prefix backend                      # unit tests (DB mocked)
RUN_MYSQL_TESTS=1 npm test --prefix backend    # plus live MySQL integration tests
CI=true npm test --prefix frontend
npm run lint --prefix backend && npm run lint --prefix frontend
```

## API reference

All endpoints return JSON. Validation failures return `400 {"error": "<reason>"}`; unknown listings return `404`; database failures return a generic `500`.

### `GET /api/health`
```json
{ "status": "ok", "database": "connected" }
```
Returns 500 `{"status":"error","database":"disconnected"}` when MySQL is unreachable (the server does not crash).

### `GET /api/properties`
Paginated, filterable, sortable search.

| Param | Type | Notes |
| --- | --- | --- |
| `city` | string | Case/whitespace-insensitive (`LOWER(TRIM(L_City))`) |
| `zipcode` | string | 5-digit ZIP or ZIP+4 |
| `minPrice`, `maxPrice` | number | `minPrice` must not exceed `maxPrice` |
| `beds`, `baths` | number | Minimums (`>=`) |
| `minYearBuilt`, `maxYearBuilt` | integer | Range on `YearBuilt` |
| `sortBy` | enum | `price`, `date`, `sqft`, `beds` (whitelisted to real columns; anything else is 400) |
| `sortOrder` | enum | `asc` (default) or `desc`; requires `sortBy` |
| `limit` | integer | 1–100, default 20 |
| `offset` | integer | default 0 |

```
GET /api/properties?city=Irvine&minPrice=300000&beds=3&sortBy=price&sortOrder=asc&limit=20&offset=0
→ { "total": 723, "limit": 20, "offset": 0, "results": [ { "L_ListingID": "...", "L_Address": "...", ... } ] }
```

### `GET /api/properties/:id`
Full property row for a listing ID, or `404 {"error":"Property not found"}`. Malformed IDs (not 1–255 of `[A-Za-z0-9_-]`) return 400.

### `GET /api/properties/:id/openhouses`
Array of the listing's open house events ordered by date and start time (empty array is a valid result). 404 if the listing doesn't exist.

### `GET /api/openhouses?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
Open house events across all listings in the inclusive range (max 62 days), each joined with the listing's address/city/state/price for display. Dates are validated as real calendar dates; `startDate` after `endDate` is a 400; a range with no events returns `[]`. Each event is returned once, even for the few listings the export stores twice.

```
GET /api/openhouses?startDate=2026-12-01&endDate=2026-12-31
→ [ { "id": 1, "L_ListingID": "1148527666", "OpenHouseDate": "2026-12-10", "OH_StartTime": "17:00:00", "OH_EndTime": "19:00:00", "all_data": "{...}", "L_Address": "...", ... } ]
```

### `POST /api/search/natural`
Claude-powered natural language search. Body: `{ "query": "3 bed 2 bath in Irvine under $900k" }` (non-empty, ≤500 chars).

The backend sends the query to the Claude API with a system prompt + JSON-schema structured output, then treats the extraction as **untrusted input**: nulls and garbage are stripped, the city is trim+lowercased to match the DB comparison, inverted ranges are dropped, and the surviving values are re-validated through the exact same `parseSearch`/`buildWhere` path as `GET /api/properties` before any SQL runs.

```json
{ "total": 87, "limit": 20, "offset": 0, "results": [ ... ],
  "interpreted": { "city": "irvine", "beds": 3, "baths": 2, "maxPrice": 900000 } }
```

- Nothing extractable → `200` with empty results and a helpful `message` (never a 500).
- `ANTHROPIC_API_KEY` missing or an Anthropic API error (rate limit, timeout, bad key) → `503` with a user-friendly message.
- Malformed JSON body → `400`; body over 10 KB → `413`.
- Model: `claude-sonnet-5` by default (the guide's `claude-sonnet-4-20250514` was retired in June 2026), overridable via `ANTHROPIC_MODEL`.

## Database schema

Two tables imported from legacy RETS MLS dumps (~55,000 properties, ~13,000 open houses). Column names follow the old RETS convention, **not** standard MLS/RESO names.

**`rets_property`** — one row per listing. Key columns: `L_ListingID` (string listing ID; the public identifier), `L_Address`, `L_City` (inconsistent casing in the data), `L_State`, `L_Zip`, `L_SystemPrice` (price; may be null/zero), `L_Keyword2` (beds), `LM_Dec_3` (baths), `LM_Int2_3` (sqft), `L_Photos` (JSON array of URLs as a string; sometimes null/empty/malformed), `LMD_MP_Latitude`/`LMD_MP_Longitude` (may be missing/zero), `L_Remarks`, `YearBuilt`, `LotSizeAcres`, `ListingContractDate` (date listed). Indexes: per-column filter indexes plus the composite `idx_search_city_price` on `(LOWER(TRIM(L_City)), L_SystemPrice)` — see [docs/week-9-performance.md](docs/week-9-performance.md).

**`rets_openhouse`** — open house events. `L_ListingID` references the listing (no foreign key constraint; some events have no matching property row), `OpenHouseDate`, `OH_StartTime`, `OH_EndTime`, and `all_data` — a JSON blob containing `OpenHouseRemarks` and other fields, parsed defensively in the frontend.

## Frontend structure

```
frontend/src/
├── api/          client.js (fetch wrappers, cancellation, error normalization)
├── components/   PropertyCard, PropertyFilters (filter drawer), SortControls, Pagination,
│                 SearchMap (Leaflet price pins), PropertyImageCarousel,
│                 PropertyImageGallery, PropertyMap, OpenHouseSchedule,
│                 MlsNotice, FadeImage, SiteHeader, ErrorBoundary
├── pages/        ListingsPage (search: description box, filters, list and map),
│                 PropertyDetailPage, FavoritesPage, OpenHouseCalendarPage
├── hooks/        useFavorites (saved homes in localStorage), useSearchMemory,
│                 useRecentSearches
└── utils/        property.js (photo parsing, formatting, filter labels),
                  transition.js (View Transitions helper)
```

Routes: `/` search (plain-language box, filters, list and map), `/property/:id` detail, `/favorites` saved homes, `/openhouses` calendar. `/search/natural` redirects to `/`.

## Known issues & future improvements

- **Data quality (inherited, handled defensively):** `L_Photos` is not always valid JSON; prices/beds/baths can be null; lat/lng can be missing (map renders conditionally); city casing is inconsistent (all queries normalize); `OpenHouseRemarks` lives inside the `all_data` JSON blob; photo URLs expire over time — request fresh tables before the final presentation (see [docs/week-12-presentation.md](docs/week-12-presentation.md)). Checked on 2026-12-06 against the current tables: every listing's first photo still loads, but for most recent listings the remaining gallery photos already return 404 and fall back to the "Photo unavailable" placeholder.
- The CRA dev server prints upstream webpack middleware deprecation notices; they don't affect the production build. `npm audit` reports findings in CRA's dependency tree; remediation is upstream.
- Deep pagination uses `LIMIT/OFFSET`; cursor pagination would scale better.
- The search map shows only the homes on the current page of results. It cannot search by map area yet; that needs a bounding-box filter in `GET /api/properties`.
- Natural language search was verified against the live Claude API on 2026-12-10 with the default `claude-sonnet-5`. The frontend uses the filters Claude returns to run the normal search, so the results sort and paginate; each description costs one Claude API call.
- Frontend statement coverage is about 82%: `SearchMap.js` and `utils/transition.js` need a real browser (Leaflet, View Transitions) and are not covered by the Jest tests.
- Open houses: about 10% of the events reference listings that are not in `rets_property`. The calendar still shows them as "Address unavailable", and opening one leads to the "Property not found" page. The dump's open houses cluster around its export date (13,000+ in one month, 6,000+ on one day), so the calendar previews three events per day and pages the rest in a day list; `GET /api/openhouses` still returns every event in the range with its full `all_data` blob (about 24 MB for that month), which a deployed version should trim.
- Deployment is documented but not performed — see [docs/deployment.md](docs/deployment.md).

## More documentation

- [docs/week-9-performance.md](docs/week-9-performance.md) — EXPLAIN walkthrough, index evidence, before/after benchmarks
- [docs/week-12-presentation.md](docs/week-12-presentation.md) — final demo script, rubric self-check, interview prep
- [docs/deployment.md](docs/deployment.md) — optional deployment runbook (Appendix B)
- [docs/progress-history.md](docs/progress-history.md) — dated checkpoint log from weeks 1–9
