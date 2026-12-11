import { useEffect, useRef, useState } from 'react';
import FadeImage from './FadeImage';
import { parsePhotos } from '../utils/property';
import { lockScroll } from '../utils/scrollLock';

const CLOSE_MS = 340;

export default function PropertyImageGallery({ photos, address }) {
  const urls = parsePhotos(photos);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  // The lightbox stays mounted while it fades out, hidden from assistive tech.
  const [closing, setClosing] = useState(false);
  const [failed, setFailed] = useState({});
  const trigger = useRef(null);
  const gallery = useRef(null);
  const dialog = useRef(null);
  const touchStart = useRef(null);
  const stepRef = useRef(() => {});

  // Photo URLs in the MLS export expire. A photo that fails to load is dropped, so the mosaic,
  // the count and the full-screen viewer only cover photos that exist. If none load, the first
  // one is kept as the single entry so the placeholder has somewhere to show.
  const usable = urls.filter(url => !failed[url]);
  const list = usable.length ? usable : urls.slice(0, 1);
  const photo = [...urls.slice(index), ...urls.slice(0, index)].find(url => list.includes(url));
  const position = list.indexOf(photo);
  // The mosaic shows up to four more photos beside the main one. They load eagerly even where the
  // layout hides them (phones), because loading them is also how dead photos are found.
  const tileCount = usable.length >= 5 ? 4 : usable.length >= 3 ? 2 : Math.max(usable.length - 1, 0);
  const tiles = usable.filter(url => url !== photo).slice(0, tileCount);

  function show() { setClosing(false); setOpen(true); }
  function close() { setOpen(false); setClosing(true); }
  function step(direction) { setIndex(urls.indexOf(list[(position + direction + list.length) % list.length])); }
  useEffect(() => { stepRef.current = step; });

  useEffect(() => {
    if (!closing) return undefined;
    const timer = setTimeout(() => setClosing(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  useEffect(() => {
    if (!open) return undefined;
    const unlock = lockScroll();
    // Focus goes back to the control that opened the viewer: the main photo, a tile, or "See all".
    const active = document.activeElement;
    const main = trigger.current;
    const opener = active instanceof HTMLElement && gallery.current?.contains(active) && !dialog.current?.contains(active) ? active : main;
    dialog.current?.querySelector('button')?.focus();
    function onKey(event) {
      if (event.key === 'Escape') { setOpen(false); setClosing(true); }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        stepRef.current(event.key === 'ArrowLeft' ? -1 : 1);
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
      unlock();
      (opener?.isConnected ? opener : main)?.focus();
    };
  }, [open]);

  const fail = url => setFailed(current => ({ ...current, [url]: true }));
  function picture(large) {
    return photo && !failed[photo]
      ? <FadeImage key={photo} src={photo} alt={`${address}, view ${position + 1}`} fetchpriority={large ? undefined : 'high'} onError={() => fail(photo)} />
      : <div className="photo-placeholder">Photo unavailable</div>;
  }

  return <section ref={gallery} className="gallery" data-tiles={tiles.length} aria-label={`Photos of ${address}`}>
    <button ref={trigger} className="gallery-main" disabled={!urls.length} onClick={show} aria-label="Open full-screen photos">{picture(false)}</button>
    {tiles.map(url => {
      const number = urls.indexOf(url) + 1;
      return <button key={url} className="gallery-tile" aria-label={`Show photo ${number}`} onClick={() => { setIndex(number - 1); show(); }}>
        <FadeImage src={url} alt={`Thumbnail ${number}`} onError={() => fail(url)} />
      </button>;
    })}
    {photo && <p className="gallery-count">{position + 1} / {list.length}</p>}
    {list.length > 1 && <button className="gallery-all secondary-button" onClick={show}>See all {list.length} photos</button>}
    {(open || closing) && <div className={`lightbox-backdrop${open ? '' : ' is-closing'}`} aria-hidden={open ? undefined : true}
      onClick={event => { if (open && event.target === event.currentTarget) close(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={`Full-screen photos of ${address}`} className="lightbox"
        onTouchStart={event => { touchStart.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={event => {
          const end = event.changedTouches[0]?.clientX;
          if (touchStart.current !== null && end !== undefined && list.length > 1 && Math.abs(end - touchStart.current) > 48) step(end < touchStart.current ? 1 : -1);
          touchStart.current = null;
        }}>
        <button className="lightbox-close" onClick={close}>Close photos</button>
        <div className="lightbox-stage">{picture(true)}</div>
        <div className="lightbox-controls">
          {list.length > 1 && <button onClick={() => step(-1)}>Previous photo</button>}
          <span aria-live="polite">{position + 1} / {list.length}</span>
          {list.length > 1 && <button onClick={() => step(1)}>Next photo</button>}
        </div>
      </div>
    </div>}
  </section>;
}
