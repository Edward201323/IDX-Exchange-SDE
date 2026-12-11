import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchOpenHousesInRange } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// One MLS weekend can put thousands of open houses on a single day, so a month cell
// previews a few and the rest open in a paged list below the calendar.
const EVENTS_PER_CELL = 3;
const DAY_LIST_PAGE = 50;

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

function fullDateLabel(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', { dateStyle: 'full', timeZone: 'UTC' });
}

// One open house: a link to its property, or plain text when the event has no listing ID.
function EventEntry({ event }) {
  const details = <>
    <span className="calendar-event-time">{timeLabel(event.OH_StartTime)}</span>
    <span className="calendar-event-address">{event.L_Address || 'Address unavailable'}</span>
  </>;
  return typeof event.L_ListingID === 'string' && event.L_ListingID
    ? <Link to={`/property/${encodeURIComponent(event.L_ListingID)}`} title={remarks(event.all_data) || undefined}>{details}</Link>
    : <span>{details}</span>;
}

export default function OpenHouseCalendarPage({ initialMonth }) {
  usePageTitle('Open houses');
  const today = new Date();
  const [month, setMonth] = useState(initialMonth ?? { year: today.getFullYear(), index: today.getMonth() });
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', events: [] });
  // { key: 'YYYY-MM-DD', shown: count } while one day's full list is open below the calendar.
  const [expanded, setExpanded] = useState(null);
  const dayHeading = useRef(null);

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

  // Grouped once per response: a busy month carries thousands of events.
  const byDay = useMemo(() => {
    const days = new Map();
    for (const event of state.events) {
      const key = dayKey(event.OpenHouseDate);
      if (!key) continue;
      if (!days.has(key)) days.set(key, []);
      days.get(key).push(event);
    }
    return days;
  }, [state.events]);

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
    setExpanded(null);
  }

  const expandedKey = expanded?.key;
  const dayEvents = expandedKey ? byDay.get(expandedKey) ?? [] : [];
  // The list opens below the calendar, so move focus (and the viewport) to its heading.
  useEffect(() => { if (expandedKey) dayHeading.current?.focus(); }, [expandedKey]);
  function showDay(key) {
    if (expandedKey === key) dayHeading.current?.focus();
    else setExpanded({ key, shown: DAY_LIST_PAGE });
  }

  function renderDay(day) {
    const key = `${month.year}-${pad(month.index + 1)}-${pad(day)}`;
    const events = byDay.get(key) ?? [];
    const hidden = events.length - EVENTS_PER_CELL;
    return <>
      <span className="calendar-date">{day}</span>
      <ul className="calendar-events">{events.slice(0, EVENTS_PER_CELL).map((event, i) => <li key={event.id ?? i}><EventEntry event={event} /></li>)}</ul>
      {hidden > 0 && <button className="calendar-more" aria-expanded={expandedKey === key} onClick={() => showDay(key)}>+{hidden.toLocaleString('en-US')} more</button>}
    </>;
  }

  return <main className="page calendar-page">
    <header className="page-heading"><h1>Open houses</h1><p>Select an open house to see the property. Times are local to each property.</p></header>
    <div className="calendar-toolbar">
      <button className="secondary-button" onClick={() => changeMonth(-1)}>Previous month</button>
      <h2>{monthLabel}</h2>
      <button className="secondary-button" onClick={() => changeMonth(1)}>Next month</button>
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
          : <td key={column}>{renderDay(day)}</td>)}
        </tr>)}</tbody>
      </table>
      {dayEvents.length > 0 && <section className="calendar-day" aria-labelledby="calendar-day-title">
        <div className="calendar-day-heading">
          <h3 id="calendar-day-title" ref={dayHeading} tabIndex={-1}>{dayEvents.length.toLocaleString('en-US')} open houses on {fullDateLabel(expandedKey)}</h3>
          <button className="text-button" onClick={() => setExpanded(null)}>Close</button>
        </div>
        <ul className="calendar-events">{dayEvents.slice(0, expanded.shown).map((event, i) => <li key={event.id ?? i}><EventEntry event={event} /></li>)}</ul>
        {dayEvents.length > expanded.shown && <button className="secondary-button" onClick={() => setExpanded({ key: expandedKey, shown: expanded.shown + DAY_LIST_PAGE })}>Show {Math.min(DAY_LIST_PAGE, dayEvents.length - expanded.shown)} more</button>}
      </section>}
    </>}
  </main>;
}
