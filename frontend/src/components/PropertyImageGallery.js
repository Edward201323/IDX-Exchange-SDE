import { useEffect, useRef, useState } from 'react';
import FadeImage from './FadeImage';
import { parsePhotos } from '../utils/property';

const CLOSE_MS = 340;

export default function PropertyImageGallery({ photos, address }) {
  const urls = parsePhotos(photos);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  // The lightbox stays mounted while it fades out, hidden from assistive tech.
  const [closing, setClosing] = useState(false);
  const [failed, setFailed] = useState({});
  const trigger = useRef(null);
  const dialog = useRef(null);
  const touchStart = useRef(null);
  const photo = urls[index];
  // The mosaic shows up to four more photos beside the main one.
  const tiles = urls.length >= 5 ? 4 : urls.length >= 3 ? 2 : urls.length - 1;

  function show() { setClosing(false); setOpen(true); }
  function close() { setOpen(false); setClosing(true); }
  function step(direction) { setIndex(current => (current + direction + urls.length) % urls.length); }

  useEffect(() => {
    if (!closing) return undefined;
    const timer = setTimeout(() => setClosing(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = trigger.current;
    dialog.current?.querySelector('button')?.focus();
    function onKey(event) {
      if (event.key === 'Escape') { setOpen(false); setClosing(true); }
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

  function picture(large) {
    return photo && !failed[photo]
      ? <FadeImage key={photo} src={photo} alt={`${address}, view ${index + 1}`} fetchpriority={large ? undefined : 'high'} onError={() => setFailed(current => ({ ...current, [photo]: true }))} />
      : <div className="photo-placeholder">Photo unavailable</div>;
  }

  return <section className="gallery" data-tiles={Math.max(tiles, 0)} aria-label={`Photos of ${address}`}>
    <button ref={trigger} className="gallery-main" disabled={!urls.length} onClick={show} aria-label="Open full-screen photos">{picture(false)}</button>
    {urls.slice(1, 1 + Math.max(tiles, 0)).map((url, offset) => {
      const i = offset + 1;
      return <button key={`${url}-${i}`} className="gallery-tile" aria-label={`Show photo ${i + 1}`} aria-pressed={index === i} onClick={() => { setIndex(i); show(); }}>
        {failed[url] ? <span>Photo {i + 1} unavailable</span> : <FadeImage src={url} alt={`Thumbnail ${i + 1}`} loading="lazy" onError={() => setFailed(current => ({ ...current, [url]: true }))} />}
      </button>;
    })}
    {urls.length > 0 && <p className="gallery-count">{index + 1} / {urls.length}</p>}
    {urls.length > 1 && <button className="gallery-all secondary-button" onClick={show}>See all {urls.length} photos</button>}
    {(open || closing) && <div className={`lightbox-backdrop${open ? '' : ' is-closing'}`} aria-hidden={open ? undefined : true}
      onClick={event => { if (open && event.target === event.currentTarget) close(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={`Full-screen photos of ${address}`} className="lightbox"
        onTouchStart={event => { touchStart.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={event => {
          const end = event.changedTouches[0]?.clientX;
          if (touchStart.current !== null && end !== undefined && urls.length > 1 && Math.abs(end - touchStart.current) > 48) step(end < touchStart.current ? 1 : -1);
          touchStart.current = null;
        }}>
        <button className="lightbox-close" onClick={close}>Close photos</button>
        <div className="lightbox-stage">{picture(true)}</div>
        <div className="lightbox-controls">
          {urls.length > 1 && <button onClick={() => step(-1)}>Previous photo</button>}
          <span aria-live="polite">{index + 1} / {urls.length}</span>
          {urls.length > 1 && <button onClick={() => step(1)}>Next photo</button>}
        </div>
      </div>
    </div>}
  </section>;
}
