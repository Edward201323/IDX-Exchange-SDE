import { fetchOpenHouses, fetchOpenHousesInRange } from './client';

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

describe('fetchOpenHousesInRange', () => {
  test('requests the range with cancellation and accepts an empty month', async () => {
    const controller = new AbortController();
    fetch.mockResolvedValue({ ok: true, json: async () => [] });
    await expect(fetchOpenHousesInRange('2026-12-01', '2026-12-31', { signal: controller.signal })).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledWith('/api/openhouses?startDate=2026-12-01&endDate=2026-12-31', expect.objectContaining({ signal: controller.signal }));
  });
  test.each([['12/01/2026', '2026-12-31'], ['2026-12-01', ''], [null, '2026-12-31']])('invalid dates %p/%p never make a request', async (start, end) => {
    await expect(fetchOpenHousesInRange(start, end)).rejects.toThrow('YYYY-MM-DD');
    expect(fetch).not.toHaveBeenCalled();
  });
  test.each([null, {}, [null], [1]])('rejects malformed response %p', data => {
    fetch.mockResolvedValue({ ok: true, json: async () => data });
    return expect(fetchOpenHousesInRange('2026-12-01', '2026-12-31')).rejects.toThrow('invalid response');
  });
  test('propagates HTTP errors', () => {
    fetch.mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: 'startDate is required in YYYY-MM-DD format' }) });
    return expect(fetchOpenHousesInRange('2026-12-01', '2026-12-31')).rejects.toThrow('startDate is required');
  });
});
