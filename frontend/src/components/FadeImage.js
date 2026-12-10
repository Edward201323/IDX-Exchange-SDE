import { useLayoutEffect, useRef, useState } from 'react';

// An <img> that fades up once it has loaded. Cached images are marked loaded before paint
// so they do not flicker, which also keeps them visible in a view-transition snapshot.
export default function FadeImage({ className = '', onLoad, alt, ...props }) {
  const image = useRef(null);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => {
    if (image.current?.complete && image.current.naturalWidth > 0) setLoaded(true);
  }, []);
  return <img ref={image} alt={alt} {...props} className={`fade-image${loaded ? ' is-loaded' : ''}${className ? ` ${className}` : ''}`}
    onLoad={event => { setLoaded(true); onLoad?.(event); }} />;
}
