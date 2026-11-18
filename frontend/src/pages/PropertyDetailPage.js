import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchPropertyDetail, fetchOpenHouses } from '../api/client';
import PropertyImageGallery from '../components/PropertyImageGallery';
import PropertyMap from '../components/PropertyMap';
import OpenHouseSchedule from '../components/OpenHouseSchedule';
import { numberLabel, priceLabel } from '../utils/property';

function Detail({ id }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading' });
  const [houses, setHouses] = useState({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    setHouses({ status: 'loading' });
    fetchPropertyDetail(id, { signal: controller.signal }).then(property => {
      if (!controller.signal.aborted) setState({ status: 'success', property });
    }).catch(error => { if (!controller.signal.aborted) setState({ status: 'error', error: error.message }); });
    fetchOpenHouses(id, { signal: controller.signal }).then(events => {
      if (!controller.signal.aborted) setHouses({ status: 'success', events });
    }).catch(error => { if (!controller.signal.aborted) setHouses({ status: 'error', error: error.message }); });
    return () => controller.abort();
  }, [id, attempt]);

  const property = state.property;
  return <main className="detail-page"><Link to="/">← Back to listings</Link>
    {state.status === 'loading' && <p role="status">Loading property…</p>}
    {state.status === 'error' && <div role="alert" className="empty-state"><h1>Unable to load property</h1><p>{state.error}</p><button className="primary-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    {property && <>
      <div className="detail-heading"><p className="property-price">{priceLabel(property.L_SystemPrice)}</p><h1>{property.L_Address || 'Address unavailable'}</h1><p>{[property.L_City, property.L_State, property.L_Zip].filter(Boolean).join(', ')}</p></div>
      <PropertyImageGallery key={JSON.stringify(property.L_Photos)} photos={property.L_Photos} address={property.L_Address || 'Property'} />
      <div className="detail-columns"><div>
        <section><h2>Property details</h2><dl className="detail-facts">{[
          ['Beds', property.L_Keyword2], ['Baths', property.LM_Dec_3], ['Sq ft', property.LM_Int2_3],
          ['Year built', property.YearBuilt, true], ['Lot acres', property.LotSizeAcres],
        ].map(([label, value, year]) => <div key={label}><dt>{label}</dt><dd>{year ? (Number(value) > 0 ? String(value) : '—') : numberLabel(value)}</dd></div>)}</dl></section>
        <section><h2>About this home</h2><p className="property-remarks">{property.L_Remarks || 'No description available.'}</p></section>
        {houses.status === 'loading' && <p role="status">Loading open houses…</p>}
        {houses.status === 'error' && <div role="alert"><p>Unable to load open houses: {houses.error}</p><button onClick={() => setAttempt(value => value + 1)}>Retry open houses</button></div>}
        {houses.status === 'success' && <OpenHouseSchedule events={houses.events} />}
      </div><section><h2>Location</h2><PropertyMap latitude={property.LMD_MP_Latitude} longitude={property.LMD_MP_Longitude} /></section></div>
    </>}
  </main>;
}

export default function PropertyDetailPage() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
