# Week 12 presentation script and shot plan

A word-for-word script for the 15-minute presentation and, for every sentence, the time it is spoken and what is on screen. The structure follows the guide exactly: live demo (5 min), architecture deep dive (5 min), code walkthrough (5 min).

This file is generated from `recordings/tools/plan.js`, the same plan that drives the screen recording, so the narration, the timestamps and the on-screen actions cannot drift apart. Times assume a speaking pace of about 144 words a minute with a short pause between sentences (1,969 words in total).

## How the guide's requirements map to the clips

| Guide requirement | Clip |
| --- | --- |
| Full user flow: search, filter, paginate, view detail, see map, open photos in lightbox | 1A, 1B, 1C |
| Show your advanced feature | 1D, 1E, 1F |
| Demonstrate error handling (take the backend down mid-demo) | 1G |
| Draw the data flow from browser to database and back | 2A |
| Explain one technical decision you made and why | 2B |
| Show one bug you encountered and how you debugged it | 2C |
| Walk through your most complex piece of code | 3A |
| Show your test suite and explain what it covers | 3B |
| Describe what you would do differently with more time | 3C |

# Shot plan: what is said and shown at every timestamp

Timestamps are on the presentation clock (0:00 to 15:00). Each row is one sentence; the right-hand column is what the screen shows while it is spoken.

## Part 1: Live demo (0:00 to 5:00)

### Clip 1A: Search (0:00 to 0:47, 47s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 0:00 | Hi, I'm Edward, and this is my IDX Exchange internship project: a property search app built with React, Node and Express, and MySQL running in Docker. | Search page at rest: the IDX Exchange logo, the search bar, the list of homes on the left and the map on the right. |
| 0:11 | It runs on real MLS data: about fifty-five thousand listings and thirteen thousand open houses. | Hold. The count under the heading reads "Showing 1-20 of 55,212 properties". |
| 0:17 | The list is on the left and the map on the right, and every card and price pin comes from the database through my Express API. | Slow scroll through the first rows of cards; the map and its price pins stay in place. |
| 0:28 | I'll open Filters, type Irvine for the city, and search. | Back to the top; Filters opens as a drawer; "Irvine" is typed into City; Search properties is clicked. |
| 0:33 | The count drops to seven hundred twenty-three homes and the map moves to Irvine. | Heading: "Homes matching your search · Showing 1-20 of 723 properties", an "Irvine" chip, and the map zoomed to Irvine. |
| 0:39 | The match ignores case, because city names in the data are stored inconsistently. | Irvine cards; slow scroll through the first rows. |
| 0:44 | *(silence)* | Hold on the final view until 0:47. |

### Clip 1B: Sort and paginate (0:47 to 1:23, 36s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 0:47 | Next, sorting. I'll pick price, low to high, and the cheapest Irvine home moves to the top. | Sort by changes to "Price: low to high"; the cards reload with $399,000 first. |
| 0:54 | The sort runs in SQL, so it's correct across all thirty-seven pages. | Scroll to the pagination bar: Previous 1 2 3 4 5 … 37 Next. |
| 0:59 | Now pagination. Page two shows homes twenty-one to forty, the sort is still on, and the page scrolls back to the top. | Page 2 is clicked: the view jumps to the top and reads "Showing 21-40 of 723" with the sort still set. |
| 1:09 | On the last page, the page numbers collapse behind an ellipsis and Next is disabled. | Page 37 is clicked: three results, page list "1 … 33 34 35 36 37", Next greyed out. |
| 1:15 | *(silence)* | Hold on the final view until 1:23. |

