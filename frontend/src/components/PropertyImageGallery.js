import { useEffect, useRef, useState } from 'react';
import { parsePhotos } from '../utils/property';

export default function PropertyImageGallery({ photos, address }) {
  const urls = parsePhotos(photos);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState({});
  const trigger = useRef(null);
  const dialog = useRef(null);
  const photo = urls[index];

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = trigger.current;
    dialog.current?.querySelector('button')?.focus();
    function onKey(event) {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex(current => (current + (event.key === 'ArrowLeft' ? -1 : 1) + urls.length) % urls.length);
      }
      // Keep keyboard focus in the modal until it closes.
      if (event.key === 'Tab') {
        const buttons = [...dialog.current.querySelectorAll('button')];
        const current = buttons.indexOf(document.activeElement);
        event.preventDefault();
        buttons[(current + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [open, urls.length]);

  const image = photo && !failed[photo]
    ? <img src={photo} alt={`${address}, view ${index + 1}`} onError={() => setFailed(current => ({ ...current, [photo]: true }))} />
    : <div className="photo-placeholder">Photo unavailable</div>;

  return <section className="gallery" aria-label={`Photos of ${address}`}>
    <button ref={trigger} className="gallery-main" disabled={!urls.length} onClick={() => setOpen(true)} aria-label="Open full-screen photos">{image}</button>
    {urls.length > 0 && <p>{index + 1} / {urls.length}</p>}
    {urls.length > 1 && <div className="gallery-thumbnails">{urls.map((url, i) => <button key={`${url}-${i}`} aria-label={`Show photo ${i + 1}`} aria-pressed={index === i} onClick={() => setIndex(i)}>
      {failed[url] ? <span>Photo {i + 1} unavailable</span> : <img src={url} alt={`Thumbnail ${i + 1}`} loading="lazy" onError={() => setFailed(current => ({ ...current, [url]: true }))} />}
    </button>)}</div>}
    {open && <div className="lightbox-backdrop" onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={`Full-screen photos of ${address}`} className="lightbox">
        <button className="lightbox-close" onClick={() => setOpen(false)}>Close photos</button>
        {image}
        <div className="lightbox-controls">
          {urls.length > 1 && <button onClick={() => setIndex(current => (current - 1 + urls.length) % urls.length)}>Previous photo</button>}
          <span aria-live="polite">{index + 1} / {urls.length}</span>
          {urls.length > 1 && <button onClick={() => setIndex(current => (current + 1) % urls.length)}>Next photo</button>}
        </div>
      </div>
    </div>}
  </section>;
}
