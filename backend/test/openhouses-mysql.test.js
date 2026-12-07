// Integration test for GET /api/openhouses against the imported MLS tables (read-only); skipped unless RUN_MYSQL_TESTS=1.
// It reads the real tables instead of a temporary fixture because the query refers to
// rets_property twice, which MySQL does not allow for TEMPORARY tables.
const mysql = require('mysql2/promise');
const request = require('supertest');
const { database } = require('../src/config');
const createApp = require('../src/app');
const describeMysql = process.env.RUN_MYSQL_TESTS === '1' ? describe : describe.skip;

describeMysql('real MySQL open house calendar behavior', () => {
  let db, app;
  beforeAll(async () => {
    db = await mysql.createConnection(database);
    app = createApp(db, { info: jest.fn(), error: jest.fn() });
  });
  afterAll(async () => { if (db) await db.end(); });

  // rets_property holds a few listings twice. A plain join on L_ListingID returns their
  // open houses twice, so the response is compared with the event table itself.
  test('the busiest day returns each event exactly once', async () => {
    const [[busiest]] = await db.query(
      "SELECT DATE_FORMAT(OpenHouseDate, '%Y-%m-%d') AS day, COUNT(*) AS total FROM rets_openhouse GROUP BY OpenHouseDate ORDER BY total DESC, OpenHouseDate ASC LIMIT 1",
    );
    expect(busiest).toBeDefined();
    const response = await request(app).get(`/api/openhouses?startDate=${busiest.day}&endDate=${busiest.day}`).expect(200);
    const ids = response.body.map(event => event.id);
    expect(ids).toHaveLength(Number(busiest.total));
    expect(new Set(ids).size).toBe(ids.length);
    expect(response.body.every(event => event.OpenHouseDate === busiest.day)).toBe(true);
  });
});
