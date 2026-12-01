import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchOpenHousesInRange } from '../api/client';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(value) { return String(value).padStart(2, '0'); }

// Events carry the property's calendar day; only the YYYY-MM-DD prefix is trusted.
function dayKey(value) {
  const match = typeof value === 'string' && /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match ? match[1] : null;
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

export default function OpenHouseCalendarPage({ initialMonth }) {
  const today = new Date();
  const [month, setMonth] = useState(initialMonth ?? { year: today.getFullYear(), index: today.getMonth() });
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', events: [] });

  // UTC keeps every day-of-month computation independent of the visitor's time zone.
  const daysInMonth = new Date(Date.UTC(month.year, month.index + 1, 0)).getUTCDate();
  const monthStart = `${month.year}-${pad(month.index + 1)}-01`;
  const monthEnd = `${month.year}-${pad(month.index + 1)}-${pad(daysInMonth)}`;
  const monthLabel = new Date(Date.UTC(month.year, month.index, 1))
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading', events: [] });
    fetchOpenHousesInRange(monthStart, monthEnd, { signal: controller.signal })
      .then(events => { if (!controller.signal.aborted) setState({ status: 'success', events }); })
      .catch(error => { if (!controller.signal.aborted) setState({ status: 'error', events: [], error: error.message }); });
    return () => controller.abort();
  }, [monthStart, monthEnd, attempt]);

  const byDay = new Map();
  for (const event of state.events) {
    const key = dayKey(event.OpenHouseDate);
    if (key) byDay.set(key, [...(byDay.get(key) ?? []), event]);
  }

  // Calendar cells: leading blanks up to the month's first weekday, then each day.
  const cells = [
    ...Array.from({ length: new Date(Date.UTC(month.year, month.index, 1)).getUTCDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  function changeMonth(step) {
    const moved = new Date(Date.UTC(month.year, month.index + step, 1));
    setMonth({ year: moved.getUTCFullYear(), index: moved.getUTCMonth() });
  }

  return <main className="calendar-page">
    <section className="intro"><p className="eyebrow">PLAN YOUR WEEKEND</p><h1>Open houses</h1><p>Browse upcoming open houses and select one to view the property. Times are local to each property.</p></section>
    <div className="calendar-toolbar">
      <button onClick={() => changeMonth(-1)}>← Previous month</button>
      <h2>{monthLabel}</h2>
      <button onClick={() => changeMonth(1)}>Next month →</button>
    </div>
    {state.status === 'loading' && <p role="status">Loading open houses…</p>}
    {state.status === 'error' && <div role="alert" className="empty-state"><h3>We couldn’t load the open houses.</h3><p>{state.error}</p><button className="primary-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    {state.status === 'success' && <>
      <p role="status">{state.events.length ? `${state.events.length.toLocaleString('en-US')} open houses in ${monthLabel}` : `No open houses scheduled in ${monthLabel}.`}</p>
      <table className="calendar">
        <caption>Open house calendar for {monthLabel}</caption>
        <thead><tr>{WEEKDAYS.map(day => <th key={day} scope="col">{day}</th>)}</tr></thead>
        <tbody>{weeks.map((week, row) => <tr key={row}>{week.map((day, column) => day === null
          ? <td key={column} className="calendar-blank" />
          : <td key={column}><span className="calendar-date">{day}</span>
            <ul className="calendar-events">{(byDay.get(`${month.year}-${pad(month.index + 1)}-${pad(day)}`) ?? []).map((event, i) =>
              <li key={event.id ?? i}>{typeof event.L_ListingID === 'string' && event.L_ListingID
                ? <Link to={`/property/${encodeURIComponent(event.L_ListingID)}`} title={remarks(event.all_data) || undefined}>
                    <span className="calendar-event-time">{timeLabel(event.OH_StartTime)}</span>
                    <span className="calendar-event-address">{event.L_Address || 'Address unavailable'}</span>
                  </Link>
                : <span><span className="calendar-event-time">{timeLabel(event.OH_StartTime)}</span>
                    <span className="calendar-event-address">{event.L_Address || 'Address unavailable'}</span></span>}
              </li>)}</ul>
          </td>)}
        </tr>)}</tbody>
      </table>
    </>}
  </main>;
}