### Clip 1C: Combined filters, detail page, lightbox, map (1:23 to 2:43, 80s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 1:23 | Filters combine. In the same drawer I'll add ZIP code 92620, three or more beds, and a price from one point five to one point six million. | Back to the top; the drawer opens with Irvine still in City; ZIP 92620, Beds 3+, Minimum 1500000 and Maximum 1600000 are filled in; Search properties. |
| 1:34 | That leaves seven homes, and each filter becomes a chip I can remove. | Heading: "Showing 1-7 of 7 properties"; chips for Irvine, ZIP 92620, From $1,500,000, Up to $1,600,000 and 3+ beds; seven pins on the map. |
| 1:40 | Changing the filters also put me back on page one with the default sort. | Hold on the results; Sort by is back to Recommended. |
| 1:46 | Each card has its own photo carousel, and the arrows change the photo without opening the listing. | 117 Gemstone card: its arrows appear and the next-photo arrow is clicked three times (counter reaches 4 / 43); the page stays put. |
| 1:53 | Clicking the card opens 117 Gemstone. The photo grows into the gallery, and under it are the price, beds, baths, square footage and the description. | The card is clicked: its photo expands into the gallery on the detail page; then down to the price, the stats and "About this home". |
| 2:04 | Clicking a photo opens it full screen. The arrow keys move between photos, and Escape closes it. | Back up to the gallery: the main photo opens the full-screen viewer; → three times; Escape closes it. |
| 2:11 | Further down is the open house schedule: the date, the times, and the agent's remarks, which the frontend parses out of a JSON blob in the open house table. | Scroll to Open houses: Saturday, September 19, 2026, 2:00 PM – 5:00 PM, and the agent's remarks. |
| 2:24 | Under that is a Google Map built from the listing's latitude and longitude, with a Get Directions link. | Scroll to Location: the embedded map and the Get Directions button under it. |
| 2:31 | The footer credits the listing broker and shows the MLS number and when the listing was last updated. | Bottom of the page: "Listing provided by First Team Real Estate. MLS #…", the disclaimer and the last-updated time. |
| 2:39 | *(silence)* | Hold on the final view until 2:43. |

### Clip 1D1: Advanced feature: saved homes (take 1 of 2) (2:43 to 3:03, 20s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 2:43 | I built all of the Week 9 advanced options. First, saved homes. | "Back to listings" is clicked: the same seven results come back. |
| 2:48 | I'll heart two listings. | The hearts on the first two cards fill in. |
| 2:50 | The count in the header goes up, and the Saved page shows only those two. | Header: "Saved (2)". It is clicked: the Saved homes page lists the two homes. |
| 2:56 | They're kept in localStorage through a custom React hook, so they survive a refresh. | The browser refreshes: the same two homes are still listed. |

### Clip 1D2: Advanced feature: saved homes (take 2 of 2) (3:03 to 3:08, 5s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 3:03 | Un-hearting one removes it right away. | The first card's heart is clicked: the card disappears and the header drops to "Saved (1)". |
| 3:05 | *(silence)* | Hold on the final view until 3:08. |

### Clip 1E: Advanced feature: open house calendar (3:08 to 3:41, 33s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 3:08 | Second, the open house calendar. It loads one month at a time from a date-range endpoint. | "Open houses" is clicked in the header: the calendar for the current month. |
| 3:15 | The open houses in this data are in September, so I'll go back to that month. | "Previous month" is clicked until September 2026 loads (13,317 open houses). |
| 3:22 | One weekend can have thousands of open houses, so each day shows three and the rest open in a paged list. | Down to the busy week; "+194 more" on the 26th opens that day's list (197 open houses). |
| 3:31 | Clicking one takes me to that home's page, where its open house is listed. | "651 West Cliff St" is clicked: its detail page, then down to its open house (Saturday, September 26). |
| 3:36 | *(silence)* | Hold on the final view until 3:41. |

### Clip 1F: Advanced feature: natural language search (3:41 to 4:25, 44s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 3:41 | Third, natural language search, which is now the main search box. I'll type: three bed, two bath, in Irvine, under nine hundred K. | "Search" is clicked in the header; "3 bed 2 bath in Irvine under $900k" is typed into "Describe a home"; Search. |
| 3:51 | My backend sends that sentence to the Claude API, which returns structured filters. | The status reads "Reading your description…" for about two seconds; then the list and the map change. |
| 3:56 | I validate them and run the normal search with them, so sorting, paging and the map all still work. | Three Irvine homes in the list and three pins on the map; Sort by sits above them as usual. |
| 4:04 | The chips show what it understood: Irvine, up to nine hundred thousand dollars, three or more beds, two or more baths. Three homes match. | Chips: Irvine, Up to $900,000, 3+ beds, 2+ baths; "Showing 1-3 of 3 properties". |
| 4:15 | If I type something vague, like somewhere nice, it says it found nothing to filter on and keeps the results. | "somewhere nice" is typed; Search; a note appears above the results: "We couldn't identify any search filters in that…"; the three homes stay. |
| 4:23 | *(silence)* | Hold on the final view until 4:25. |

