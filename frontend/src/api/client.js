export function cleanFilters(params = {}) {
  return Object.fromEntries(Object.entries(params)
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
    .map(([key, value]) => [key, String(value).trim()]));
}

async function requestJson(url, { signal, method = 'GET', body } = {}, resource = 'properties') {
  let response;
  try {
    response = await fetch(url, {
      signal,
      headers: { Accept: 'application/json', ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      // Spread conditionally so existing GET requests keep their exact options shape.
      ...(method !== 'GET' && { method }),
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to reach the property service. Please try again.');
  }
  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(response.ok ? 'The property service returned an invalid response.' :
      `Unable to load ${resource} (HTTP ${response.status}). Please try again.`);
  }
  if (!response.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error :
      `Unable to load ${resource} (HTTP ${response.status}). Please try again.`);
  }
  return data;
}

export async function fetchProperties(params = {}, options = {}) {
  const query = new URLSearchParams(cleanFilters(params)).toString();
  const data = await requestJson(`/api/properties${query ? `?${query}` : ''}`, options);
  if (!Array.isArray(data?.results) || !Number.isInteger(data.total) || data.total < 0) {
    throw new Error('The property service returned an invalid response.');
  }
  return data;
}

export async function fetchNaturalSearch(query, options = {}) {
  if (typeof query !== 'string' || !query.trim()) {
    throw new Error('Describe the home you are looking for first.');
  }
  const data = await requestJson('/api/search/natural', { ...options, method: 'POST', body: { query: query.trim() } }, 'smart search results');
  if (!Array.isArray(data?.results) || !Number.isInteger(data.total) || data.total < 0 ||
      !data.interpreted || typeof data.interpreted !== 'object' || Array.isArray(data.interpreted)) {
    throw new Error('The property service returned an invalid response.');
  }
  return data;
}

function validateListingId(id) {
  // Keep IDs as strings so leading zeros survive the request.
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(id)) {
    throw new Error('Listing ID must contain 1–255 letters, digits, underscores, or hyphens');
  }
}

export async function fetchOpenHouses(id, options = {}) {
  validateListingId(id);
  const data = await requestJson(`/api/properties/${encodeURIComponent(id)}/openhouses`, options, 'open houses');
  if (!Array.isArray(data) || data.some(event => !event || typeof event !== 'object' || Array.isArray(event))) {
    throw new Error('The property service returned an invalid response.');
  }
  return data;
}

export async function fetchOpenHousesInRange(startDate, endDate, options = {}) {
  // The calendar always sends a concrete range; reject bad arguments before the request.
  for (const value of [startDate, endDate]) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error('Dates must use the YYYY-MM-DD format');
    }
  }
  const query = new URLSearchParams({ startDate, endDate }).toString();
  const data = await requestJson(`/api/openhouses?${query}`, options, 'open houses');
  if (!Array.isArray(data) || data.some(event => !event || typeof event !== 'object' || Array.isArray(event))) {
    throw new Error('The property service returned an invalid response.');
  }
  return data;
}

export async function fetchPropertyDetail(id, options = {}) {
  validateListingId(id);
  const data = await requestJson(`/api/properties/${encodeURIComponent(id)}`, options, 'property details');
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      typeof data.L_ListingID !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(data.L_ListingID)) {
    throw new Error('The property service returned an invalid response.');
  }
  return data;
}
