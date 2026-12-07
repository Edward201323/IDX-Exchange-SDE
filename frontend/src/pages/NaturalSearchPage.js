import { useEffect, useRef, useState } from 'react';
import { fetchNaturalSearch } from '../api/client';
import PropertyCard from '../components/PropertyCard';
import { propertyKey } from '../utils/property';

export const RECENT_SEARCHES_KEY = 'idx-exchange:natural-searches:v1';
const MAX_RECENT = 5;

function readRecentSearches() {
  try {
    const data = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]');
    if (!Array.isArray(data)) return [];
    return data.filter(item => typeof item === 'string' && item.trim()).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

// Human-readable summary of what Claude extracted, e.g.
// "city “beverly hills” · up to $800,000 · 3+ beds".
export function interpretedLabel(interpreted) {
  const price = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  const parts = [
    interpreted.city !== undefined && `city “${interpreted.city}”`,
    interpreted.zipcode !== undefined && `ZIP ${interpreted.zipcode}`,
    interpreted.minPrice !== undefined && `from ${price(interpreted.minPrice)}`,
    interpreted.maxPrice !== undefined && `up to ${price(interpreted.maxPrice)}`,
    interpreted.beds !== undefined && `${interpreted.beds}+ beds`,
    interpreted.baths !== undefined && `${interpreted.baths}+ baths`,
    interpreted.minYearBuilt !== undefined && `built after ${interpreted.minYearBuilt}`,
    interpreted.maxYearBuilt !== undefined && `built before ${interpreted.maxYearBuilt}`,
  ];
  return parts.filter(Boolean).join(' · ');
}

export default function NaturalSearchPage() {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [state, setState] = useState({ status: 'idle' });
  const [recent, setRecent] = useState(readRecentSearches);
  const requestId = useRef(0);
  const controller = useRef(null);

  function search(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    requestId.current += 1;
    controller.current?.abort();
    setQuery(text);
    setState({ status: 'loading' });
    // Fresh object every time so re-running the same words still refetches.
    setSubmitted({ text: trimmed });
    const next = [trimmed, ...recent.filter(item => item !== trimmed)].slice(0, MAX_RECENT);
    setRecent(next);
    try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)); } catch { /* session-only history is fine */ }
  }

  useEffect(() => {
    if (submitted === null) return undefined;
    const id = ++requestId.current;
    const abort = new AbortController();
    controller.current = abort;
    fetchNaturalSearch(submitted.text, { signal: abort.signal })
      .then(data => {
        if (!abort.signal.aborted && id === requestId.current) {
          setState({ status: 'success', ...data });
        }
      })
      .catch(error => {
        if (!abort.signal.aborted && id === requestId.current) {
          setState({ status: 'error', error: error.message });
        }
      });
    return () => abort.abort();
  }, [submitted]);

  return (
    <main className="natural-page">
      <section className="intro"><p className="eyebrow">SEARCH, BUT IN YOUR OWN WORDS</p><h1>Just ask<br /><em>for the home you want.</em></h1><p>Skip the dropdowns — describe it the way you&rsquo;d tell a friend.</p></section>
      <form className="filter-panel" onSubmit={event => { event.preventDefault(); search(query); }} aria-label="Natural language search">
        <div className="filter-heading"><h2>Describe your next home</h2><span>Powered by Claude.</span></div>
        <div className="natural-input-row">
          <label className="natural-query-label">Describe it
            <input name="query" value={query} onChange={event => setQuery(event.target.value)} maxLength={500}
              placeholder="e.g. 3 bedroom house in Irvine under $800k built after 2000" />
          </label>
          <button type="submit" className="primary-button">Search <span aria-hidden="true">↗</span></button>
        </div>
        {recent.length > 0 && (
          <div className="recent-searches" aria-label="Recent searches">
            <span className="recent-label">Recent:</span>
            {recent.map(item => <button key={item} type="button" className="search-chip" onClick={() => search(item)}>{item}</button>)}
          </div>
        )}
      </form>
      <section className="listings" aria-labelledby="natural-results-title" aria-busy={state.status === 'loading'}>
        <div className="results-heading">
          <h2 id="natural-results-title">{state.status === 'idle' ? 'Your matches will appear here' : 'Your matches'}</h2>
          <p role="status">
            {state.status === 'loading' ? 'Asking Claude…'
              : state.status === 'success' && state.interpreted && Object.keys(state.interpreted).length
                ? `Searching: ${interpretedLabel(state.interpreted)}`
                : state.status === 'success' ? 'Nothing to search yet' : ''}
          </p>
        </div>
        {state.status === 'loading' && <div className="loading-state"><span className="spinner" aria-hidden="true" /><p>Reading your request and matching homes…</p></div>}
        {state.status === 'error' && <div className="empty-state" role="alert"><h3>Smart search is unavailable.</h3><p>{state.error}</p><button className="primary-button" onClick={() => search(submitted.text)}>Try again</button></div>}
        {state.status === 'success' && state.message && <div className="empty-state"><h3>We need a little more to go on.</h3><p>{state.message}</p></div>}
        {state.status === 'success' && !state.message && (state.results.length
          ? <><p className="natural-count" role="note">Showing {state.results.length.toLocaleString('en-US')} of {state.total.toLocaleString('en-US')} matching properties</p><div className="property-grid">{state.results.map(property => <PropertyCard key={propertyKey(property)} property={property} />)}</div></>
          : <div className="empty-state"><h3>No properties matched.</h3><p>Try a different city or loosen the price range.</p></div>)}
      </section>
    </main>
  );
}
