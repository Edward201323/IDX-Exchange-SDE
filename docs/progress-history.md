# IDX Exchange — Week 9 Implementation

Property search, pagination, property details, galleries, open houses, and the Week 9 Favorites feature are implemented. Google Maps Embed is wired up but still needs a browser API key and a live map check. MySQL runs in Docker on port 3306, Express locally on port 5000, and React on port 3000.

## Current checkpoint: November 18, 2026

The existing assumed schedule puts Week 9 on November 16–22, with the upcoming deadline Sunday, November 22. The guide provides week numbers only; Aidan has not confirmed this calendar deadline. This checkpoint finishes the remaining Week 8 code and implements Week 9 Option 2 (Favorites).

### Implemented

- React Router: `/` for listings, `/property/:id` for details, `/favorites` for saved homes, and a helpful unknown-route page.
- Clickable cards with separate carousel and heart controls. Carousel arrows and hearts do not navigate.
- Property detail: price, address, beds, baths, square footage, year built, lot acreage, description, loading/error/retry states, and a return link. Route changes cancel pending requests.
- Gallery: scrollable thumbnails, full-screen lightbox, previous/next controls, arrow keys, Escape, click-outside dismissal, focus trapping and restoration, and missing/broken-photo fallbacks.
- Open houses: dates, local times, remarks extracted defensively from `all_data`, empty schedule, and independent API-error feedback.
- Map: Google Maps Embed iframe with coordinate validation, missing-key fallback, and a Get Directions link. **Live embedded-map verification remains pending a key.**
- Favorites: `useFavorites` custom hook with shared context, localStorage persistence, heart states, header count, saved-home view, immediate removal, cross-tab updates, and graceful storage-error feedback. Saved cards are snapshots; opening a detail requests current data.
- React error boundary with retry and return-to-listings recovery. Request duration logging already met Week 9 and remains in place.
- [Performance notes](docs/week-9-performance.md) explain every EXPLAIN column, the existing composite index improvement, and the fresh six-filter query plan.

### Verified

- All **101 frontend tests** and **133 backend tests** passed, including actual MySQL fixtures.
- `CI=true npm run build --prefix frontend` passed with no build/lint warnings.
- Chrome with real data: 55,212 listing count, carousel/heart click isolation, detail navigation, lightbox keyboard handling, back link, favorite persistence/removal, invalid-listing error, and API-error retry.
- Desktop and 390px mobile layouts checked; no horizontal overflow, browser JavaScript exceptions, or browser console warnings in the tested flow.
- Database still contains **55,212 properties and 13,433 open houses**. The six-filter page and count queries choose `idx_L_Zip`; [captured EXPLAIN report](docs/week-9-query-plan.json).
- The CRA development server prints upstream webpack middleware deprecation notices in the terminal. These are separate from browser warnings and do not appear in the production build. The dependency installation reported 32 audit findings; dependency remediation is outside this checkpoint.

### Map setup still required

1. Create a Google Cloud API key with **Maps Embed API** enabled. Restrict the key to that API and the website `http://localhost:3000/*` (add the exact loopback address too if you use it).
2. Copy `frontend/.env.example` to `frontend/.env` and fill in `REACT_APP_GOOGLE_MAPS_API_KEY` locally. Environment files are ignored by Git; the example contains no key.
3. Restart React, open a property with valid coordinates, and verify the embedded map and directions. Browser Maps keys are visible in the built app, so website/API restrictions matter.

See Google's [Embed setup](https://developers.google.com/maps/documentation/embed/quickstart) and [key restrictions](https://developers.google.com/maps/api-security-best-practices).

### Checkpoint demo

Search for a city, paginate, open a property, select a thumbnail, open the lightbox, use arrow keys and Escape, inspect details/open houses, then return to listings. Save a home, open Favorites, refresh, and remove it. Explain the context/custom hook, JSON parsing, cancelled requests, and the query-plan notes. Complete the map setup above before claiming every Week 8 acceptance criterion is met.

Supervisor walkthroughs and explaining your own code remain personal checkpoints. Week 10 Git workflow/organization, Week 11 coverage/documentation, and the Week 12 final presentation are later milestones. Fresh MLS tables are requested from Aidan before the final presentation; the existing data was not replaced.

