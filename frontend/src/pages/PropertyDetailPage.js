import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { fetchPropertyDetail, fetchOpenHouses } from '../api/client';
import PropertyImageGallery from '../components/PropertyImageGallery';
import PropertyMap from '../components/PropertyMap';
import OpenHouseSchedule from '../components/OpenHouseSchedule';
import MlsNotice from '../components/MlsNotice';
import useFavorites from '../hooks/useFavorites';
import usePageTitle from '../hooks/usePageTitle';
import { dateLabel, homeTypeLabel, listingStatus, numberLabel, priceLabel, unitLabel } from '../utils/property';
import { rememberListing, routeRendered, supportsViewTransitions, viewTransition } from '../utils/transition';

function text(value) { return typeof value === 'string' && value.trim() ? value.trim() : ''; }
// "CentralAir,ForcedAir" → "Central air, Forced air"
function listLabel(value) { return text(value).split(',').map(homeTypeLabel).filter(Boolean).join(', '); }
function positive(value) { return Number.isFinite(Number(value)) && Number(value) > 0; }
// MLS placeholders that say nothing: "None" for a view, "Other - OTHR" or "Not Listed" for a subdivision.
function blank(value) { return /^(none|n\/?a|not (listed|applicable)(-\d+)?|unknown|other( - othr)?)$/i.test(value.trim()); }

// Only facts the listing actually carries; an empty MLS field is left out rather than shown as a dash.
function factsFor(property) {
  const fee = positive(property.AssociationFee)
    ? `${priceLabel(property.AssociationFee)}${text(property.AssociationFeeFrequency) ? ` ${text(property.AssociationFeeFrequency).toLowerCase()}` : ''}` : '';
  return [
    ['Home type', homeTypeLabel(property.L_Type_)],
    ['Year built', positive(property.YearBuilt) ? String(property.YearBuilt) : ''],
    ['Lot', positive(property.LotSizeAcres) ? `${Number(property.LotSizeAcres).toLocaleString('en-US', { maximumFractionDigits: 2 })} acres` : ''],
    ['Stories', positive(property.StoriesTotal) ? numberLabel(property.StoriesTotal) : ''],
    ['Garage spaces', positive(property.L_Keyword5) ? numberLabel(property.L_Keyword5) : ''],
    ['HOA fee', fee],
    ['Cooling', listLabel(property.Cooling)],
    ['Heating', listLabel(property.Heating)],
    ['View', blank(text(property.View)) ? '' : listLabel(property.View)],
    ['Subdivision', blank(text(property.SubdivisionName)) ? '' : text(property.SubdivisionName)],
    ['Listed', dateLabel(property.ListingContractDate)],
    ['Days on market', property.DaysOnMarket === null || property.DaysOnMarket === undefined ? '' : numberLabel(property.DaysOnMarket, '')],
    ['MLS number', text(property.L_DisplayId)],
  ].filter(([, value]) => value);
}

