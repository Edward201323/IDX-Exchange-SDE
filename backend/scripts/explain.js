// Read-only Week 9 verification of the most complex supported filter query.
const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../src/db');
const { parseSearch, buildWhere } = require('../src/search');

async function main() {
  const params = { city: 'Irvine', zipcode: '92618', minPrice: '300000', maxPrice: '2000000', beds: '3', baths: '2' };
  const { sql, values } = buildWhere(parseSearch(params).filters);
  const statement = `SELECT * FROM rets_property${sql} ORDER BY id ASC LIMIT 20`;
  const [plan] = await pool.execute(`EXPLAIN ${statement}`, values);
  const [analyze] = await pool.execute(`EXPLAIN ANALYZE ${statement}`, values);
  const [countPlan] = await pool.execute(`EXPLAIN SELECT COUNT(*) FROM rets_property${sql}`, values);
  const [indexes] = await pool.query('SHOW INDEXES FROM rets_property');
  const [[counts]] = await pool.query('SELECT (SELECT COUNT(*) FROM rets_property) AS properties, (SELECT COUNT(*) FROM rets_openhouse) AS openHouses');
  const report = { capturedAt: new Date().toISOString(), params, statement, values, counts, plan, countPlan, analyze, indexes };
  await fs.writeFile(path.resolve(__dirname, '../../docs/week-9-query-plan.json'), JSON.stringify(report, null, 2) + '\n');
  console.info(JSON.stringify({ counts, plan, countPlan, analyze }, null, 2));
}

main().catch(error => { console.error('EXPLAIN failed:', error.code || 'DATABASE_ERROR'); process.exitCode = 1; }).finally(() => pool.end());