### Clip 1G: Error handling: backend down (4:25 to 5:00, 35s)

Starts on: Chrome on top, the backend's terminal underneath.

| Time | Narration | On screen |
| --- | --- | --- |
| 4:25 | Last, error handling. I'll stop the backend completely. | Browser on top, the backend's terminal underneath. The server is stopped (Ctrl+C); the prompt returns. |
| 4:28 | When I search now, the page doesn't crash or hang. | Filters opens and Search properties is clicked. |
| 4:33 | It shows an error message and a Try again button. | Error panel in the list: "We couldn't load the listings." with a Try again button. |
| 4:37 | I'll start the server again, and Try again loads the listings. | Terminal: node src/server.js → "IDX API listening". Try again is clicked: the cards and the pins load. |
| 4:42 | The API treats its database the same way: if MySQL goes down, the health check returns a 500 and the server stays up. | Listings are back; the terminal shows the request that was just logged. |
| 4:52 | *(silence)* | Hold on the final view until 5:00. |

## Part 2: Architecture deep dive (5:00 to 10:00)

### Clip 2A: Data flow, browser to database and back (5:00 to 6:45, 105s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 5:00 | Here is how data moves through the app. | Diagram title only: "One search, there and back." |
| 5:03 | React runs on port 3000. | Step 1 appears: the Browser box (React · port 3000). |
| 5:06 | When I click Search, the filter form hands its values to the listings page, which keeps them in state with the page number and the sort. | Browser box: PropertyFilters → ListingsPage state. |
| 5:17 | That state change triggers a fetch through my API client module. | Browser box: api/client.js fetch(). |
| 5:21 | React never talks to the database directly. | Hold. |
| 5:25 | In development the request goes to the Create React App proxy, which forwards anything under slash A-P-I to Express on port 5000. | Step 2: HTTP arrows and the Dev proxy box. |
| 5:34 | In Express it first passes the logging middleware, which records the method, URL, status code and response time. | Step 3: the Express API box with "1 · Request logger". |
| 5:42 | Then the properties route validates every query parameter. | Step 4: "2 · Validation". |
| 5:45 | Anything invalid, like a price that isn't a number or a limit over one hundred, gets a 400 before any SQL runs. | Hold on Validation. |
| 5:55 | Valid filters go to the query builder, which produces a WHERE clause with placeholders and a separate array of values. | Step 5: "3 · Query builder". |
| 6:03 | Express sends two queries through a connection pool to MySQL on port 3306, running in Docker: one COUNT for the total, and one page of rows with LIMIT and OFFSET. | Step 6: "4 · Connection pool", the SQL arrow, and the MySQL 8 box with its two queries. |
| 6:16 | The response comes back the same way, as JSON with total, limit, offset and results. | Step 7: the return arrows (ROWS, JSON, JSON) and the "Back the same way" note. |
| 6:22 | The API client checks the shape, the page stores it in state, and React renders the cards, the map pins and the pagination. | Hold on the return path. |
| 6:32 | Natural language search adds one hop first: Express asks the Claude API to turn the sentence into filters, and then this same search runs. | Step 8: the Claude API box and its two arrows. |
| 6:42 | *(silence)* | Hold on the final view until 6:45. |

### Clip 2B: One technical decision: how I build SQL (6:45 to 8:15, 90s)

Starts on: VS Code.

