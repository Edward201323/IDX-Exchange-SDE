import { useLayoutEffect, useRef, useState } from 'react';

// An <img> that fades up once it has loaded. Cached images are marked loaded before paint
// so they do not flicker, which also keeps them visible in a view-transition snapshot.
// "Loaded" is tracked per source, so swapping src never shows the old picture as the new one.
export default function FadeImage({ className = '', onLoad, alt, src, ...props }) {
  const image = useRef(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  useLayoutEffect(() => {
    if (image.current?.complete && image.current.naturalWidth > 0) setLoadedSrc(src);
  }, [src]);
  return <img ref={image} alt={alt} src={src} {...props} className={`fade-image${loadedSrc === src ? ' is-loaded' : ''}${className ? ` ${className}` : ''}`}
    onLoad={event => { setLoadedSrc(src); onLoad?.(event); }} />;
}
