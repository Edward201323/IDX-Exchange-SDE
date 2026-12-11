import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cleanFilters, fetchNaturalSearch, fetchProperties } from '../api/client';
import PropertyFilters from '../components/PropertyFilters';
import PropertyCard from '../components/PropertyCard';
import Pagination from '../components/Pagination';
import SortControls from '../components/SortControls';
import SearchMap from '../components/SearchMap';
import FadeImage from '../components/FadeImage';
import MlsNotice from '../components/MlsNotice';
import useSearchMemory from '../hooks/useSearchMemory';
import useRecentSearches from '../hooks/useRecentSearches';
import usePageTitle from '../hooks/usePageTitle';
import { filterLabels, latestUpdate, numberLabel, parsePhotos, priceLabel, propertyKey, unitLabel } from '../utils/property';

const ITEMS_PER_PAGE = 20;
const SKELETONS = Array.from({ length: 6 }, (_, i) => i);

// The listing a map pin points at, shown over the map so the pin can be opened without the list.
function MapPreview({ property, onClose }) {
  const address = property.L_Address || 'Address unavailable';
  const photo = parsePhotos(property.L_Photos)[0];
  return <div className="map-preview">
    <div className="map-preview-photo">{photo ? <FadeImage src={photo} alt="" /> : null}</div>
    <div className="map-preview-body">
      <p className="property-price">{priceLabel(property.L_SystemPrice)}</p>
      <p className="map-preview-facts">{numberLabel(property.L_Keyword2)} {unitLabel(property.L_Keyword2, 'bed')}, {numberLabel(property.LM_Dec_3)} {unitLabel(property.LM_Dec_3, 'bath')}, {numberLabel(property.LM_Int2_3)} sq ft</p>
      <Link className="map-preview-link" to={`/property/${encodeURIComponent(property.L_ListingID)}`} state={{ listing: property, fromResults: true }}>{address}</Link>
    </div>
    <button type="button" className="map-preview-close" aria-label="Close preview" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
  </div>;
}

