// Describing a home in plain language: Claude's interpretation becomes ordinary filters.
import { MemoryRouter } from 'react-router-dom';
import { act, render as rtlRender, screen, fireEvent } from '@testing-library/react';
import ListingsPage from './ListingsPage';
import { RECENT_SEARCHES_KEY } from '../hooks/useRecentSearches';
import { fetchNaturalSearch, fetchProperties } from '../api/client';

jest.mock('../api/client', () => ({ ...jest.requireActual('../api/client'), fetchProperties: jest.fn(), fetchNaturalSearch: jest.fn() }));
const page = address => ({ total: 1, results: [{ L_ListingID: address, L_Address: address }] });
const understood = { total: 42, limit: 20, offset: 0, results: [], interpreted: { city: 'beverly hills', maxPrice: 800000, beds: 3 } };
function render() { return rtlRender(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><ListingsPage /></MemoryRouter>); }
function describe_(text) {
  fireEvent.change(screen.getByLabelText('Describe a home'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
}
beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); window.scrollTo = jest.fn(); });

test('a description becomes filters, which drive the normal search, the chips and the drawer', async () => {
  let resolve;
  fetchNaturalSearch.mockReturnValue(new Promise(r => { resolve = r; }));
  fetchProperties.mockResolvedValueOnce(page('Everything Lane')).mockResolvedValueOnce(page('Claude Court'));
  render();
  await screen.findByText('Everything Lane');
  describe_('3 bed in Beverly Hills under $800k');
  expect(screen.getByRole('status')).toHaveTextContent('Reading your description…');
  // Current results stay on screen while the description is read.
  expect(screen.getByText('Everything Lane')).toBeInTheDocument();
  await act(async () => { resolve(understood); });
  expect(await screen.findByText('Claude Court')).toBeInTheDocument();
  expect(fetchNaturalSearch).toHaveBeenCalledWith('3 bed in Beverly Hills under $800k', expect.any(Object));
  expect(fetchProperties).toHaveBeenLastCalledWith({ city: 'beverly hills', maxPrice: '800000', beds: '3', limit: 20, offset: 0 }, expect.any(Object));
  ['Beverly Hills', 'Up to $800,000', '3+ beds'].forEach(label => expect(screen.getByRole('button', { name: `Remove filter: ${label}` })).toBeInTheDocument());
  expect(screen.getByLabelText('City')).toHaveValue('beverly hills');
  expect(screen.getByLabelText('Maximum price')).toHaveValue(800000);
  expect(screen.getByLabelText('Beds')).toHaveValue('3');
  expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY))).toEqual(['3 bed in Beverly Hills under $800k']);
});

test('removing a chip searches again without that filter', async () => {
  fetchNaturalSearch.mockResolvedValue(understood);
  fetchProperties.mockResolvedValue(page('Some Home'));
  render();
  await screen.findByText('Some Home');
  describe_('3 bed in Beverly Hills under $800k');
  fireEvent.click(await screen.findByRole('button', { name: 'Remove filter: 3+ beds' }));
  await screen.findByText('Some Home');
  expect(fetchProperties).toHaveBeenLastCalledWith({ city: 'beverly hills', maxPrice: '800000', limit: 20, offset: 0 }, expect.any(Object));
  expect(screen.queryByRole('button', { name: 'Remove filter: 3+ beds' })).not.toBeInTheDocument();
  expect(screen.getByLabelText('Beds')).toHaveValue('');
});

test('a description with nothing to filter on explains why and leaves the results alone', async () => {
  fetchNaturalSearch.mockResolvedValue({ total: 0, limit: 20, offset: 0, results: [], interpreted: {}, message: "We couldn't identify any search filters in that." });
  fetchProperties.mockResolvedValue(page('Everything Lane'));
  render();
  await screen.findByText('Everything Lane');
  describe_('cheap houses with lots of space');
  expect(await screen.findByRole('note')).toHaveTextContent("couldn't identify any search filters");
  expect(screen.getByText('Everything Lane')).toBeInTheDocument();
  expect(fetchProperties).toHaveBeenCalledTimes(1);
});

test('a failed description shows the reason, keeps the results, and filters still work', async () => {
  fetchNaturalSearch.mockRejectedValue(new Error('The smart search service is temporarily unavailable.'));
  fetchProperties.mockResolvedValueOnce(page('Everything Lane')).mockResolvedValueOnce(page('Irvine Home'));
  render();
  await screen.findByText('Everything Lane');
  describe_('3 bed in Irvine');
  expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable');
  expect(screen.getByText('Everything Lane')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Irvine' } });
  fireEvent.click(screen.getByRole('button', { name: /Search properties/ }));
  expect(await screen.findByText('Irvine Home')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('an empty description does nothing', async () => {
  fetchProperties.mockResolvedValue(page('Everything Lane'));
  render();
  await screen.findByText('Everything Lane');
  describe_('   ');
  expect(fetchNaturalSearch).not.toHaveBeenCalled();
});

test('opening Filters while a description is being read cancels it, so the draft is not replaced', async () => {
  let resolve;
  fetchNaturalSearch.mockReturnValue(new Promise(r => { resolve = r; }));
  fetchProperties.mockResolvedValue(page('Everything Lane'));
  render();
  await screen.findByText('Everything Lane');
  describe_('3 bed in Beverly Hills under $800k');
  fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
  expect(fetchNaturalSearch.mock.calls[0][1].signal.aborted).toBe(true);
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1-1 of 1 properties');
  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Tustin' } });
  await act(async () => { resolve(understood); });
  expect(screen.getByLabelText('City')).toHaveValue('Tustin');
  expect(fetchProperties).toHaveBeenCalledTimes(1);
});

test('a hand-made filter change clears the description it no longer matches; a zero price reads as $0', async () => {
  fetchNaturalSearch.mockResolvedValue(understood);
  fetchProperties.mockResolvedValue(page('Some Home'));
  render();
  await screen.findByText('Some Home');
  describe_('3 bed in Beverly Hills under $800k');
  await screen.findByRole('button', { name: 'Remove filter: 3+ beds' });
  expect(screen.getByLabelText('Describe a home')).toHaveValue('3 bed in Beverly Hills under $800k');
  fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '0' } });
  fireEvent.click(screen.getByRole('button', { name: /Search properties/ }));
  expect(await screen.findByRole('button', { name: 'Remove filter: From $0' })).toBeInTheDocument();
  expect(screen.getByLabelText('Describe a home')).toHaveValue('');
});