## Previous checkpoint: November 10, 2026

Added the frontend `fetchPropertyDetail(id, { signal })` API function as a small Week 8 checkpoint, estimated at less than one fifth of the week's work.

- Requests the existing `GET /api/properties/:id` endpoint using the listing ID, preserving leading zeros.
- Validates IDs before requesting and rejects malformed successful responses; returns the full property object with nullable/legacy fields intact.
- Shares JSON, connection-error, HTTP-error, and cancellation handling with the listings client.
- Tests cover valid/invalid IDs, successful details, 400/404/500 responses, non-JSON responses, connection failures, and cancellation during fetch or body reading.

**Verified November 10:** all 66 frontend tests passed and the production build passed with `CI=true` and no warnings. Backend code is unchanged; database tests and browser visual checks were not repeated. This checkpoint adds the API foundation; the detail page and navigation are still pending.

## Previous checkpoint: November 9, 2026

Using the existing assumed schedule, Week 7 was November 2–8 and Week 8 is November 9–15. The guide supplies week numbers, not calendar dates. Code is complete through Week 7, plus the listing-card carousel as a roughly one-fifth checkpoint of Week 8 (an effort estimate, not completion of the full Week 8 milestone).

### Week 7 completed: pagination

- Listings use 20 items per page, with Previous/Next, numbered pages, current-page indication, and ellipses for large totals.
- Previous is disabled on the first page, Next on the last; controls are hidden for zero or one page.
- Results show ranges such as “Showing 21-40 of 55,212 properties.”
- Page changes preserve submitted filters and scroll to the top. Search and Clear reset to page 1; unsubmitted form edits do not affect pagination.
- Loading clears old cards, cancels prior requests, and ignores stale responses. Retry keeps the requested page and filters. If the total shrinks beyond the selected page, the app requests the new last page.
- Component tests cover boundaries, clicks, ellipses, and duplicate-page regressions; page tests cover filters, clear, retry, cancellation, and shrinking totals.

### Week 8 checkpoint completed: listing photo carousel

- Property cards use a reusable `PropertyImageCarousel` with previous/next arrows, wraparound, and an X / Y counter.
- Shared photo parsing accepts JSON arrays or arrays, ignores invalid entries and unsafe URL schemes, and handles missing/malformed values.
- Failed image URLs display a placeholder while other photos remain accessible. Single-photo cards hide arrows; cards without photos show a placeholder.
- Arrow clicks prevent default navigation and stop propagation, ready for the later clickable-card routing step.
- Tests cover wraparound, counters, click isolation, invalid photos, failed loads, and resetting when listing data changes.

**Remaining Week 8 work:** React Router and clickable cards; detail page; gallery with thumbnails/lightbox; Google Maps configuration and map; open-house schedule and remarks. No Maps key is needed for this checkpoint. Supervisor demos and explaining the code remain personal checkpoints.

**Verified November 9, 2026:** 38 frontend tests and all 133 backend tests passed, including real MySQL fixtures. The production build passed with `CI=true` and no lint warnings. Read-only database verification confirmed 55,212 properties, 13,433 open houses, health, pagination, combined filters (548 Irvine matches), input validation, and index usage. Browser visual checks were not repeated for this checkpoint.

Key new files:
- `frontend/src/components/Pagination.js`
- `frontend/src/components/PropertyImageCarousel.js`
- Their adjacent component tests and the expanded `ListingsPage.test.js`.

## Previous checkpoint: through November 1, 2026 (Weeks 5–6)

The dates follow the earlier assumed Week 4 schedule; the internship guide does not specify a calendar start date.

- React listings page with real API data, property count, responsive cards, hover effects, and accessible labeled filters.
- Cards show the first photo, price, address, city/state/ZIP, beds, baths, and square footage. Missing/malformed photo data and failed image loads show a placeholder; absent numeric fields never display `null`.
- City, ZIP, minimum/maximum price, beds, and baths combine in a search. Empty values are omitted, zero remains valid, and Clear resets the form and reloads all listings.
- Loading, no-results, and API-error states are visible, with retry after errors. Starting a search immediately clears old results, aborts previous work, and ignores stale responses, including the Search → Clear → Search sequence.
- Frontend tests cover API responses/errors, filter behavior, card fallbacks, and the async search regression.

