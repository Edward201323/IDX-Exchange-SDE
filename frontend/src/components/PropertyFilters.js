import { useEffect, useRef, useState } from 'react';
import { cleanFilters } from '../api/client';
import { lockScroll } from '../utils/scrollLock';

const emptyFilters = { city: '', zipcode: '', minPrice: '', maxPrice: '', beds: '', baths: '', minYearBuilt: '', maxYearBuilt: '' };

// The exact filters behind a search, in a drawer opened from the search bar. A plain-language
// search fills these in, so the drawer always shows what the results are filtered by.
const BED_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
const BATH_OPTIONS = [1, 1.5, 2, 2.5, 3, 4, 5];
// A described search can apply a value the menu does not list (8+ beds); show it rather than "Any".
function withApplied(options, value) {
  const number = Number(value);
  return String(value).trim() !== '' && Number.isFinite(number) && !options.includes(number) ? [...options, number].sort((a, b) => a - b) : options;
}

export default function PropertyFilters({ onSearch, onClear, onOpen, initialFilters }) {
  const [filters, setFilters] = useState(() => ({ ...emptyFilters, ...initialFilters }));
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const drawer = useRef(null);
  const count = Object.values(filters).filter(value => String(value).trim() !== '').length;

  useEffect(() => {
    if (!open) return undefined;
    const opener = toggle.current;
    const unlock = lockScroll();
    drawer.current?.querySelector('input, select')?.focus();
    function onKey(event) {
      if (event.key === 'Escape') setOpen(false);
      // The drawer covers the page, so Tab cycles through its own controls until it closes.
      if (event.key === 'Tab' && drawer.current) {
        const stops = [...drawer.current.querySelectorAll('input, select, button')];
        const current = stops.indexOf(document.activeElement);
        event.preventDefault();
        stops[(current + (event.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
      opener?.focus();
    };
  }, [open]);

  function change(event) {
    setFilters(current => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
  }
  function submit(event) {
    event.preventDefault();
    // Number fields accept forms like "1e5" or ".5" that the API rejects, so check the plain format here.
    if ([filters.minPrice, filters.maxPrice].some(value => String(value).trim() && !/^\d+(\.\d{1,2})?$/.test(String(value).trim()))) {
      setError('Enter prices as plain numbers, like 750000.');
      return;
    }
    if ([filters.minYearBuilt, filters.maxYearBuilt].some(value => String(value).trim() && !/^\d{1,4}$/.test(String(value).trim()))) {
      setError('Enter years as four digits, like 1995.');
      return;
    }
    if (filters.minPrice && filters.maxPrice && Number(filters.minPrice) > Number(filters.maxPrice)) {
      setError('Minimum price must not exceed maximum price.');
      return;
    }
    if (filters.minYearBuilt && filters.maxYearBuilt && Number(filters.minYearBuilt) > Number(filters.maxYearBuilt)) {
      setError('The earliest year built must not be after the latest.');
      return;
    }
    setError('');
    setOpen(false);
    onSearch(cleanFilters(filters));
  }
  function clear() {
    setFilters({ ...emptyFilters });
    setError('');
    setOpen(false);
    onClear();
  }
  return (
    <form className={`filter-form${open ? ' is-open' : ''}`} onSubmit={submit} aria-label="Property filters">
      <button type="button" ref={toggle} className="filter-toggle" aria-expanded={open} aria-controls="filter-drawer" onClick={() => { setOpen(true); onOpen?.(); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>
        <span>Filters</span>{count > 0 && <span className="filter-count" aria-label={`${count} applied`}>{count}</span>}
      </button>
      <div className="filter-scrim" onClick={() => setOpen(false)} />
      <div id="filter-drawer" ref={drawer} className="filter-drawer" role={open ? 'dialog' : undefined} aria-modal={open ? 'true' : undefined} aria-label={open ? 'Filters' : undefined}>
        <div className="drawer-heading"><h2>Filters</h2><button type="button" className="text-button" onClick={() => setOpen(false)}>Close</button></div>
        <label className="field">City<input name="city" value={filters.city} onChange={change} placeholder="Irvine" maxLength={50} autoComplete="off" /></label>
        <label className="field">ZIP code<input name="zipcode" value={filters.zipcode} onChange={change} placeholder="92618" inputMode="numeric" pattern="[0-9]{5}(-[0-9]{4})?" title="Enter a five-digit ZIP or ZIP+4" /></label>
        <div className="field-pair">
          <label className="field">Minimum price<input name="minPrice" type="number" min="0" max="2147483647" step="0.01" value={filters.minPrice} onChange={change} placeholder="No minimum" /></label>
          <label className="field">Maximum price<input name="maxPrice" type="number" min="0" max="2147483647" step="0.01" value={filters.maxPrice} onChange={change} placeholder="No maximum" /></label>
        </div>
        <div className="field-pair">
          <label className="field">Beds<select name="beds" value={filters.beds} onChange={change}><option value="">Any</option>{withApplied(BED_OPTIONS, filters.beds).map(n => <option key={n} value={n}>{n}+</option>)}</select></label>
          <label className="field">Baths<select name="baths" value={filters.baths} onChange={change}><option value="">Any</option>{withApplied(BATH_OPTIONS, filters.baths).map(n => <option key={n} value={n}>{n}+</option>)}</select></label>
        </div>
        <div className="field-pair">
          <label className="field">Built from<input name="minYearBuilt" type="number" min="0" max="9999" step="1" value={filters.minYearBuilt} onChange={change} placeholder="Any year" /></label>
          <label className="field">Built to<input name="maxYearBuilt" type="number" min="0" max="9999" step="1" value={filters.maxYearBuilt} onChange={change} placeholder="Any year" /></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="filter-actions"><button type="submit" className="primary-button">Search properties</button><button type="button" className="text-button" onClick={clear}>Clear filters</button></div>
      </div>
    </form>
  );
}