| Time | Narration | On screen |
| --- | --- | --- |
| 6:45 | The technical decision I want to explain is how I build SQL. | VS Code, backend/src/search.js, top of the file (the allowed parameters and sort columns). |
| 6:50 | The search has eight optional filters plus sorting, so the WHERE clause has to be built dynamically. | Hold. |
| 6:57 | The risky way is gluing user input into a SQL string, which is how SQL injection happens. | Hold. |
| 7:05 | So buildWhere walks a fixed list of filters. | search.js, buildWhere (lines 86–108). |
| 7:08 | For each one that's present, it adds a condition with a placeholder and pushes exactly one value, in the same order. | Hold on buildWhere. |
| 7:17 | Column names only ever come from my code, and values only ever travel as parameters. | Hold on buildWhere. |
| 7:24 | The classic injection string just matches zero rows. | Hold on buildWhere. |
| 7:27 | Keeping conditions and values paired also prevents a real bug: if the values get out of step with the placeholders, combined filters like minimum price plus beds return wrong counts. | backend/test/api.test.js, the minPrice + beds regression test (line 38). |
| 7:40 | Sorting can't use placeholders, because a column name can't be a parameter. | search.js, sortColumns (lines 5–12). |
| 7:45 | So sortBy is checked against a whitelist that maps public names like price to the real column, L_SystemPrice. | Hold on sortColumns. |
| 7:53 | Anything else gets a 400. | search.js, the sortBy check inside parseSearch (lines 68–77). |
| 7:55 | I backed this with indexes. | docs/week-9-performance.md, the before/after index table. |
| 7:57 | EXPLAIN showed the city-plus-price search scanning about thirty-four thousand rows. | Hold on the table. |
| 8:02 | With a composite index on city and price it scans about seven hundred, and the measured time dropped from about four hundred thirty milliseconds to under four. | Hold on the table. |
| 8:13 | *(silence)* | Hold on the final view until 8:15. |

### Clip 2C: One bug and how I debugged it (8:15 to 10:00, 105s)

Starts on: the app in Chrome (page content only).

| Time | Narration | On screen |
| --- | --- | --- |
| 8:15 | The bug I want to show came from the data, not from my logic. | The open house calendar on September 2026. |
| 8:21 | While testing the open house calendar I opened September, the busiest month, and two things went wrong. | Hold on the September calendar. |
| 8:28 | The page tried to render more than thirteen thousand events at once, and React logged a warning: two children with the same key. | Slow scroll down the busy weeks. |
| 8:38 | I started with the warning, because it named the exact keys: two open house IDs. | VS Code, backend/src/routes/openhouses.js, the calendar query (lines 44–53). |
| 8:44 | Those IDs are the table's primary key, so duplicates should have been impossible. | Hold on the query. |
| 8:50 | I called the API directly and counted. | Hold on the query. |
| 8:53 | The response had two more rows than the open house table has for that month. | Hold on the query. |
| 8:59 | So my query was producing the duplicates. | Hold on the query. |
| 9:02 | The calendar endpoint joins open houses to properties on the listing ID to get the address. | Hold on the LEFT JOIN line. |
| 9:09 | I checked that assumption with a GROUP BY and found three listing IDs stored twice in the property table. | Terminal: the GROUP BY … HAVING COUNT(*) > 1 query runs and lists three listing IDs with 2 copies each. |
| 9:17 | Each duplicated property row doubled its open house in the join. | Hold on the query result. |
| 9:22 | The fix is in SQL: only the lowest-ID property row for a listing is allowed to join. | VS Code, openhouses.js lines 51–52: the LEFT JOIN with its NOT EXISTS guard. |
| 9:29 | The listing grids had the same hidden problem, so they now use the table's primary key as the React key. | frontend/src/utils/property.js, propertyKey (lines 1–5). |
| 9:38 | Then I fixed the size problem by previewing three events per day with a paged day list. | Back in the browser: "+6,231 more" on September 19 opens the paged day list. |
| 9:45 | I added regression tests, including one against real MySQL that checks the busiest day returns each event exactly once. | backend/test/openhouses-mysql.test.js, "the busiest day returns each event exactly once". |
| 9:53 | The lesson: check assumptions about inherited data with a query. | Hold on the test. |
| 9:57 | *(silence)* | Hold on the final view until 10:00. |

## Part 3: Code walkthrough (10:00 to 15:00)

### Clip 3A: Most complex code: the natural language search route (10:00 to 12:15, 135s)

Starts on: VS Code.

