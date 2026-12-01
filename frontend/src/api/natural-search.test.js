// Unit tests for fetchNaturalSearch against a mocked fetch.
import { fetchNaturalSearch } from './client';

const ok = body => ({ ok: true, status: 200, json: async () => body });
const valid = { total: 1, limit: 20, offset: 0, results: [{ L_ListingID: 'A1' }], interpreted: { city: 'irvine' } };

beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { delete global.fetch; });

test('POSTs the trimmed query as JSON and returns the payload', async () => {
  fetch.mockResolvedValue(ok(valid));
  await expect(fetchNaturalSearch('  homes in irvine  ')).resolves.toEqual(valid);
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('/api/search/natural');
  expect(options.method).toBe('POST');
  expect(options.headers).toEqual({ Accept: 'application/json', 'Content-Type': 'application/json' });
  expect(JSON.parse(options.body)).toEqual({ query: 'homes in irvine' });
});

test('rejects blank queries without calling fetch', async () => {
  await expect(fetchNaturalSearch('   ')).rejects.toThrow('Describe the home');
  await expect(fetchNaturalSearch(undefined)).rejects.toThrow('Describe the home');
  expect(fetch).not.toHaveBeenCalled();
});

test('surfaces the backend error message on HTTP failures', async () => {
  fetch.mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: 'Smart search is not configured yet.' }) });
  await expect(fetchNaturalSearch('homes')).rejects.toThrow('Smart search is not configured yet.');
});

test('falls back to a friendly message for non-JSON error bodies', async () => {
  fetch.mockResolvedValue({ ok: false, status: 502, json: async () => { throw new Error('bad json'); } });
  await expect(fetchNaturalSearch('homes')).rejects.toThrow('Unable to load smart search results (HTTP 502). Please try again.');
});

test.each([
  [{ ...valid, results: 'nope' }],
  [{ ...valid, total: -1 }],
  [{ ...valid, interpreted: null }],
  [{ ...valid, interpreted: [] }],
])('rejects malformed success payloads %j', async (body) => {
  fetch.mockResolvedValue(ok(body));
  await expect(fetchNaturalSearch('homes')).rejects.toThrow('invalid response');
});

test('connection failures use the shared friendly message', async () => {
  fetch.mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(fetchNaturalSearch('homes')).rejects.toThrow('Unable to reach the property service. Please try again.');
});

test('abort errors propagate for cancellation handling', async () => {
  fetch.mockRejectedValue(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
  await expect(fetchNaturalSearch('homes')).rejects.toMatchObject({ name: 'AbortError' });
});
