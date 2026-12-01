# Optional Deployment (Appendix B)

Deployment is optional in the guide but documented here end-to-end. Both paths need accounts/credentials a human must create, so this is a runbook, not something the repo can do by itself.

## Option A — Simple (recommended)

| Tier | Service | Notes |
| --- | --- | --- |
| Database | Railway MySQL (or PlanetScale) | Import `rets_property.sql` / `rets_openhouse.sql`, then re-run `backend/scripts/indexes.js` |
| Backend | Render (free tier) | Root dir `backend/`, build `npm ci`, start `npm start` |
| Frontend | Vercel | Root dir `frontend/`, framework preset Create React App |

### Steps

1. **Database** — create a MySQL 8 instance; import both SQL dumps (`mysql -h <host> -u <user> -p <db> < sql/rets_property.sql`, same for openhouses); run `DB_HOST=... DB_USER=... DB_PASSWORD=... DB_NAME=... node backend/scripts/indexes.js` to recreate the indexes.
2. **Backend (Render)** — new Web Service from this repo, root `backend/`. Environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `PORT` (Render injects it; the server already reads `process.env.PORT`), `CORS_ORIGIN=https://<your-vercel-domain>`, `ANTHROPIC_API_KEY` (natural-language search), optional `ANTHROPIC_MODEL`.
3. **Frontend (Vercel)** — root `frontend/`. The CRA dev proxy does **not** apply to production builds, so API calls must be absolute in production: set `REACT_APP_API_BASE_URL=https://<your-render-service>.onrender.com` and have `api/client.js` prefix requests with it when defined (one-line change: `const BASE = process.env.REACT_APP_API_BASE_URL || '';`). Also set `REACT_APP_GOOGLE_MAPS_API_KEY`, and add the Vercel domain to the Maps key's website restrictions.
4. **Smoke test** — `GET https://<render>/api/health` returns `{status:"ok"}`; load the Vercel site, run a search, open a detail page, run a natural-language search.

## Option B — Full cloud

Same steps with: database → PlanetScale, backend → Railway, frontend → Netlify (set the same env vars; on Netlify use `REACT_APP_*` build environment variables and a `_redirects` file with `/* /index.html 200` for client-side routing).

## Gotchas

- **Client-side routing:** any static host needs an SPA fallback to `index.html` (Vercel handles CRA automatically; Netlify needs `_redirects`).
- **Secrets:** never commit `.env`; both hosting dashboards hold the real values. The browser Maps key is public by design — protect it with HTTP-referrer + API restrictions instead.
- **Free-tier cold starts:** Render free services sleep; the first request after idle takes ~30s. Mention this before a live demo or keep the service warm.
- **MySQL SSL:** PlanetScale requires TLS — add `ssl: { rejectUnauthorized: true }` to the pool config when using it.
