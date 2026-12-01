// Unit tests for POST /api/search/natural with the Anthropic SDK and DB mocked.
jest.mock('@anthropic-ai/sdk', () => {
  const create = jest.fn();
  function Anthropic() { return { messages: { create } }; }
  Anthropic._create = create;
  return Anthropic;
});
const request = require('supertest');
const Anthropic = require('@anthropic-ai/sdk');
const createApp = require('../src/app');

const mockCreate = Anthropic._create;
let db;
let app;
let logger;

function claudeReturns(extracted) {
  mockCreate.mockResolvedValue({ content: [{ type: 'text', text: typeof extracted === 'string' ? extracted : JSON.stringify(extracted) }] });
}

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  // backend/.env may override the model locally; the default-model assertion must not see it.
  delete process.env.ANTHROPIC_MODEL;
  db = { execute: jest.fn() };
  logger = { info: jest.fn(), error: jest.fn() };
  app = createApp(db, logger);
});
afterAll(() => { delete process.env.ANTHROPIC_API_KEY; });

test('extracted filters run the parameterized search and are echoed back', async () => {
  claudeReturns({ city: 'Beverly Hills', zipcode: null, minPrice: null, maxPrice: 800000, beds: 3, baths: 2, minYearBuilt: 2000, maxYearBuilt: null });
  db.execute.mockResolvedValueOnce([[{ total: 2 }]]).mockResolvedValueOnce([[{ id: 1 }, { id: 2 }]]);
  const response = await request(app).post('/api/search/natural').send({ query: '3 bed 2 bath in Beverly Hills under $800k built after 2000' });
  expect(response.status).toBe(200);
  expect(response.body).toEqual({
    total: 2, limit: 20, offset: 0, results: [{ id: 1 }, { id: 2 }],
    interpreted: { city: 'beverly hills', maxPrice: 800000, beds: 3, baths: 2, minYearBuilt: 2000 },
  });
  expect(db.execute.mock.calls[0][0]).toContain('LOWER(TRIM(L_City)) = ? AND L_SystemPrice <= ? AND L_Keyword2 >= ? AND LM_Dec_3 >= ? AND YearBuilt >= ?');
  expect(db.execute.mock.calls[0][1]).toEqual(['beverly hills', 800000, 3, 2, 2000]);
  expect(db.execute.mock.calls[1][1]).toEqual(['beverly hills', 800000, 3, 2, 2000, '20', '0']);
  const requestShape = mockCreate.mock.calls[0][0];
  expect(requestShape.model).toBe('claude-sonnet-5');
  expect(requestShape.output_config.format.type).toBe('json_schema');
});

test('city casing and whitespace from Claude are normalized to match the database', async () => {
  claudeReturns({ city: '  IRVINE  ', zipcode: null, minPrice: null, maxPrice: null, beds: null, baths: null, minYearBuilt: null, maxYearBuilt: null });
  db.execute.mockResolvedValueOnce([[{ total: 1 }]]).mockResolvedValueOnce([[{ id: 9 }]]);
  const response = await request(app).post('/api/search/natural').send({ query: 'homes in irvine' });
  expect(response.status).toBe(200);
  expect(db.execute.mock.calls[0][1]).toEqual(['irvine']);
  expect(response.body.interpreted).toEqual({ city: 'irvine' });
});

test('regression: null numeric fields are stripped before query-building', async () => {
  // The guide's debug challenge: "cheap houses with lots of space" yields nulls
  // everywhere; passing them through would produce "L_SystemPrice >= null" SQL.
  claudeReturns({ city: null, zipcode: null, minPrice: null, maxPrice: null, beds: null, baths: null, minYearBuilt: null, maxYearBuilt: null });
  const response = await request(app).post('/api/search/natural').send({ query: 'cheap houses with lots of space' });
  expect(response.status).toBe(200);
  expect(response.body.results).toEqual([]);
  expect(response.body.interpreted).toEqual({});
  expect(response.body.message).toMatch(/couldn't identify/i);
  expect(db.execute).not.toHaveBeenCalled();
});

test.each([
  ['non-object output', '"just a string"'],
  ['non-JSON output', 'Sure! Here are your filters: city=Irvine'],
  ['garbage values', { city: 42, zipcode: 'ABCDE', minPrice: 'cheap', maxPrice: -5, beds: 'many', baths: Infinity, minYearBuilt: 'new', maxYearBuilt: 123456 }],
])('unusable Claude output (%s) returns a helpful message, not a 500', async (_name, payload) => {
  claudeReturns(payload);
  const response = await request(app).post('/api/search/natural').send({ query: 'something nice' });
  expect(response.status).toBe(200);
  expect(response.body.message).toEqual(expect.any(String));
  expect(db.execute).not.toHaveBeenCalled();
});

test('inverted price range from Claude is dropped instead of erroring', async () => {
  claudeReturns({ city: 'Tustin', zipcode: null, minPrice: 900000, maxPrice: 100000, beds: null, baths: null, minYearBuilt: null, maxYearBuilt: null });
  db.execute.mockResolvedValueOnce([[{ total: 0 }]]).mockResolvedValueOnce([[]]);
  const response = await request(app).post('/api/search/natural').send({ query: 'tustin homes' });
  expect(response.status).toBe(200);
  expect(response.body.interpreted).toEqual({ city: 'tustin' });
});

test('missing API key returns 503 without calling Anthropic', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const response = await request(app).post('/api/search/natural').send({ query: 'homes in irvine' });
  expect(response.status).toBe(503);
  expect(response.body.error).toMatch(/not configured/i);
  expect(mockCreate).not.toHaveBeenCalled();
});

test('Anthropic API failures return 503 without leaking details', async () => {
  mockCreate.mockRejectedValue(Object.assign(new Error('secret internals'), { status: 429 }));
  const response = await request(app).post('/api/search/natural').send({ query: 'homes in irvine' });
  expect(response.status).toBe(503);
  expect(JSON.stringify(response.body)).not.toContain('secret internals');
  expect(logger.error).toHaveBeenCalledWith('Natural search failed:', 429);
  expect(db.execute).not.toHaveBeenCalled();
});

test.each([
  [{}], [{ query: '' }], [{ query: '   ' }], [{ query: 42 }], [{ query: 'a'.repeat(501) }],
])('invalid body %j is rejected with 400 before calling Anthropic', async (body) => {
  const response = await request(app).post('/api/search/natural').send(body);
  expect(response.status).toBe(400);
  expect(response.body.error).toEqual(expect.any(String));
  expect(mockCreate).not.toHaveBeenCalled();
});

test('malformed JSON bodies return 400, not a database error', async () => {
  const response = await request(app).post('/api/search/natural').set('Content-Type', 'application/json').send('{"query":');
  expect(response.status).toBe(400);
  expect(response.body.error).toMatch(/valid JSON/);
});

test('database failures still return the safe 500 shape', async () => {
  claudeReturns({ city: 'Irvine', zipcode: null, minPrice: null, maxPrice: null, beds: null, baths: null, minYearBuilt: null, maxYearBuilt: null });
  db.execute.mockRejectedValue(new Error('SQL with a secret'));
  const response = await request(app).post('/api/search/natural').send({ query: 'homes in irvine' });
  expect(response.status).toBe(500);
  expect(response.body).toEqual({ error: 'Unable to complete the database request' });
});
