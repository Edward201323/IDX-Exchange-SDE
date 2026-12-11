import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { FAVORITES_KEY } from './hooks/useFavorites';
import { fetchProperties, fetchPropertyDetail, fetchOpenHouses } from './api/client';

jest.mock('./api/client', () => ({ fetchProperties: jest.fn(), fetchPropertyDetail: jest.fn(), fetchOpenHouses: jest.fn() }));
const property = { L_ListingID: '00123', L_Address: '123 Garden Lane', L_Photos: '["https://example.com/1.jpg","https://example.com/2.jpg"]', YearBuilt: 2001, LMD_MP_Latitude: 33.68, LMD_MP_Longitude: -117.82 };
function mount(path = '/') { return render(<MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><App /></MemoryRouter>); }
beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  fetchProperties.mockResolvedValue({ results: [property], total: 1 });
  fetchPropertyDetail.mockResolvedValue(property);
  fetchOpenHouses.mockResolvedValue([]);
});

test('listings → detail → back, carousel does not navigate, and saved favorites survive remount', async () => {
  const view = mount();
  await screen.findByRole('link', { name: property.L_Address });
  fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
  expect(fetchPropertyDetail).not.toHaveBeenCalled();
  const heart = screen.getByRole('button', { name: /^Save / });
  fireEvent.click(heart);
  expect(heart).toHaveAttribute('aria-pressed', 'true');
  expect(fetchPropertyDetail).not.toHaveBeenCalled();
  expect(screen.getByRole('link', { name: 'Saved (1)' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: property.L_Address }));
  await screen.findByRole('heading', { name: property.L_Address });
  expect(fetchPropertyDetail).toHaveBeenCalledWith('00123', expect.any(Object));
  expect(await screen.findByText('2001')).toBeInTheDocument();
  expect(await screen.findByText('No open houses scheduled')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open full-screen photos' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  fireEvent.click(screen.getByRole('link', { name: /Back to listings/ }));
  await screen.findByRole('link', { name: property.L_Address });
  view.unmount();
  mount('/favorites');
  expect(screen.getByRole('link', { name: property.L_Address })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Remove .* from saved/ }));
  expect(screen.getByText('No saved homes yet')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Saved (0)' })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem(FAVORITES_KEY))).toEqual([]);
});

test('unknown listing is recoverable and open-house failure does not hide property details', async () => {
  fetchPropertyDetail.mockRejectedValueOnce(new Error('Property not found'));
  fetchOpenHouses.mockRejectedValue(new Error('Service unavailable'));
  mount('/property/unknown');
  expect(await screen.findByRole('alert')).toHaveTextContent('Property not found');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByRole('heading', { name: property.L_Address });
  expect(screen.getByRole('alert')).toHaveTextContent('Unable to load open houses');
  fetchOpenHouses.mockResolvedValue([]);
  fireEvent.click(screen.getByRole('button', { name: 'Retry open houses' }));
  await screen.findByText('No open houses scheduled');
});

test('leaving a pending detail request aborts it and ignores its late result', async () => {
  let resolve;
  fetchPropertyDetail.mockReturnValue(new Promise(r => { resolve = r; }));
  mount('/property/00123');
  fireEvent.click(screen.getByRole('link', { name: /Back to listings/ }));
  await screen.findByRole('link', { name: property.L_Address });
  expect(fetchPropertyDetail.mock.calls[0][1].signal.aborted).toBe(true);
  await act(async () => resolve(property));
  expect(screen.queryByRole('heading', { name: property.L_Address, level: 1 })).not.toBeInTheDocument();
});

test('broken saved JSON and storage write failures remain usable', async () => {
  localStorage.setItem(FAVORITES_KEY, 'broken');
  mount();
  expect(screen.getByRole('alert')).toHaveTextContent('could not be read');
  await screen.findByRole('link', { name: property.L_Address });
  const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
  try {
    fireEvent.click(screen.getByRole('button', { name: /^Save / }));
    expect(screen.getByRole('link', { name: 'Saved (1)' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('this visit only');
  } finally { write.mockRestore(); }
});

test('favorites synchronize with another tab and filter malformed saved records', () => {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify([null, {}, property, property]));
  mount('/favorites');
  expect(screen.getAllByRole('article')).toHaveLength(1);
  localStorage.setItem(FAVORITES_KEY, '[]');
  fireEvent(window, new StorageEvent('storage', { key: FAVORITES_KEY }));
  expect(screen.getByText('No saved homes yet')).toBeInTheDocument();
});

test('unknown routes offer a way home', () => {
  mount('/does-not-exist');
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  expect(within(screen.getByRole('main')).getByRole('link')).toHaveAttribute('href', '/');
});

test('a listing opened from Saved shows what was saved, waits for the rest, and reports a failed load', async () => {
  const snapshot = { L_ListingID: '00123', L_Address: '123 Garden Lane', L_SystemPrice: 850000, L_Photos: property.L_Photos };
  localStorage.setItem(FAVORITES_KEY, JSON.stringify([snapshot]));
  let settle;
  fetchPropertyDetail.mockReturnValue(new Promise((resolve, reject) => { settle = { resolve, reject }; }));
  mount('/favorites');
  fireEvent.click(screen.getByRole('link', { name: '123 Garden Lane' }));
  expect(await screen.findByRole('heading', { name: '123 Garden Lane', level: 1 })).toBeInTheDocument();
  expect(screen.getByText('$850,000')).toBeInTheDocument();
  expect(screen.getByText('Loading the rest of this listing…')).toBeInTheDocument();
  // Nothing is claimed about fields the saved copy never had.
  expect(screen.queryByText('No description available.')).not.toBeInTheDocument();
  expect(screen.queryByText('Location unavailable.')).not.toBeInTheDocument();
  await act(async () => settle.reject(new Error('Property not found')));
  expect(screen.getByRole('heading', { name: 'Unable to load property' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '123 Garden Lane' })).not.toBeInTheDocument();
});

test('results stay on screen when the background refresh after coming back fails', async () => {
  const full = { ...property, L_Remarks: 'A bright home.' };
  fetchProperties.mockResolvedValueOnce({ results: [full], total: 1 }).mockRejectedValueOnce(new Error('Service unavailable'));
  fetchPropertyDetail.mockResolvedValue(full);
  mount();
  fireEvent.click(await screen.findByRole('link', { name: property.L_Address }));
  await screen.findByRole('heading', { name: property.L_Address, level: 1 });
  fireEvent.click(screen.getByRole('link', { name: /Back to listings/ }));
  expect(await screen.findByRole('link', { name: property.L_Address })).toBeInTheDocument();
  // Let the rejected refresh settle.
  await act(async () => { await Promise.resolve(); });
  expect(fetchProperties).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('link', { name: property.L_Address })).toBeInTheDocument();
  expect(screen.queryByText(/couldn’t load the listings/)).not.toBeInTheDocument();
});
