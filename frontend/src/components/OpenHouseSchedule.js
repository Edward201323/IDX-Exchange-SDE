function dateLabel(value) {
  // Dates represent the property's calendar day, not the visitor's time zone.
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return 'Date unavailable';
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return 'Date unavailable';
  return date.toLocaleDateString('en-US', { dateStyle: 'full', timeZone: 'UTC' });
}

function timeLabel(value) {
  const match = typeof value === 'string' && /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return 'Time unavailable';
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function remarks(value) {
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value;
    return typeof data?.OpenHouseRemarks === 'string' ? data.OpenHouseRemarks : '';
  } catch { return ''; }
}

export default function OpenHouseSchedule({ events }) {
  return <section aria-labelledby="open-houses-title"><h2 id="open-houses-title">Open houses</h2>
    {events.length ? <><p>Times are local to the property.</p><ul className="open-house-list">{events.map((event, i) => <li key={event.id ?? i}>
      <h3>{dateLabel(event.OpenHouseDate)}</h3>
      <p>{timeLabel(event.OH_StartTime)} – {timeLabel(event.OH_EndTime)}</p>
      {remarks(event.all_data) && <p>{remarks(event.all_data)}</p>}
    </li>)}</ul></> : <p>No open houses scheduled</p>}
  </section>;
}
