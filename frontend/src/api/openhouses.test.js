import { fetchOpenHouses } from './client';

beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { jest.restoreAllMocks(); });
test('preserves leading-zero IDs, passes cancellation, and accepts an empty schedule', async () => {
  const controller = new AbortController();
  fetch.mockResolvedValue({ ok: true, json: async () => [] });
  await expect(fetchOpenHouses('00123', { signal: controller.signal })).resolves.toEqual([]);
  expect(fetch).toHaveBeenCalledWith('/api/properties/00123/openhouses', expect.objectContaining({ signal: controller.signal }));
});
test.each([null, {}, [null], [[]], [1]])('rejects malformed response %p', data => {
  fetch.mockResolvedValue({ ok: true, json: async () => data });
  return expect(fetchOpenHouses('123')).rejects.toThrow('invalid response');
});
test('invalid IDs never make a request', async () => {
  await expect(fetchOpenHouses('../invalid')).rejects.toThrow('Listing ID');
  expect(fetch).not.toHaveBeenCalled();
});
test.each([400, 404, 500])('propagates HTTP %p errors', status => {
  fetch.mockResolvedValue({ ok: false, status, json: async () => ({ error: 'Unable to load events' }) });
  return expect(fetchOpenHouses('123')).rejects.toThrow('Unable to load events');
});
