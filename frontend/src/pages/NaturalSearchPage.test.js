import { MemoryRouter } from 'react-router-dom';
import { act, render as rtlRender, screen, fireEvent } from '@testing-library/react';
import NaturalSearchPage, { RECENT_SEARCHES_KEY } from './NaturalSearchPage';
import { FavoritesProvider } from '../hooks/useFavorites';
import { fetchNaturalSearch } from '../api/client';

jest.mock('../api/client', () => ({ ...jest.requireActual('../api/client'), fetchNaturalSearch: jest.fn() }));

function render() {
  return rtlRender(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><FavoritesProvider><NaturalSearchPage /></FavoritesProvider></MemoryRouter>);
}
function submit(text) {
  fireEvent.change(screen.getByLabelText('Describe it'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: /Search/ }));
}
const success = {
  total: 42, limit: 20, offset: 0,
  results: [{ L_ListingID: 'NL1', L_Address: 'Claude Court' }],
  interpreted: { city: 'beverly hills', maxPrice: 800000, beds: 3 },
};
beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('submits the query, shows a loading indicator, then renders property cards', async () => {
  let resolve;
  fetchNaturalSearch.mockReturnValue(new Promise(r => { resolve = r; }));
  render();
  submit('3 bed in Beverly Hills under $800k');
  expect(screen.getByRole('status')).toHaveTextContent('Asking Claude…');
  expect(screen.getByText('Reading your request and matching homes…')).toBeInTheDocument();
  await act(async () => { resolve(success); });
  expect(await screen.findByText('Claude Court')).toBeInTheDocument();
  expect(screen.getByRole('note')).toHaveTextContent('Showing 1 of 42 matching properties');
  expect(fetchNaturalSearch).toHaveBeenCalledWith('3 bed in Beverly Hills under $800k', expect.any(Object));
});

test('displays the interpreted filters after a search', async () => {
  fetchNaturalSearch.mockResolvedValue(success);
  render();
  submit('3 bed in Beverly Hills under $800k');
  expect(await screen.findByRole('status')).toHaveTextContent('Searching: city “beverly hills” · up to $800,000 · 3+ beds');
});

test('shows the backend message when no filters could be extracted', async () => {
  fetchNaturalSearch.mockResolvedValue({ total: 0, limit: 20, offset: 0, results: [], interpreted: {}, message: "We couldn't identify any search filters in that." });
  render();
  submit('cheap houses with lots of space');
  expect(await screen.findByText(/couldn't identify any search filters/)).toBeInTheDocument();
  expect(screen.queryByText('No properties matched.')).not.toBeInTheDocument();
});

test('shows an empty state when filters matched nothing', async () => {
  fetchNaturalSearch.mockResolvedValue({ ...success, total: 0, results: [] });
  render();
  submit('castles in irvine');
  expect(await screen.findByText('No properties matched.')).toBeInTheDocument();
});

test('shows service errors with retry', async () => {
  fetchNaturalSearch.mockRejectedValueOnce(new Error('The smart search service is temporarily unavailable. Please try again in a moment.'))
    .mockResolvedValueOnce(success);
  render();
  submit('homes in irvine');
  expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Claude Court')).toBeInTheDocument();
  expect(fetchNaturalSearch).toHaveBeenCalledTimes(2);
});

test('recent searches persist to localStorage and re-run when clicked', async () => {
  const home = address => ({ ...success, results: [{ L_ListingID: address, L_Address: address }] });
  fetchNaturalSearch.mockResolvedValueOnce(home('First Home'))
    .mockResolvedValueOnce(home('Second Home')).mockResolvedValueOnce(home('Third Home'));
  render();
  submit('first search');
  await screen.findByText('First Home');
  submit('second search');
  await screen.findByText('Second Home');
  expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY))).toEqual(['second search', 'first search']);
  fireEvent.click(screen.getByRole('button', { name: 'first search' }));
  await screen.findByText('Third Home');
  expect(fetchNaturalSearch).toHaveBeenLastCalledWith('first search', expect.any(Object));
  // Re-running moves the query to the front without duplicating it.
  expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY))).toEqual(['first search', 'second search']);
});

test('saved searches render as chips on load and broken storage is ignored', () => {
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['pool homes', 42, '  ', 'condos']));
  render();
  expect(screen.getByRole('button', { name: 'pool homes' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'condos' })).toBeInTheDocument();
  localStorage.setItem(RECENT_SEARCHES_KEY, 'not json');
  expect(() => render()).not.toThrow();
});

test('blank input does not trigger a search', () => {
  render();
  submit('   ');
  expect(fetchNaturalSearch).not.toHaveBeenCalled();
});
