export default function PropertyMap({ latitude, longitude, apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY }) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  // Zero coordinates in this MLS export represent missing location data.
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return <p className="muted">Location unavailable.</p>;
  }
  const coordinates = `${lat},${lng}`;
  const query = new URLSearchParams({ key: apiKey || '', q: coordinates, zoom: '15' });
  return <section aria-label="Property location" className="property-map">
    {apiKey ? <iframe title="Property location map" src={`https://www.google.com/maps/embed/v1/place?${query}`} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <p>Map preview unavailable. View the location in Google Maps.</p>}
    <a className="secondary-button" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coordinates)}`} target="_blank" rel="noopener noreferrer">Get Directions</a>
  </section>;
}