| Time | Narration | On screen |
| --- | --- | --- |
| 10:00 | The most complex piece of my code is the natural language search route, because it has to treat an AI model as untrusted input. | VS Code, backend/src/routes/natural.js, top of the file. |
| 10:10 | I'll walk through it from top to bottom. | Hold. |
| 10:14 | First, the system prompt. | natural.js, SYSTEM_PROMPT (lines 12–21). |
| 10:16 | It tells Claude to return only a JSON object with eight fields: city, ZIP, minimum and maximum price, beds, baths, and a year-built range. | Hold on the prompt. |
| 10:26 | It has to use null for anything the request doesn't state, and words like cheap or big are explicitly not numbers. | Hold on the prompt rules. |
| 10:35 | Along with the prompt I send a JSON schema, so the response is forced into that shape. | natural.js, FILTER_SCHEMA (lines 23–32). |
| 10:42 | The route starts by validating the request. | natural.js, the route handler (lines 79–104). |
| 10:45 | The query must be a non-empty string of at most five hundred characters. | Hold on the request checks. |
| 10:51 | If the API key is missing, or the Anthropic call fails for any reason, like a rate limit, a timeout or a bad key, the user gets a 503 with a friendly message and the details only go to the server log. | natural.js, the Anthropic call and its 503 handling (lines 92–104). |
| 11:09 | Then the important part: sanitize. | natural.js, sanitize (lines 44–66). |
| 11:11 | Even with a schema, I don't trust what comes back. | Hold on sanitize. |
| 11:15 | This function drops anything that is null, the wrong type, or out of range. | Hold on sanitize. |
| 11:22 | It trims and lowercases the city so it matches the normalized comparison in SQL. | Hold on the city lines (51–56). |
| 11:28 | It rounds numbers. | natural.js, the numeric loop and range check (lines 60–75). |
| 11:29 | And if Claude returns an inverted range, like a minimum price above the maximum, it drops both ends. | Hold on the inverted-range block (67–73). |
| 11:37 | What survives goes through parseSearch, the exact validator the regular search uses, and then buildWhere. | natural.js, parseSearch(sanitize(extracted)) and buildWhere (lines 106–124). |
| 11:43 | So the backend has one validation path and one query builder, and AI output can't reach SQL without going through both. | Hold. |
| 11:52 | If nothing useful was extracted, the route returns a normal 200 with a message asking for a city, a price or a bedroom count. | Hold on the "no filters" branch (113–115). |
| 12:03 | Otherwise it returns the matches plus an interpreted object. The frontend uses that object as the filters for the normal search and shows them as chips. | Hold on the response (123–124). |
| 12:13 | *(silence)* | Hold on the final view until 12:15. |

### Clip 3B: The test suite (12:15 to 14:00, 105s)

Starts on: Terminal.

| Time | Narration | On screen |
| --- | --- | --- |
| 12:15 | For testing, the backend has 182 tests using Jest and Supertest. | Terminal: RUN_MYSQL_TESTS=1 npm test runs in backend/: 8 suites, 182 tests pass. |
| 12:20 | Most of them inject a mock database pool into the Express app, so they run in under a second and test my logic: every filter, pagination, validation errors, 404s and database failures. | Hold on the passing run. |
| 12:34 | A second group runs against the real MySQL container behind an environment flag. | Hold on the passing run. |
| 12:40 | Those catch things mocks can't, like how values bind in real queries, and the duplicate-row bug I described. | Hold on the passing run. |
| 12:48 | For the natural language route I mock the Anthropic SDK. | VS Code, backend/test/natural.test.js, the null-fields regression test (line 57). |
| 12:53 | That lets me feed it bad model output on purpose, like nulls, wrong types and inverted ranges, and assert that none of it reaches the query. | Hold on the test. |
| 13:04 | The frontend has 150 tests with React Testing Library. | Terminal: CI=true npm test -- --coverage runs in frontend/ (takes a few seconds). |
| 13:09 | They mock fetch and test what the user sees: the filters, pagination edge cases, photo data that is missing or malformed, the lightbox keyboard handling, the plain-language search, and race conditions like a slow response arriving after a newer search. | The coverage table and "Tests: 150 passed" appear. |
| 13:26 | Coverage is about 98 percent of statements on the backend and 82 on the frontend, against a target of 70. | Hold on the coverage table. |
| 13:35 | The frontend number fell with the redesign, because the new map and page transitions need a real browser to test. | Hold on the coverage table: SearchMap.js and transition.js are the low rows. |
| 13:44 | Lint passes in both projects. | Terminal: npm run lint in frontend/ and backend/: no output, no errors. |
| 13:46 | The tests I value most are the regression tests: each one is tied to a bug that actually happened or to a debug challenge from the guide. | VS Code, backend/test/api.test.js, the minPrice + beds regression test. |
| 13:58 | *(silence)* | Hold on the final view until 14:00. |