export default function ListingsPage() {
  usePageTitle('Search homes');
  const memory = useSearchMemory();
  // Coming back from a listing: start from what was on screen, then refresh quietly.
  const [remembered] = useState(() => memory?.current ?? null);
  const [search, setSearch] = useState(remembered?.search ?? { filters: {}, currentPage: 1, sort: '' });
  const [state, setState] = useState(remembered?.state ?? { status: 'loading', results: [], total: 0 });
  const [hoveredKey, setHoveredKey] = useState(null);
  const [selectedKey, setSelectedKey] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  // The plain-language box: Claude turns the words into filters, then the normal search runs.
  const [question, setQuestion] = useState(remembered?.question ?? '');
  const [asking, setAsking] = useState({ status: 'idle' });
  const [recent, rememberQuestion] = useRecentSearches();
  // Bumped whenever filters change from outside the drawer, so its fields show the new values.
  const [filterVersion, setFilterVersion] = useState(0);
  const askController = useRef(null);
  const requestId = useRef(0);
  const controller = useRef(null);
  const questionRef = useRef(question);
  useEffect(() => { questionRef.current = question; }, [question]);

  // sort defaults to '' so changing filters (Search or Clear) resets the sort.
  function searchFor(filters, currentPage = 1, sort = '') {
    // Invalidate immediately: an old request can settle before effect cleanup runs.
    requestId.current += 1;
    controller.current?.abort();
    if (memory) memory.current = null;
    setSelectedKey(null);
    setState({ status: 'loading', results: [], total: 0 });
    setSearch({ filters, currentPage, sort });
  }

  function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    askController.current?.abort();
    const abort = new AbortController();
    askController.current = abort;
    setAsking({ status: 'loading' });
    rememberQuestion(text);
    fetchNaturalSearch(text, { signal: abort.signal })
      .then(data => {
        if (abort.signal.aborted) return;
        const filters = cleanFilters(data.interpreted);
        if (data.message || !Object.keys(filters).length) {
          setAsking({ status: 'note', message: data.message || 'We couldn’t find a city, price, size or year in that. Try naming one.' });
          return;
        }
        setAsking({ status: 'idle' });
        setFilterVersion(version => version + 1);
        searchFor(filters);
      })
      .catch(error => { if (!abort.signal.aborted) setAsking({ status: 'error', message: error.message }); });
  }
  // Used by the drawer and the filter chips: a hand-made change means the typed description
  // no longer describes the results, so any pending or shown answer about it is dropped.
  function applyFilters(filters, sort = '') {
    askController.current?.abort();
    setAsking({ status: 'idle' });
    searchFor(filters, 1, sort);
  }
  function removeFilter(key) {
    const { [key]: _removed, ...rest } = search.filters;
    setFilterVersion(version => version + 1);
    applyFilters(rest, search.sort);
  }
  useEffect(() => () => askController.current?.abort(), []);

  useEffect(() => {
    const id = ++requestId.current;
    const abort = new AbortController();
    controller.current = abort;
    // "price-desc" style values split into the sortBy/sortOrder API parameters.
    const [sortBy, sortOrder] = search.sort ? search.sort.split('-') : [];
    fetchProperties({ ...search.filters, sortBy, sortOrder, limit: ITEMS_PER_PAGE, offset: (search.currentPage - 1) * ITEMS_PER_PAGE }, { signal: abort.signal })
      .then(data => {
        if (!abort.signal.aborted && id === requestId.current) {
          // A listing can disappear between page requests. Recover to the last valid page.
          const lastPage = Math.max(1, Math.ceil(data.total / ITEMS_PER_PAGE));
          if (search.currentPage > lastPage) {
            setSearch({ ...search, currentPage: lastPage });
            return;
          }
          const next = { status: 'success', results: data.results, total: data.total };
          if (memory) memory.current = { search, state: next, question: questionRef.current };
          setState(next);
        }
      })
      .catch(error => {
        if (!abort.signal.aborted && id === requestId.current) {
          setState({ status: 'error', results: [], total: 0, error: error.message });
        }
      });
    return () => abort.abort();
  }, [search, memory]);

  // The full-screen map only exists on small screens: pin the filter bar to the top and hold the
  // page still while it is open, and drop back to the list if the layout widens.
  const barWrap = useRef(null);
  useEffect(() => {
    if (!mapOpen) return undefined;
    barWrap.current?.scrollIntoView?.();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const wide = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 900px)') : null;
    const close = () => { if (wide.matches) setMapOpen(false); };
    wide?.addEventListener?.('change', close);
    return () => { document.body.style.overflow = previousOverflow; wide?.removeEventListener?.('change', close); };
  }, [mapOpen]);

  // Returning to remembered results also returns to where the visitor had scrolled.
  useLayoutEffect(() => {
    if (remembered?.scrollY) document.documentElement.scrollTop = remembered.scrollY;
    return () => { if (memory?.current) memory.current.scrollY = window.scrollY; };
  }, [memory, remembered]);

  const selected = useMemo(() => state.results.find(property => propertyKey(property) === selectedKey) ?? null, [state.results, selectedKey]);
  const updated = useMemo(() => latestUpdate(state.results), [state.results]);
  const chips = filterLabels(search.filters);
  const filtered = chips.length > 0;

  return (
    <>
      <main className="search-page">
        <h1 className="sr-only">Find a home</h1>
        <div ref={barWrap} className="filter-bar-wrap">
          <form className="ask-form" onSubmit={ask} aria-label="Search by description">
            <label className="field field-ask">Describe a home
              <input name="question" value={question} onChange={event => setQuestion(event.target.value)} maxLength={500} list="recent-questions"
                placeholder="3 bedrooms in Irvine under $1.2M, built after 2000" enterKeyHint="search" autoComplete="off" />
            </label>
            <datalist id="recent-questions">{recent.map(item => <option key={item} value={item} />)}</datalist>
            <button type="submit" className="primary-button ask-submit" disabled={asking.status === 'loading'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg><span>Search</span>
            </button>
          </form>
          <PropertyFilters key={filterVersion} initialFilters={search.filters} onSearch={filters => applyFilters(filters)} onClear={() => { setQuestion(''); applyFilters({}); }} />
        </div>
        <div className={`search-split${mapOpen ? ' is-map-open' : ''}`}>
          <section id="listings" className="listings search-list" aria-labelledby="listings-title" aria-busy={state.status === 'loading'}>
            {asking.status === 'error' && <p className="ask-message" role="alert">Describing a home isn’t working right now: {asking.message} You can still use Filters.</p>}
            {asking.status === 'note' && <p className="ask-message" role="note">{asking.message}</p>}
            <div className="results-heading">
              <div><h2 id="listings-title">{filtered ? 'Homes matching your search' : 'Homes for sale'}</h2>
                <p role="status">{asking.status === 'loading' ? 'Reading your description…' : state.status === 'success' ? `Showing ${state.total ? ((search.currentPage - 1) * ITEMS_PER_PAGE + 1).toLocaleString('en-US') : 0}-${((search.currentPage - 1) * ITEMS_PER_PAGE + state.results.length).toLocaleString('en-US')} of ${state.total.toLocaleString('en-US')} properties` : state.status === 'loading' ? 'Loading properties…' : 'Search unavailable'}</p></div>
              <SortControls value={search.sort} onChange={sort => searchFor(search.filters, 1, sort)} />
            </div>
            {chips.length > 0 && <ul className="filter-chips" aria-label="Applied filters">{chips.map(chip => <li key={chip.key}>
              <button type="button" aria-label={`Remove filter: ${chip.label}`} onClick={() => removeFilter(chip.key)}>{chip.label}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg></button>
            </li>)}</ul>}
            {state.status === 'loading' && <div className="property-grid loading-state" aria-hidden="true">{SKELETONS.map(i => <div key={i} className="card-skeleton"><div /><span /><span /><span /></div>)}</div>}
            {state.status === 'error' && <div className="empty-state" role="alert"><h3>We couldn’t load the listings.</h3><p>{state.error}</p><button className="primary-button" onClick={() => searchFor(search.filters, search.currentPage, search.sort)}>Try again</button></div>}
            {state.status === 'success' && (state.results.length
              ? <div className="property-grid">{state.results.map(property => {
                const key = propertyKey(property);
                return <PropertyCard key={key} property={property} highlighted={key === selectedKey}
                  onHover={inside => setHoveredKey(current => (inside ? key : current === key ? null : current))} />;
              })}</div>
              : <div className="empty-state"><h3>No properties found.</h3><p>Try a different city or a wider price range.</p></div>)}
            {state.status === 'success' && <Pagination currentPage={search.currentPage} totalPages={Math.ceil(state.total / ITEMS_PER_PAGE)} onPageChange={page => {
              searchFor(search.filters, page, search.sort);
              window.scrollTo(0, 0);
            }} />}
            <MlsNotice updated={updated} />
          </section>
          <aside className="search-map-pane" aria-label="Map of the homes on this page">
            <SearchMap properties={state.results} activeKey={hoveredKey} selectedKey={selectedKey} onSelect={setSelectedKey} />
            {selected && <MapPreview property={selected} onClose={() => setSelectedKey(null)} />}
          </aside>
        </div>
        <button type="button" className="map-toggle" aria-pressed={mapOpen} onClick={() => setMapOpen(open => !open)}>{mapOpen ? 'Show list' : 'Show map'}</button>
      </main>
    </>
  );
}