The frontend uses Create React App (`react-scripts`) as specified by the internship guide. The [development proxy](https://create-react-app.dev/docs/proxying-api-requests-in-development/) forwards `/api/*` to Express at `http://127.0.0.1:5000`; database credentials stay in the backend. Create React App is deprecated but retained here to match the assignment. A production deployment would need its own `/api` reverse proxy; the development proxy is not included in the build.

Verification on November 1, 2026: **24 frontend tests and all 133 backend tests passed**, including real MySQL fixtures. The production frontend build compiled successfully. Chrome checks confirmed 55,212 total properties, 548 matches for Irvine / minimum price 300,000 / 3+ beds, Clear resetting the search, empty results, error/retry recovery, and no horizontal overflow at a 390px mobile viewport. No browser JavaScript exceptions occurred during these checks.

### Run the complete app

Start Docker Desktop, then in separate terminals from the project root:

```bash
# Database (already imported)
docker start idx-mysql-local

# Terminal 1: API
npm ci --prefix backend
npm run dev --prefix backend

# Terminal 2: React
npm ci --prefix frontend
npm start --prefix frontend
```

Open <http://localhost:3000>. The page displays 20 matching listings per page with pagination, photo carousels, favorites, and clickable property details. Photos depend on the supplied MLS URLs; expired URLs show a placeholder. Fonts use Google Fonts with local fallbacks.

```bash
# Noninteractive frontend tests
npm test --prefix frontend -- --runInBand

# Production build
npm run build --prefix frontend

# All backend tests, including the existing MySQL fixtures
RUN_MYSQL_TESTS=1 npm test --prefix backend
```

Key frontend files:

- `frontend/src/api/client.js`: filter serialization, cancellation, HTTP/connection error handling, and response validation.
- `frontend/src/pages/ListingsPage.js`: loading/results/error states and protection from stale async responses.
- `frontend/src/components/PropertyFilters.js`: six controlled inputs, price validation, Search, and Clear.
- `frontend/src/components/PropertyCard.js`: property display and image failure fallback.
- `frontend/src/utils/property.js`: defensive photo parsing and numeric formatting.

Supervisor demos and explaining the code remain personal checkpoints.

## Previous checkpoint: October 12–18, 2026

Week 4 is assumed from the completed Week 3 checkpoint on October 11; the guide does not specify a calendar start date. Both required SQL files, root/backend environment files, environment examples, and the backend dependency lockfile are present. No input files are missing for Weeks 1–4.

New endpoints use **L_ListingID**, not the internal `id` column:

| Request | Successful response |
| --- | --- |
| `GET /api/properties/1111179048` | Full property object |
| `GET /api/properties/1111179048/openhouses` | Array of events, ordered by date, start time, then internal ID |

Unknown listings return `404 {"error":"Property not found"}` on both endpoints. An existing listing with no events returns `200 []`. IDs accept 1–255 letters, digits, underscores, or hyphens; invalid IDs or malformed URL encoding return 400. Database failures return safe JSON with status 500. `all_data` is returned unchanged, including malformed JSON or null values, for defensive frontend handling later.

Every completed request logs a JSON line containing timestamp, method, URL, status, and duration in milliseconds. The open-house route is registered before the detail route. Express matches routes in registration order, although a plain `/:id` route does not itself consume additional `/openhouses` path segments.

Verification on October 12: **133 tests passed**, including real MySQL fixtures for filter combinations, listing lookup, event ordering, and malformed legacy data. Read-only checks confirmed **55,212 properties**, **13,433 open houses**, and successful health, detail, and open-house requests against the imported data. All imported property IDs fit the validation rule. No invalid `all_data` JSON was found in this dataset, so the guide's specific crashing-listing scenario could not be reproduced; regression tests cover malformed data and query rejection without inventing an affected listing.

Run all checks from the project root:

```bash
RUN_MYSQL_TESTS=1 npm test --prefix backend
```

This historical checkpoint preceded the React frontend, now implemented above. Later deliverables include pagination, property details, Maps configuration, a PR template, and presentation materials.

### Environment protection

`.gitignore` excludes `.env` and `.env.*` at every directory level, keeping only `.env.example` and `.env.*.example` templates eligible for Git. Templates must contain placeholders only. Raw SQL dumps are also ignored. Verified that root/backend `.env` files and `.env.local`/`.env.production` variants are excluded. At the time of the original environment check, the local repository had no commits or tracked files; the Week 4 implementation was subsequently committed on October 12. Remote repository history was not audited. Do not force-add ignored credentials with `git add -f`.

## Start the project

Open Docker Desktop, then run these commands from this project directory:

```bash
bash scripts/setup-db.sh
cd backend
npm run dev
```

Leave that terminal running. Nodemon restarts the API when JavaScript files change. If port 5000 is already occupied by this project's running API, use it instead of starting a second instance.

Dependencies are already installed locally. On a fresh checkout, run `npm ci` inside `backend/`. Copy the root `.env.example` to `.env` and configure your MySQL password; copy `backend/.env.example` to `backend/.env`. The backend reads the existing root password automatically unless `DB_PASSWORD` is set. Never commit either `.env` file.

## See ZIP, beds, baths, and other received data

Open these URLs in your browser while the API is running:

- Health check: <http://localhost:5000/api/health>
- First 20 properties: <http://localhost:5000/api/properties>
- Filtered example: <http://localhost:5000/api/properties?city=Irvine&zipcode=92618&minPrice=300000&beds=3&baths=2&limit=10&offset=0>

The response contains `total`, `limit`, `offset`, and `results`. Each object in `results` contains the database row, using the original RETS column names:

| Meaning | JSON/database field | API filter |
| --- | --- | --- |
| Listing ID | `L_ListingID` | — |
| Address | `L_Address` | — |
| City | `L_City` | `city` |
| State | `L_State` | — |
| ZIP code | `L_Zip` | `zipcode` |
| Price | `L_SystemPrice` | `minPrice`, `maxPrice` |
| Bedrooms | `L_Keyword2` | `beds` |
| Bathrooms | `LM_Dec_3` | `baths` |
| Square feet | `LM_Int2_3` | — |
| Photos | `L_Photos` | — |

`beds` and `baths` mean **at least** the requested number. Price bounds are inclusive. City matching ignores casing and surrounding spaces. ZIP matching is exact; keep ZIPs as strings to preserve leading zeros. Missing source values remain `null`; photos are returned in their stored format.

To print only the fields above in a compact terminal table, run this from any directory while the API is running:

```bash
node - <<'JS'
async function main() {
  const url = 'http://localhost:5000/api/properties?city=Irvine&zipcode=92618&beds=3&baths=2&limit=10';
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  console.log({ total: data.total, limit: data.limit, offset: data.offset });
  console.table(data.results.map(row => ({
    listing: row.L_ListingID,
    city: row.L_City,
    zip: row.L_Zip,
    price: row.L_SystemPrice,
    beds: row.L_Keyword2,
    baths: row.LM_Dec_3,
    sqft: row.LM_Int2_3,
  })));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
JS
```

## Run week 3 SQL inside Docker

Open a second terminal and enter:

```bash
docker exec -it idx-mysql-local mysql -uroot -p rets
```

At the password prompt, enter the `MYSQL_ROOT_PASSWORD` from the root `.env` file. You are now in the MySQL shell inside Docker. Run:

```sql
SHOW TABLES;
DESCRIBE rets_property;
DESCRIBE rets_openhouse;

SELECT COUNT(*) AS properties FROM rets_property;
SELECT COUNT(*) AS open_houses FROM rets_openhouse;

SELECT L_ListingID, L_City, L_Zip,
       L_SystemPrice AS price,
       L_Keyword2 AS beds,
       LM_Dec_3 AS baths,
       LM_Int2_3 AS sqft
FROM rets_property
WHERE LOWER(TRIM(L_City)) = 'irvine'
  AND L_Zip = '92618'
  AND L_Keyword2 >= 3
  AND LM_Dec_3 >= 2
ORDER BY id ASC
LIMIT 10;

SELECT COUNT(*) AS total
FROM rets_property
WHERE LOWER(TRIM(L_City)) = 'irvine'
  AND L_Zip = '92618'
  AND L_Keyword2 >= 3
  AND LM_Dec_3 >= 2;

SHOW INDEXES FROM rets_property;

EXPLAIN SELECT COUNT(*)
FROM rets_property
WHERE LOWER(TRIM(L_City)) = 'irvine'
  AND L_SystemPrice >= 300000;
```

Compare the SQL rows and count with the compact API table above: the filters and ordering are identical. The `EXPLAIN` example should show `idx_search_city_price` in the `key` column. Query plans can vary with the filters and data distribution. Type `exit` to leave MySQL.

## Run the week 3 checks

Run these from `backend/` in another terminal:

```bash
# API tests, including validation, safe errors, and combined-filter bindings
npm test

# Real MySQL tests covering all 64 combinations of the six filters
npm run test:integration

# Check imported table counts, live API behavior, indexes, and EXPLAIN
npm run db:verify

# Create missing search indexes; safe to repeat
npm run db:indexes

# Save query plans and count-plus-page timings before/after index setup
npm run db:benchmark
```

Integration tests use a connection-local temporary table; they do not change imported listings. `npm test` skips those MySQL tests unless `RUN_MYSQL_TESTS=1` is set. To run both suites together:

```bash
RUN_MYSQL_TESTS=1 npm test
```

The benchmark writes a timestamped JSON report under `docs/`. It never removes existing indexes. On this already-indexed database, another run compares the current state against itself. The original before-and-after report is [saved here](docs/query-performance-2026-10-11T18-10-48-022Z.json).

## Validation rules

- `limit`: integer 1–100; default 20.
- `offset`: integer 0–2,147,483,647; default 0.
- `city`: nonempty, at most 50 characters, no control characters.
- `zipcode`: five digits or ZIP+4, such as `92618` or `92618-1234`.
- `minPrice`, `maxPrice`: 0–2,147,483,647, at most two decimal places; minimum cannot exceed maximum.
- `beds`: integer 0–1,000.
- `baths`: 0–999.9, at most one decimal place.
- Unknown, repeated, empty, or malformed parameters return HTTP 400 with an explanation.

Try <http://localhost:5000/api/properties?minPrice=abc> or <http://localhost:5000/api/properties?limit=200> to see validation errors.

## Verified results

On October 11, 2026:

- MySQL contained **55,212 properties** and **13,433 open houses**.
- **103 tests passed**, including real MySQL tests for every filter combination.
- The live health endpoint returned `{"status":"ok","database":"connected"}`.
- `city=Irvine&minPrice=300000&beds=3` returned **548 matching listings**.
- Index creation and a second, idempotent migration both passed.
- The city/price/beds benchmark's median count-plus-page time fell from approximately **432 ms to 3.8 ms**. These local measurements include client overhead and depend on cache state; they are not production performance guarantees.

The imported schema has a legacy zero-date default. The migration temporarily permits that default on its own connection and restores the original SQL mode afterward.

The dependency audit reported no production vulnerabilities at installation. Development dependencies reported 22 findings (19 moderate, 3 high); the suggested automatic remedies included major downgrades, which were not applied.

## Files to review

- `backend/src/routes/properties.js`: count and paginated property queries.
- `backend/src/search.js`: parameter validation and shared filter construction.
- `backend/src/app.js`: health check, routing, and error responses.
- `backend/src/db.js`: reusable MySQL connection pool.
- `backend/scripts/indexes.js`: normalized-city/price, price, beds, and baths indexes; existing ZIP index reused.
- `backend/test/api.test.js`: API behavior and combined price/beds regression test.
- `backend/test/mysql.test.js`: independent expected results against real MySQL.

For a fresh database only, place the provided dumps under `sql/`, run `bash scripts/setup-db.sh`, then `bash scripts/import-db.sh` from the project root. The importer skips existing tables to preserve their data. Both required tables are already populated on this machine.

Implementation references: [MySQL2 documentation](https://sidorares.github.io/node-mysql2/docs), [Express error handling](https://expressjs.com/en/guide/error-handling/), and [MySQL index documentation](https://dev.mysql.com/doc/refman/8.0/en/create-index.html).