### Clip 3C: What I would do differently (14:00 to 15:00, 60s)

Starts on: VS Code.

| Time | Narration | On screen |
| --- | --- | --- |
| 14:00 | With more time, there are four things I would change. | VS Code, README.md, "Known issues & future improvements". |
| 14:04 | First, pagination uses LIMIT and OFFSET, which gets slower on deep pages, so I'd move to cursor-based pagination. | Hold on the known-issues list. |
| 14:12 | Second, the calendar endpoint returns every event in the range with its full JSON blob, about twenty-four megabytes for the busiest month, so I'd return only the fields the calendar needs. | Hold on the known-issues list. |
| 14:25 | Third, the map only shows the twenty homes on the current page. | Hold on the known-issues list. |
| 14:30 | I'd add a bounding-box filter to the API so that moving the map searches that area. | Hold on the known-issues list. |
| 14:37 | Fourth, I'd deploy it, and move the frontend to TypeScript so the API shapes are checked at compile time. | docs/deployment.md, the deployment runbook. |
| 14:45 | That's the project. | Back to the app's search page. |
| 14:47 | Thank you, and I'm happy to take questions. | Hold on the search page. |
| 14:50 | *(silence)* | Hold on the final view until 15:00. |

# Transcript (read-aloud copy)

### Part 1: Live demo

**0:00 · Clip 1A**

Hi, I'm Edward, and this is my IDX Exchange internship project: a property search app built with React, Node and Express, and MySQL running in Docker. It runs on real MLS data: about fifty-five thousand listings and thirteen thousand open houses. The list is on the left and the map on the right, and every card and price pin comes from the database through my Express API. I'll open Filters, type Irvine for the city, and search. The count drops to seven hundred twenty-three homes and the map moves to Irvine. The match ignores case, because city names in the data are stored inconsistently.

**0:47 · Clip 1B**

Next, sorting. I'll pick price, low to high, and the cheapest Irvine home moves to the top. The sort runs in SQL, so it's correct across all thirty-seven pages. Now pagination. Page two shows homes twenty-one to forty, the sort is still on, and the page scrolls back to the top. On the last page, the page numbers collapse behind an ellipsis and Next is disabled.

**1:23 · Clip 1C**

Filters combine. In the same drawer I'll add ZIP code 92620, three or more beds, and a price from one point five to one point six million. That leaves seven homes, and each filter becomes a chip I can remove. Changing the filters also put me back on page one with the default sort. Each card has its own photo carousel, and the arrows change the photo without opening the listing. Clicking the card opens 117 Gemstone. The photo grows into the gallery, and under it are the price, beds, baths, square footage and the description. Clicking a photo opens it full screen. The arrow keys move between photos, and Escape closes it. Further down is the open house schedule: the date, the times, and the agent's remarks, which the frontend parses out of a JSON blob in the open house table. Under that is a Google Map built from the listing's latitude and longitude, with a Get Directions link. The footer credits the listing broker and shows the MLS number and when the listing was last updated.

**2:43 · Clip 1D1**

I built all of the Week 9 advanced options. First, saved homes. I'll heart two listings. The count in the header goes up, and the Saved page shows only those two. They're kept in localStorage through a custom React hook, so they survive a refresh.

**3:03 · Clip 1D2**

Un-hearting one removes it right away.

**3:08 · Clip 1E**

Second, the open house calendar. It loads one month at a time from a date-range endpoint. The open houses in this data are in September, so I'll go back to that month. One weekend can have thousands of open houses, so each day shows three and the rest open in a paged list. Clicking one takes me to that home's page, where its open house is listed.

**3:41 · Clip 1F**

Third, natural language search, which is now the main search box. I'll type: three bed, two bath, in Irvine, under nine hundred K. My backend sends that sentence to the Claude API, which returns structured filters. I validate them and run the normal search with them, so sorting, paging and the map all still work. The chips show what it understood: Irvine, up to nine hundred thousand dollars, three or more beds, two or more baths. Three homes match. If I type something vague, like somewhere nice, it says it found nothing to filter on and keeps the results.

**4:25 · Clip 1G**

