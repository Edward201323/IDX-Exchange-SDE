// Route mounted at /api/openhouses: open house events across all listings for a
// calendar view, filtered by a required startDate/endDate range.
const express = require('express');
const { ValidationError } = require('../search');

// The calendar requests one visible month at a time; two months of headroom keeps
// a single response bounded no matter how the range is chosen.
const MAX_RANGE_DAYS = 62;

// Parses one YYYY-MM-DD parameter into a UTC Date, rejecting impossible calendar days.
function parseDate(input, name) {
  const value = input[name];
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ValidationError(`${name} is required in YYYY-MM-DD format`);
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new ValidationError(`${name} must be a real calendar date`);
  }
  return date;
}

module.exports = function openHousesRoute(db) {
  const router = express.Router();
  // GET /api/openhouses?startDate=&endDate=: events in the inclusive date range,
  // each joined with its listing's display fields. A range with no events is [].
  router.get('/', async (req, res, next) => {
    try {
      for (const name of Object.keys(req.query)) {
        if (name !== 'startDate' && name !== 'endDate') {
          throw new ValidationError(`Unknown query parameter: ${name}`);
        }
      }
      const start = parseDate(req.query, 'startDate');
      const end = parseDate(req.query, 'endDate');
      if (start > end) throw new ValidationError('startDate must not be after endDate');
      if (end - start > MAX_RANGE_DAYS * 86400000) {
        throw new ValidationError(`The date range must be at most ${MAX_RANGE_DAYS} days`);
      }
      // DATE_FORMAT returns plain YYYY-MM-DD strings so the calendar day never
      // shifts with the server's time zone. LEFT JOIN keeps events whose listing
      // is missing; the frontend falls back for absent display fields.
      // The MLS export repeats a few listings, so only the lowest-id property row
      // may join; otherwise those listings' events would come back twice.
      const [events] = await db.execute(
        `SELECT oh.id, oh.L_ListingID, DATE_FORMAT(oh.OpenHouseDate, '%Y-%m-%d') AS OpenHouseDate,
                oh.OH_StartTime, oh.OH_EndTime, oh.all_data,
                p.L_Address, p.L_City, p.L_State, p.L_SystemPrice
         FROM rets_openhouse oh
         LEFT JOIN rets_property p ON p.L_ListingID = oh.L_ListingID
           AND NOT EXISTS (SELECT 1 FROM rets_property d WHERE d.L_ListingID = p.L_ListingID AND d.id < p.id)
         WHERE oh.OpenHouseDate >= ? AND oh.OpenHouseDate <= ?
         ORDER BY oh.OpenHouseDate ASC, oh.OH_StartTime ASC, oh.id ASC`,
        [req.query.startDate, req.query.endDate],
      );
      res.json(events);
    } catch (error) {
      next(error);
    }
  });
  return router;
};
