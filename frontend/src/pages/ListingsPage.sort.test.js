// Sorting behavior on the listings page: sort persists across pages but resets with filters.
import { MemoryRouter } from 'react-router-dom';
import { render as rtlRender, screen, fireEvent } from '@testing-library/react';
import ListingsPage from './ListingsPage';
import { fetchProperties } from '../api/client';

jest.mock('../api/client', () => ({ ...jest.requireActual('../api/client'), fetchProperties: jest.fn() }));
const pageResult = (total, start, count = 20) => ({
  total, results: Array.from({ length: count }, (_, i) => ({ L_ListingID: String(start + i), L_Address: `Home ${start + i}` })),
});
beforeEach(() => { jest.clearAllMocks(); window.scrollTo = jest.fn(); });
function render(ui) { return rtlRender(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{ui}</MemoryRouter>); }

test('selecting a sort refetches page one with sortBy and sortOrder', async () => {
  fetchProperties.mockResolvedValue(pageResult(45, 1));
  render(<ListingsPage />);
  await screen.findByText('Home 1');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('Showing 21-40 of 45 properties');
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'price-desc' } });
  await screen.findByText('Home 1');
  expect(fetchProperties).toHaveBeenLastCalledWith(
    { sortBy: 'price', sortOrder: 'desc', limit: 20, offset: 0 }, expect.any(Object));
});

test('sort persists across page changes and retry', async () => {
  fetchProperties.mockResolvedValueOnce(pageResult(45, 1))
    .mockResolvedValueOnce(pageResult(45, 1))
    .mockResolvedValueOnce(pageResult(45, 21))
    .mockRejectedValueOnce(new Error('Temporary failure'))
    .mockResolvedValueOnce(pageResult(45, 41, 5));
  render(<ListingsPage />);
  await screen.findByText('Home 1');
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'sqft-desc' } });
  await screen.findByText('Home 1');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('Home 21');
  expect(fetchProperties).toHaveBeenLastCalledWith(
    { sortBy: 'sqft', sortOrder: 'desc', limit: 20, offset: 20 }, expect.any(Object));
  expect(screen.getByLabelText('Sort by')).toHaveValue('sqft-desc');
  fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByText('Home 41');
  expect(fetchProperties).toHaveBeenLastCalledWith(
    { sortBy: 'sqft', sortOrder: 'desc', limit: 20, offset: 40 }, expect.any(Object));
});

test('searching or clearing filters resets the sort', async () => {
  fetchProperties.mockResolvedValue(pageResult(45, 1));
  render(<ListingsPage />);
  await screen.findByText('Home 1');
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'beds-desc' } });
  await screen.findByText('Home 1');
  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Irvine' } });
  fireEvent.click(screen.getByRole('button', { name: /Search properties/ }));
  await screen.findByText('Home 1');
  expect(fetchProperties).toHaveBeenLastCalledWith({ city: 'Irvine', limit: 20, offset: 0 }, expect.any(Object));
  expect(fetchProperties.mock.calls.at(-1)[0].sortBy).toBeUndefined();
  expect(screen.getByLabelText('Sort by')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'price-asc' } });
  await screen.findByText('Home 1');
  fireEvent.click(screen.getByRole('button', { name: /Clear filters/ }));
  await screen.findByText('Home 1');
  expect(fetchProperties).toHaveBeenLastCalledWith({ limit: 20, offset: 0 }, expect.any(Object));
  expect(fetchProperties.mock.calls.at(-1)[0].sortOrder).toBeUndefined();
  expect(screen.getByLabelText('Sort by')).toHaveValue('');
});
