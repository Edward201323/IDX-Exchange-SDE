import { useEffect } from 'react';

const SITE = 'IDX Exchange';

// Names the browser tab after the page, e.g. "117 Gemstone | IDX Exchange".
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE;
  }, [title]);
}
