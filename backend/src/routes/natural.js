// POST /api/search/natural: Claude extracts structured filters from a plain-English
// query. Extracted values are treated as untrusted input — they are sanitized here,
// then revalidated by the same parseSearch/buildWhere path the normal search uses.
const express = require('express');
const { parseSearch, buildWhere, ValidationError } = require('../search');

// The internship guide names claude-sonnet-4-20250514, but that model was retired
// in June 2026. claude-sonnet-5 is its documented replacement.
const DEFAULT_MODEL = 'claude-sonnet-5';
const MAX_QUERY_LENGTH = 500;

const SYSTEM_PROMPT = `You extract real-estate search filters from a buyer's plain-English request.
Return ONLY a JSON object with exactly these keys — no prose, no markdown fences:
{"city": string|null, "zipcode": string|null, "minPrice": number|null, "maxPrice": number|null, "beds": number|null, "baths": number|null, "minYearBuilt": number|null, "maxYearBuilt": number|null}
Rules:
- Use null for anything the request does not state. Never guess or invent values.
- Prices are US dollars as plain numbers ("$500k" -> 500000, "under 1.2 million" -> maxPrice 1200000).
- "cheap", "affordable", "big", "lots of space" are NOT numbers — leave those fields null.
- beds/baths are minimums ("3 bed" -> beds 3). zipcode is a five-digit string.
- "built after 2000" -> minYearBuilt 2000; "pre-war", "older than X" -> maxYearBuilt when a year is stated.
- Ignore requested features with no matching field (pool, garage, views, ...).`;

// Structured-output schema: forces valid JSON with exactly the keys above.
const FILTER_SCHEMA = {
  type: 'object',
  properties: Object.fromEntries([
    ['city', 'string'], ['zipcode', 'string'], ['minPrice', 'number'], ['maxPrice', 'number'],
    ['beds', 'integer'], ['baths', 'number'], ['minYearBuilt', 'integer'], ['maxYearBuilt', 'integer'],
  ].map(([name, type]) => [name, { anyOf: [{ type }, { type: 'null' }] }])),
  required: ['city', 'zipcode', 'minPrice', 'maxPrice', 'beds', 'baths', 'minYearBuilt', 'maxYearBuilt'],
  additionalProperties: false,
};

// Lazily constructed so tests can mock the SDK before the first request.
let client;
function getClient() {
  if (!client) {
    const Anthropic = require('@anthropic-ai/sdk');
    client = new Anthropic();
  }
  return client;
}

// Converts Claude's output into the string map parseSearch expects, dropping
// anything null, mistyped, or out of range instead of failing the request.
// Claude regularly returns null for fields it could not extract (the guide's
// debug challenge): nulls must never reach the query builder.
function sanitize(extracted) {
  if (!extracted || typeof extracted !== 'object' || Array.isArray(extracted)) return {};
  const input = {};
  if (typeof extracted.city === 'string' && extracted.city.trim() &&
      extracted.city.trim().length <= 50 && !/[\x00-\x1f\x7f]/.test(extracted.city)) {
    // trim + lowercase mirrors the LOWER(TRIM(L_City)) comparison in buildWhere,
    // so "  Beverly Hills " from Claude still matches rows stored as "BEVERLY HILLS".
    input.city = extracted.city.trim().toLowerCase();
  }
  if (typeof extracted.zipcode === 'string' && /^\d{5}$/.test(extracted.zipcode.trim())) {
    input.zipcode = extracted.zipcode.trim();
  }
  const ranges = { minPrice: [0, 2147483647], maxPrice: [0, 2147483647], beds: [0, 1000], baths: [0, 999.9], minYearBuilt: [1000, 9999], maxYearBuilt: [1000, 9999] };
  for (const [name, [min, max]] of Object.entries(ranges)) {
    const value = Number(extracted[name]);
    if (extracted[name] === null || extracted[name] === undefined || !Number.isFinite(value) || value < min || value > max) continue;
    // parseSearch re-parses from strings with per-field decimal rules; integers only here.
    input[name] = String(name === 'baths' ? Math.round(value * 10) / 10 : Math.round(value));
  }
  // Claude can return inverted ranges; drop both ends rather than erroring.
  for (const [low, high] of [['minPrice', 'maxPrice'], ['minYearBuilt', 'maxYearBuilt']]) {
    if (input[low] !== undefined && input[high] !== undefined && Number(input[low]) > Number(input[high])) {
      delete input[low];
      delete input[high];
    }
  }
  return input;
}

module.exports = function naturalSearchRoute(db, logger = console) {
  const router = express.Router();
  router.post('/natural', express.json({ limit: '10kb' }), async (req, res, next) => {
    try {
      const query = req.body?.query;
      if (typeof query !== 'string' || !query.trim()) {
        throw new ValidationError('query must be a non-empty string');
      }
      if (query.length > MAX_QUERY_LENGTH) {
        throw new ValidationError(`query must be at most ${MAX_QUERY_LENGTH} characters`);
      }
      if (!process.env.ANTHROPIC_API_KEY) {
        return res.status(503).json({ error: 'Natural language search is not configured yet. Add ANTHROPIC_API_KEY to the backend environment.' });
      }

      let message;
      try {
        message = await getClient().messages.create({
          model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
          max_tokens: 1024,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: query.trim() }],
          output_config: { format: { type: 'json_schema', schema: FILTER_SCHEMA } },
        });
      } catch (error) {
        logger.error('Natural search failed:', error.status || error.code || 'ANTHROPIC_ERROR');
        return res.status(503).json({ error: 'The smart search service is temporarily unavailable. Please try again in a moment.' });
      }

      let extracted;
      try {
        extracted = JSON.parse(message.content?.find(block => block.type === 'text')?.text ?? '');
      } catch {
        extracted = null;
      }
      const { filters, limit, offset } = parseSearch(sanitize(extracted));
      if (!Object.values(filters).some(value => value !== undefined)) {
        return res.json({ total: 0, limit, offset, results: [], interpreted: {}, message: "We couldn't identify any search filters in that. Try mentioning a city, price range, or number of bedrooms." });
      }

      const { sql, values } = buildWhere(filters);
      const [[{ total }]] = await db.execute(`SELECT COUNT(*) AS total FROM rets_property${sql}`, values);
      const [results] = await db.execute(
        `SELECT * FROM rets_property${sql} ORDER BY id ASC LIMIT ? OFFSET ?`,
        [...values, String(limit), String(offset)],
      );
      const interpreted = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined));
      res.json({ total: Number(total), limit, offset, results, interpreted });
    } catch (error) {
      next(error);
    }
  });
  // Body-parser failures (malformed JSON, oversized payloads) are client errors,
  // not database errors, so translate them before the central 500 handler runs.
  router.use((error, _req, res, next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
    next(error);
  });
  return router;
};
