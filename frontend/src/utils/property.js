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

// "$1.99M" / "$750K" for map pins, where the full price would not fit.
export function compactPrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) return 'Ask';
  if (price >= 1e6) return `$${(price / 1e6).toFixed(price >= 1e7 ? 1 : 2).replace(/\.?0+$/, '')}M`;
  if (price >= 1e3) return `$${Math.round(price / 1e3)}K`;
  return `$${Math.round(price)}`;
}

// [lat, lng] when the listing has usable coordinates. Zero means "missing" in this MLS export.
export function coordinates(property) {
  const lat = Number(property?.LMD_MP_Latitude);
  const lng = Number(property?.LMD_MP_Longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lat, lng];
}

const NEW_LISTING_DAYS = 7;
const STATUS_LABELS = {
  pending: { label: 'Pending', tone: 'outline' },
  activeundercontract: { label: 'Pending', tone: 'outline' },
  comingsoon: { label: 'Coming soon', tone: 'outline' },
  closed: { label: 'Sold', tone: 'quiet' },
  sold: { label: 'Sold', tone: 'quiet' },
};

// The one status worth a pill on a listing, or null. Active listings only earn one while new.
export function listingStatus(property) {
  const status = String(property?.StandardStatus || property?.L_Status || '').replace(/\s+/g, '').toLowerCase();
  if (STATUS_LABELS[status]) return STATUS_LABELS[status];
  const days = property?.DaysOnMarket;
  if ((status === 'active' || status === '') && days !== null && days !== undefined && days !== '' &&
      Number(days) >= 0 && Number(days) <= NEW_LISTING_DAYS) return { label: 'New', tone: 'solid' };
  return null;
}

const HOME_TYPES = {
  SingleFamilyResidence: 'Single family', Condominium: 'Condo', Townhouse: 'Townhouse', ManufacturedOnLand: 'Manufactured',
  ManufacturedHome: 'Manufactured', MobileHome: 'Mobile home', StockCooperative: 'Co-op', MixedUse: 'Mixed use',
};
export function homeTypeLabel(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  // Unknown RESO types read fine once the camel case is split: "OwnYourOwn" → "Own your own".
  return HOME_TYPES[value] ?? value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^(.)(.*)$/, (_, a, b) => a.toUpperCase() + b.toLowerCase());
}

export function dateLabel(value, withTime = false) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', withTime
    ? { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { month: 'short', day: 'numeric', year: 'numeric' });
}

// Newest ModificationTimestamp across a set of listings, for the "last updated" line.
export function latestUpdate(properties) {
  let latest = 0;
  for (const property of properties) {
    const time = property?.ModificationTimestamp ? new Date(property.ModificationTimestamp).getTime() : NaN;
    if (Number.isFinite(time) && time > latest) latest = time;
  }
  return latest ? new Date(latest).toISOString() : '';
}

// One short label per applied search filter, e.g. { key: 'beds', label: '3+ beds' }.
export function filterLabels(filters) {
  const has = key => filters[key] !== undefined && filters[key] !== null && String(filters[key]).trim() !== '';
  // Not priceLabel: a $0 bound is a real filter value, not a missing listing price.
  const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value));
  return [
    has('city') && ['city', String(filters.city).trim().replace(/(^|[\s-])([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase())],
    has('zipcode') && ['zipcode', `ZIP ${filters.zipcode}`],
    has('minPrice') && ['minPrice', `From ${money(filters.minPrice)}`],
    has('maxPrice') && ['maxPrice', `Up to ${money(filters.maxPrice)}`],
    has('beds') && ['beds', `${filters.beds}+ beds`],
    has('baths') && ['baths', `${filters.baths}+ baths`],
    has('minYearBuilt') && ['minYearBuilt', `Built ${filters.minYearBuilt} or later`],
    has('maxYearBuilt') && ['maxYearBuilt', `Built ${filters.maxYearBuilt} or earlier`],
  ].filter(Boolean).map(([key, label]) => ({ key, label }));
}

// "1 bed", "3 beds", "2.5 baths": the unit agrees with the number; unknown counts read as plural.
export function unitLabel(value, singular, plural = `${singular}s`) {
  return Number(value) === 1 ? singular : plural;
}