function AgentCard({ property }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const address = property.L_Address || 'this home';
  const saved = isFavorite(property.L_ListingID);
  const agent = text(property.ListAgentFullName) || [text(property.LA1_UserFirstName), text(property.LA1_UserLastName)].filter(Boolean).join(' ');
  const office = text(property.LO1_OrganizationName);
  // Only well-formed contact details become links.
  const email = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(text(property.ListAgentEmail)) ? text(property.ListAgentEmail) : '';
  const phone = /^[0-9+().\-\s]{7,20}$/.test(text(property.ListAgentDirectPhone)) ? text(property.ListAgentDirectPhone) : '';
  const place = [property.L_Address, property.L_City, property.L_State].filter(Boolean).join(', ');
  const mail = (subject, body) => `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return <aside id="contact" className="agent-card" aria-labelledby="agent-title">
    <h2 id="agent-title" tabIndex={-1}>Contact the listing agent</h2>
    <p className="agent-name">{agent || 'Listing agent'}</p>
    {office && <p className="agent-office">{office}</p>}
    <div className="agent-actions">
      {email && <a className="primary-button" href={mail(`Tour request: ${place}`, `Hello${agent ? ` ${agent}` : ''},\n\nI would like to tour ${place}${text(property.L_DisplayId) ? ` (MLS #${text(property.L_DisplayId)})` : ''}. When is it available to see?\n`)}>Request a tour</a>}
      {email && <a className="secondary-button" href={mail(`Question about ${place}`, `Hello${agent ? ` ${agent}` : ''},\n\nI have a question about ${place}${text(property.L_DisplayId) ? ` (MLS #${text(property.L_DisplayId)})` : ''}.\n`)}>Ask a question</a>}
      {phone && <a className={email ? 'agent-phone' : 'primary-button'} href={`tel:${phone.replace(/[^0-9+]/g, '')}`}>{email ? phone : `Call ${phone}`}</a>}
      {!email && !phone && <p className="agent-office">Contact details are not listed for this agent.</p>}
    </div>
    {typeof property.L_ListingID === 'string' && <button type="button" className="save-button" aria-pressed={saved} aria-label={saved ? `Remove ${address} from saved` : `Save ${address}`} onClick={() => toggleFavorite(property)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z" /></svg>{saved ? 'Saved' : 'Save this home'}
    </button>}
  </aside>;
}

function Detail({ id }) {
  const location = useLocation();
  const navigate = useNavigate();
  // Arriving from a card, the listing is already in hand: paint it now and refresh below.
  const preview = location.state?.listing?.L_ListingID === id ? location.state.listing : null;
  // A card on the Saved page only carries the dozen fields saved with it. That is enough for the
  // photo, price and address, but not to claim the listing has no description, map or agent.
  const previewIsPartial = Boolean(preview) && !('L_Remarks' in preview);
  const cameFromResults = location.state?.fromResults === true;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(preview ? { status: 'success', property: preview, partial: previewIsPartial } : { status: 'loading' });
  const [houses, setHouses] = useState({ status: 'loading' });

  // A new listing always starts at the top; set before paint so the page transition lands there.
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    rememberListing(id);
    routeRendered();
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    setState(current => (current.property?.L_ListingID === id ? current : { status: 'loading' }));
    setHouses({ status: 'loading' });
    fetchPropertyDetail(id, { signal: controller.signal }).then(property => {
      if (!controller.signal.aborted) setState({ status: 'success', property });
    }).catch(error => {
      // A failed refresh keeps a complete copy already on screen; a partial one cannot stand in for the listing.
      if (!controller.signal.aborted) setState(current => (current.property && !current.partial ? current : { status: 'error', error: error.message }));
    });
    fetchOpenHouses(id, { signal: controller.signal }).then(events => {
      if (!controller.signal.aborted) setHouses({ status: 'success', events });
    }).catch(error => { if (!controller.signal.aborted) setHouses({ status: 'error', error: error.message }); });
    return () => controller.abort();
  }, [id, attempt]);

  function back(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!cameFromResults && !supportsViewTransitions()) return;
    event.preventDefault();
    // Stepping back in history returns to the same results and scroll position.
    viewTransition(() => (cameFromResults ? navigate(-1) : navigate('/')));
  }

  const property = state.property;
  const partial = state.partial === true;
  const forSale = property ? /^(active)?$/i.test(String(property.StandardStatus || property.L_Status || '').trim()) : false;
  usePageTitle(property ? property.L_Address || 'Listing' : state.status === 'error' ? 'Listing unavailable' : 'Listing');
  const status = property ? listingStatus(property) : null;
  const facts = property ? factsFor(property) : [];
  return <main className="page detail-page"><Link className="back-link" to="/" onClick={back}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>Back to listings</Link>
    {state.status === 'loading' && <p role="status" className="detail-loading">Loading property…</p>}
    {state.status === 'error' && <div role="alert" className="empty-state"><h1>Unable to load property</h1><p>{state.error}</p><button className="primary-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    {property && <>
      <PropertyImageGallery key={JSON.stringify(property.L_Photos)} photos={property.L_Photos} address={property.L_Address || 'Property'} />
      <div className="detail-columns">
        <div className="detail-main">
          <header className="detail-heading">
            <div>
              <p className="property-price">{priceLabel(property.L_SystemPrice)}</p>
              <p className="detail-status">{status && <span className={`status-pill status-${status.tone}`}>{status.label}</span>}{forSale && <span>For sale</span>}</p>
            </div>
            <dl className="detail-stats">
              <div><dt>{unitLabel(property.L_Keyword2, 'bed')}</dt><dd>{numberLabel(property.L_Keyword2)}</dd></div>
              <div><dt>{unitLabel(property.LM_Dec_3, 'bath')}</dt><dd>{numberLabel(property.LM_Dec_3)}</dd></div>
              <div><dt>sq ft</dt><dd>{numberLabel(property.LM_Int2_3)}</dd></div>
            </dl>
          </header>
          <h1>{property.L_Address || 'Address unavailable'}</h1>
          <p className="detail-location">{[property.L_City, property.L_State, property.L_Zip].filter(Boolean).join(', ')}</p>
          {partial && <p role="status">Loading the rest of this listing…</p>}
          {!partial && <>
          <section><h2>About this home</h2><p className="property-remarks">{property.L_Remarks || 'No description available.'}</p></section>
          {facts.length > 0 && <section><h2>Facts</h2><dl className="detail-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>}
          {houses.status === 'loading' && <p role="status">Loading open houses…</p>}
          {houses.status === 'error' && <div role="alert" className="inline-error"><p>Unable to load open houses: {houses.error}</p><button className="secondary-button" onClick={() => setAttempt(value => value + 1)}>Retry open houses</button></div>}
          {houses.status === 'success' && <OpenHouseSchedule events={houses.events} />}
          <section><h2>Location</h2><PropertyMap latitude={property.LMD_MP_Latitude} longitude={property.LMD_MP_Longitude} /></section>
          </>}
        </div>
        {!partial && <AgentCard property={property} />}
      </div>
      {/* Small screens: the agent card sits far down the page, so keep a way to reach it in view. */}
      {!partial && <div className="contact-bar">
        <p className="property-price">{priceLabel(property.L_SystemPrice)}</p>
        <button type="button" className="primary-button" onClick={() => {
          const heading = document.getElementById('agent-title');
          heading?.scrollIntoView?.({ block: 'center', behavior: supportsViewTransitions() ? 'smooth' : 'auto' });
          heading?.focus({ preventScroll: true });
        }}>Contact agent</button>
      </div>}
      {!partial && <MlsNotice broker={text(property.LO1_OrganizationName)} mlsNumber={text(property.L_DisplayId)} updated={property.ModificationTimestamp} />}
    </>}
  </main>;
}

export default function PropertyDetailPage() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
