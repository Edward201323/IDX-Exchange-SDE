import { useState } from 'react';
import FadeImage from './FadeImage';
import { parsePhotos } from '../utils/property';

export default function PropertyImageCarousel({ photos, address }) {
  const urls = parsePhotos(photos);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState({});
  const [loadedAny, setLoadedAny] = useState(false);
  // Photo URLs in the MLS export expire. A photo that fails to load drops out of the rotation,
  // so the arrows only ever lead to photos that exist; the placeholder shows when none load.
  // If the first three tries all fail and nothing has loaded, the photo host is likely down:
  // stop there instead of requesting every photo of every card on the page.
  const gaveUp = !loadedAny && Object.keys(failed).length >= 3;
  const usable = gaveUp ? [] : urls.filter(url => !failed[url]);
  const photo = [...urls.slice(index), ...urls.slice(0, index)].find(url => usable.includes(url));
  const position = usable.indexOf(photo);
  function move(event, direction) {
    event.preventDefault();
    event.stopPropagation();
    setIndex(urls.indexOf(usable[(position + direction + usable.length) % usable.length]));
  }
  return <div className="property-photo" role="group" aria-label={`Photos of ${address}`}>
    {photo
      ? <FadeImage key={photo} src={photo} alt={`${address}, view ${position + 1}`} loading="lazy" onLoad={() => setLoadedAny(true)} onError={() => setFailed(current => ({ ...current, [photo]: true }))} />
      : <div className="photo-placeholder"><span>Photo unavailable</span></div>}
    {usable.length > 1 && <>
      <button className="photo-arrow photo-previous" aria-label="Previous photo" onClick={event => move(event, -1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg></button>
      <button className="photo-arrow photo-next" aria-label="Next photo" onClick={event => move(event, 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg></button>
    </>}
    {photo && <span className="photo-counter" aria-live="polite" aria-atomic="true">{position + 1} / {usable.length}</span>}
  </div>;
}
