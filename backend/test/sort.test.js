// Unit tests for GET /api/properties sorting (sortBy/sortOrder) against a mocked DB.
const request = require('supertest');
const createApp = require('../src/app');

let db;
let app;
beforeEach(() => {
  db = { execute: jest.fn() };
  app = createApp(db, { error: jest.fn() });
  db.execute.mockResolvedValueOnce([[{ total: 3 }]]).mockResolvedValueOnce([[]]);
});

test.each([
  ['price', 'L_SystemPrice'],
  ['date', 'ListingContractDate'],
  ['sqft', 'LM_Int2_3'],
  ['beds', 'L_Keyword2'],
])('sortBy=%s orders by the real %s column ascending with an id tiebreaker', async (sortBy, column) => {
  await request(app).get(`/api/properties?sortBy=${sortBy}`).expect(200);
  expect(db.execute.mock.calls[1][0]).toContain(`ORDER BY ${column} ASC, id ASC`);
  expect(db.execute.mock.calls[1][1]).toEqual(['20', '0']);
});

test('sortOrder=desc flips the direction but keeps the ascending id tiebreaker', async () => {
  await request(app).get('/api/properties?sortBy=price&sortOrder=desc').expect(200);
  expect(db.execute.mock.calls[1][0]).toContain('ORDER BY L_SystemPrice DESC, id ASC');
});

test('sortOrder=asc is accepted explicitly', async () => {
  await request(app).get('/api/properties?sortBy=date&sortOrder=asc').expect(200);
  expect(db.execute.mock.calls[1][0]).toContain('ORDER BY ListingContractDate ASC, id ASC');
});

test('omitting sort keeps the original deterministic id ordering', async () => {
  await request(app).get('/api/properties').expect(200);
  expect(db.execute.mock.calls[1][0]).toContain('ORDER BY id ASC LIMIT');
});

test('sorting does not affect the count query or filter bindings', async () => {
  await request(app).get('/api/properties?city=Irvine&sortBy=price&sortOrder=desc&limit=10&offset=20').expect(200);
  expect(db.execute.mock.calls[0][0]).not.toContain('ORDER BY');
  expect(db.execute.mock.calls[0][1]).toEqual(['irvine']);
  expect(db.execute.mock.calls[1][1]).toEqual(['irvine', '10', '20']);
});

test.each([
  'sortBy=unknown', 'sortBy=L_SystemPrice', 'sortBy=', 'sortBy=price;DROP TABLE rets_property',
  'sortBy=price&sortOrder=up', 'sortBy=price&sortOrder=ASC', 'sortBy=price&sortOrder=',
  'sortOrder=asc', 'sortBy=price&sortBy=date',
])('rejects invalid sort query %s before accessing MySQL', async (query) => {
  db.execute.mockReset();
  const response = await request(app).get(`/api/properties?${query}`);
  expect(response.status).toBe(400);
  expect(response.body.error).toEqual(expect.any(String));
  expect(db.execute).not.toHaveBeenCalled();
});