Last, error handling. I'll stop the backend completely. When I search now, the page doesn't crash or hang. It shows an error message and a Try again button. I'll start the server again, and Try again loads the listings. The API treats its database the same way: if MySQL goes down, the health check returns a 500 and the server stays up.

### Part 2: Architecture deep dive

**5:00 · Clip 2A**

Here is how data moves through the app. React runs on port 3000. When I click Search, the filter form hands its values to the listings page, which keeps them in state with the page number and the sort. That state change triggers a fetch through my API client module. React never talks to the database directly. In development the request goes to the Create React App proxy, which forwards anything under slash A-P-I to Express on port 5000. In Express it first passes the logging middleware, which records the method, URL, status code and response time. Then the properties route validates every query parameter. Anything invalid, like a price that isn't a number or a limit over one hundred, gets a 400 before any SQL runs. Valid filters go to the query builder, which produces a WHERE clause with placeholders and a separate array of values. Express sends two queries through a connection pool to MySQL on port 3306, running in Docker: one COUNT for the total, and one page of rows with LIMIT and OFFSET. The response comes back the same way, as JSON with total, limit, offset and results. The API client checks the shape, the page stores it in state, and React renders the cards, the map pins and the pagination. Natural language search adds one hop first: Express asks the Claude API to turn the sentence into filters, and then this same search runs.

**6:45 · Clip 2B**

The technical decision I want to explain is how I build SQL. The search has eight optional filters plus sorting, so the WHERE clause has to be built dynamically. The risky way is gluing user input into a SQL string, which is how SQL injection happens. So buildWhere walks a fixed list of filters. For each one that's present, it adds a condition with a placeholder and pushes exactly one value, in the same order. Column names only ever come from my code, and values only ever travel as parameters. The classic injection string just matches zero rows. Keeping conditions and values paired also prevents a real bug: if the values get out of step with the placeholders, combined filters like minimum price plus beds return wrong counts. Sorting can't use placeholders, because a column name can't be a parameter. So sortBy is checked against a whitelist that maps public names like price to the real column, L_SystemPrice. Anything else gets a 400. I backed this with indexes. EXPLAIN showed the city-plus-price search scanning about thirty-four thousand rows. With a composite index on city and price it scans about seven hundred, and the measured time dropped from about four hundred thirty milliseconds to under four.

**8:15 · Clip 2C**

The bug I want to show came from the data, not from my logic. While testing the open house calendar I opened September, the busiest month, and two things went wrong. The page tried to render more than thirteen thousand events at once, and React logged a warning: two children with the same key. I started with the warning, because it named the exact keys: two open house IDs. Those IDs are the table's primary key, so duplicates should have been impossible. I called the API directly and counted. The response had two more rows than the open house table has for that month. So my query was producing the duplicates. The calendar endpoint joins open houses to properties on the listing ID to get the address. I checked that assumption with a GROUP BY and found three listing IDs stored twice in the property table. Each duplicated property row doubled its open house in the join. The fix is in SQL: only the lowest-ID property row for a listing is allowed to join. The listing grids had the same hidden problem, so they now use the table's primary key as the React key. Then I fixed the size problem by previewing three events per day with a paged day list. I added regression tests, including one against real MySQL that checks the busiest day returns each event exactly once. The lesson: check assumptions about inherited data with a query.

### Part 3: Code walkthrough

**10:00 · Clip 3A**

The most complex piece of my code is the natural language search route, because it has to treat an AI model as untrusted input. I'll walk through it from top to bottom. First, the system prompt. It tells Claude to return only a JSON object with eight fields: city, ZIP, minimum and maximum price, beds, baths, and a year-built range. It has to use null for anything the request doesn't state, and words like cheap or big are explicitly not numbers. Along with the prompt I send a JSON schema, so the response is forced into that shape. The route starts by validating the request. The query must be a non-empty string of at most five hundred characters. If the API key is missing, or the Anthropic call fails for any reason, like a rate limit, a timeout or a bad key, the user gets a 503 with a friendly message and the details only go to the server log. Then the important part: sanitize. Even with a schema, I don't trust what comes back. This function drops anything that is null, the wrong type, or out of range. It trims and lowercases the city so it matches the normalized comparison in SQL. It rounds numbers. And if Claude returns an inverted range, like a minimum price above the maximum, it drops both ends. What survives goes through parseSearch, the exact validator the regular search uses, and then buildWhere. So the backend has one validation path and one query builder, and AI output can't reach SQL without going through both. If nothing useful was extracted, the route returns a normal 200 with a message asking for a city, a price or a bedroom count. Otherwise it returns the matches plus an interpreted object. The frontend uses that object as the filters for the normal search and shows them as chips.

