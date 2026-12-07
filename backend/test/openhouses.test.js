// Unit tests for GET /api/openhouses (date-range validation, binding, ordering) against a mocked DB.
const request = require('supertest');
const createApp = require('../src/app');

let db, app;
beforeEach(() => {
  db = { execute: jest.fn() };
  app = createApp(db, { info: jest.fn(), error: jest.fn() });
});

test('returns events in the range ordered by date, start time, and id', async () => {
  const events = [
    { id: 1, L_ListingID: '100', OpenHouseDate: '2026-12-05', OH_StartTime: '10:00:00', L_Address: 'Garden Lane' },
    { id: 2, L_ListingID: '200', OpenHouseDate: '2026-12-05', OH_StartTime: '13:00:00', L_Address: 'Sunset Ave' },
  ];
  db.execute.mockResolvedValueOnce([events]);
  await request(app).get('/api/openhouses?startDate=2026-12-01&endDate=2026-12-31').expect(200, events);
  const [sql, values] = db.execute.mock.calls[0];
  expect(sql).toContain('WHERE oh.OpenHouseDate >= ? AND oh.OpenHouseDate <= ?');
  expect(sql).toContain('ORDER BY oh.OpenHouseDate ASC, oh.OH_StartTime ASC, oh.id ASC');
  expect(sql).toContain('LEFT JOIN rets_property');
  // Duplicated listing rows must not multiply events (verified against MySQL in openhouses-mysql.test.js).
  expect(sql).toContain('NOT EXISTS (SELECT 1 FROM rets_property d WHERE d.L_ListingID = p.L_ListingID AND d.id < p.id)');
  expect(values).toEqual(['2026-12-01', '2026-12-31']);
});

test('a valid range without events returns an empty array, not an error', async () => {
  db.execute.mockResolvedValueOnce([[]]);
  await request(app).get('/api/openhouses?startDate=2026-02-01&endDate=2026-02-28').expect(200, []);
});

test('a single-day range is allowed', async () => {
  db.execute.mockResolvedValueOnce([[]]);
  await request(app).get('/api/openhouses?startDate=2026-12-25&endDate=2026-12-25').expect(200, []);
});

test.each([
  '', 'startDate=2026-12-01', 'endDate=2026-12-31',
  'startDate=12/01/2026&endDate=2026-12-31',
  'startDate=2026-12-1&endDate=2026-12-31',
  'startDate=2026-13-01&endDate=2026-12-31',
  'startDate=2026-02-30&endDate=2026-03-01',
  'startDate=2026-12-31&endDate=2026-12-01',
  'startDate=2026-01-01&endDate=2026-12-31',
  'startDate=2026-12-01&endDate=2026-12-31&limit=5',
  'startDate=2026-12-01&startDate=2026-12-02&endDate=2026-12-31',
])('rejects invalid query "%s" before accessing MySQL', async query => {
  const response = await request(app).get(`/api/openhouses?${query}`);
  expect(response.status).toBe(400);
  expect(response.body.error).toEqual(expect.any(String));
  expect(db.execute).not.toHaveBeenCalled();
});

test('database failures return safe JSON', async () => {
  db.execute.mockRejectedValueOnce(new Error('SQL containing a secret'));
  const response = await request(app).get('/api/openhouses?startDate=2026-12-01&endDate=2026-12-31');
  expect(response.status).toBe(500);
  expect(response.body).toEqual({ error: 'Unable to complete the database request' });
});
