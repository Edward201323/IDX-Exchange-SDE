// The MLS export repeats a few listings, so L_ListingID alone can collide as a React key.
// The table's primary key is unique; saved favorites carry only the listing ID.
export function propertyKey(property) {
  return property.id ?? property.L_ListingID;
}

// L_Photos should be a JSON array of URLs, but legacy rows hold null, '', malformed JSON,
// or non-URL entries. Anything unusable becomes [] so callers can render a placeholder
// instead of crashing or emitting a broken <img>.
export function parsePhotos(value) {
  try {
    const photos = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(photos)) return [];
    return photos.flatMap(photo => {
      if (typeof photo !== 'string') return [];
      try {
        // Only web URLs may reach an <img src>; this also rejects javascript: and data: values.
        const url = new URL(photo);
        return ['https:', 'http:'].includes(url.protocol) ? [url.href] : [];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function numberLabel(value, fallback = '—') {
  if (value === null || value === undefined || String(value).trim() === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number.toLocaleString('en-US') : fallback;
}

export function priceLabel(value) {
  return Number(value) > 0 && Number.isFinite(Number(value))
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
    : 'Price upon request';
}