**12:15 · Clip 3B**

For testing, the backend has 182 tests using Jest and Supertest. Most of them inject a mock database pool into the Express app, so they run in under a second and test my logic: every filter, pagination, validation errors, 404s and database failures. A second group runs against the real MySQL container behind an environment flag. Those catch things mocks can't, like how values bind in real queries, and the duplicate-row bug I described. For the natural language route I mock the Anthropic SDK. That lets me feed it bad model output on purpose, like nulls, wrong types and inverted ranges, and assert that none of it reaches the query. The frontend has 150 tests with React Testing Library. They mock fetch and test what the user sees: the filters, pagination edge cases, photo data that is missing or malformed, the lightbox keyboard handling, the plain-language search, and race conditions like a slow response arriving after a newer search. Coverage is about 98 percent of statements on the backend and 82 on the frontend, against a target of 70. The frontend number fell with the redesign, because the new map and page transitions need a real browser to test. Lint passes in both projects. The tests I value most are the regression tests: each one is tied to a bug that actually happened or to a debug challenge from the guide.

**14:00 · Clip 3C**

With more time, there are four things I would change. First, pagination uses LIMIT and OFFSET, which gets slower on deep pages, so I'd move to cursor-based pagination. Second, the calendar endpoint returns every event in the range with its full JSON blob, about twenty-four megabytes for the busiest month, so I'd return only the fields the calendar needs. Third, the map only shows the twenty homes on the current page. I'd add a bounding-box filter to the API so that moving the map searches that area. Fourth, I'd deploy it, and move the frontend to TypeScript so the API shapes are checked at compile time. That's the project. Thank you, and I'm happy to take questions.

# Recording plan

**Format.** One silent screen clip per row of the running order below, recorded as a 1600×900 region at 30 frames a second and cut to its exact length. Only page content is recorded: no browser tab strip, address bar, bookmarks, mouse pointer or click markers. Narration is recorded separately in your own voice and laid over the stitched video.

**How a clip is recorded.** The browser actions are loaded into the page as a timed script and run on their own, so no automation banner is on screen. VS Code runs with a separate profile and Terminal uses two windows of its own, so your normal editor and terminal setup are untouched.

| Step | Command (from `recordings/tools/`) |
| --- | --- |
| Serve the tools and the diagram to the browser | `python3 -m http.server 8765 --bind 127.0.0.1` |
| Open and place the windows a clip needs | `node record.js prepare <clip>` |
| Arm the page for a clip (run the printed JavaScript in the tab) | `node record.js snippet <clip>` |
| Record (or rehearse with `--dry`) | `node record.js take <clip> --start-at <ms>` |
| Join all clips | `node record.js stitch` (writes `recordings/idx-week12-silent.mp4`) |

**Running order:** 1A, 1B, 1C, 1D1, 1D2, 1E, 1F, 1G, 2A, 2B, 2C, 3A, 3B, 3C. 15:00 total. Clip 1D is recorded in two takes (1D1, 1D2) because it includes a browser refresh.

**Before recording.**

1. Backend, frontend and the MySQL container running; `curl http://127.0.0.1:5000/api/health` returns connected.
2. Do Not Disturb on; nothing else moved onto the recording monitor during a take.
3. macOS AirPlay Receiver also listens on port 5000, so with the backend down the error in clip 1G reads "HTTP 403". Turning AirPlay Receiver off for the recording gives the plain connection error instead.

**Numbers to re-check if the data is reloaded before recording.** The script quotes values from the tables loaded on 2026-12-06, re-checked on 2026-12-10: 55,212 listings; 723 Irvine results over 37 pages, cheapest $399,000; the 7-result filter and the 117 Gemstone listing (43 photos, open house Saturday, September 19); September 2026 as the busy calendar month, the 26th with "+194 more", and 651 West Cliff St; 3 results for the described search. Test figures: backend 182 tests at 98% statement coverage, frontend 150 tests at 82%.
