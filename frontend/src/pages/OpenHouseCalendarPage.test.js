/* eslint-disable testing-library/no-node-access --
   Day cells are found via their date number's enclosing <td>; the cells carry no
   distinguishing accessible name, so closest('td') is the reliable lookup. */
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { render as rtlRender, screen, fireEvent, within } from '@testing-library/react';
import OpenHouseCalendarPage from './OpenHouseCalendarPage';
import { fetchOpenHousesInRange } from '../api/client';

jest.mock('../api/client', () => ({ ...jest.requireActual('../api/client'), fetchOpenHousesInRange: jest.fn() }));
beforeEach(() => jest.clearAllMocks());

const december = { year: 2026, index: 11 };
const event = (id, date, extra = {}) => ({
  id, L_ListingID: String(id), OpenHouseDate: date, OH_StartTime: '13:30:00', OH_EndTime: '15:30:00',
  L_Address: `${id} Garden Lane`, all_data: '{"OpenHouseRemarks":"Refreshments"}', ...extra,
});

function DetailProbe() { return <p>Detail {useParams().id}</p>; }
function render() {
  return rtlRender(<MemoryRouter initialEntries={['/openhouses']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Routes>
      <Route path="/openhouses" element={<OpenHouseCalendarPage initialMonth={december} />} />
      <Route path="/property/:id" element={<DetailProbe />} />
    </Routes>
  </MemoryRouter>);
}

test('renders events in the cells of their calendar days', async () => {
  fetchOpenHousesInRange.mockResolvedValue([event(100, '2026-12-05'), event(200, '2026-12-05'), event(300, '2026-12-12')]);
  render();
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  expect(await screen.findByText('3 open houses in December 2026')).toBeInTheDocument();
  expect(fetchOpenHousesInRange).toHaveBeenCalledWith('2026-12-01', '2026-12-31', expect.any(Object));
  const dayFive = screen.getByText('5').closest('td');
  expect(within(dayFive).getByRole('link', { name: /100 Garden Lane/ })).toHaveTextContent('1:30 PM');
  expect(within(dayFive).getByRole('link', { name: /200 Garden Lane/ })).toBeInTheDocument();
  const dayTwelve = screen.getByText('12').closest('td');
  expect(within(dayTwelve).getByRole('link', { name: /300 Garden Lane/ })).toBeInTheDocument();
  expect(within(screen.getByText('6').closest('td')).queryByRole('link')).not.toBeInTheDocument();
});

test('month navigation fetches the new range and updates the heading', async () => {
  fetchOpenHousesInRange.mockResolvedValue([]);
  render();
  await screen.findByText('No open houses scheduled in December 2026.');
  fireEvent.click(screen.getByRole('button', { name: /Next month/ }));
  expect(await screen.findByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
  expect(fetchOpenHousesInRange).toHaveBeenLastCalledWith('2027-01-01', '2027-01-31', expect.any(Object));
  fireEvent.click(screen.getByRole('button', { name: /Previous month/ }));
  fireEvent.click(screen.getByRole('button', { name: /Previous month/ }));
  expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
  expect(fetchOpenHousesInRange).toHaveBeenLastCalledWith('2026-11-01', '2026-11-30', expect.any(Object));
});

test('navigating months cancels the in-flight request', async () => {
  fetchOpenHousesInRange.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce([]);
  render();
  fireEvent.click(screen.getByRole('button', { name: /Next month/ }));
  await screen.findByText('No open houses scheduled in January 2027.');
  expect(fetchOpenHousesInRange.mock.calls[0][2].signal.aborted).toBe(true);
});

test('clicking an event navigates to the property detail page', async () => {
  fetchOpenHousesInRange.mockResolvedValue([event(100, '2026-12-05')]);
  render();
  fireEvent.click(await screen.findByRole('link', { name: /100 Garden Lane/ }));
  expect(await screen.findByText('Detail 100')).toBeInTheDocument();
});

test('handles malformed event data without crashing', async () => {
  fetchOpenHousesInRange.mockResolvedValue([
    event(100, '2026-12-05', { all_data: '{broken', L_Address: null, OH_StartTime: 'later' }),
    event(200, 'not-a-date'),
    event(300, '2026-12-08', { L_ListingID: null }),
  ]);
  render();
  await screen.findByText('3 open houses in December 2026');
  const dayFive = screen.getByText('5', { selector: '.calendar-date' }).closest('td');
  expect(within(dayFive).getByRole('link', { name: /Address unavailable/ })).toHaveTextContent('Time unavailable');
  const dayEight = screen.getByText('8').closest('td');
  expect(within(dayEight).queryByRole('link')).not.toBeInTheDocument();
  expect(within(dayEight).getByText(/300 Garden Lane/)).toBeInTheDocument();
});

test('shows API errors and retries the same month', async () => {
  fetchOpenHousesInRange.mockRejectedValueOnce(new Error('Service unavailable')).mockResolvedValueOnce([]);
  render();
  expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByText('No open houses scheduled in December 2026.');
  expect(fetchOpenHousesInRange).toHaveBeenCalledTimes(2);
  expect(fetchOpenHousesInRange).toHaveBeenLastCalledWith('2026-12-01', '2026-12-31', expect.any(Object));
});

test('a busy day previews three events and pages the rest in a day list', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  fetchOpenHousesInRange.mockResolvedValue(Array.from({ length: 120 }, (_, i) => event(1000 + i, '2026-12-05')));
  render();
  await screen.findByText('120 open houses in December 2026');
  const dayFive = screen.getByText('5', { selector: '.calendar-date' }).closest('td');
  expect(within(dayFive).getAllByRole('link')).toHaveLength(3);
  expect(screen.queryByRole('region')).not.toBeInTheDocument();

  fireEvent.click(within(dayFive).getByRole('button', { name: '+117 more' }));
  const dayList = screen.getByRole('region', { name: '120 open houses on Saturday, December 5, 2026' });
  expect(screen.getByRole('heading', { name: /120 open houses on Saturday/ })).toHaveFocus();
  expect(within(dayList).getAllByRole('link')).toHaveLength(50);
  fireEvent.click(within(dayList).getByRole('button', { name: 'Show 50 more' }));
  expect(within(dayList).getAllByRole('link')).toHaveLength(100);
  fireEvent.click(within(dayList).getByRole('button', { name: 'Show 20 more' }));
  expect(within(dayList).getAllByRole('link')).toHaveLength(120);
  expect(within(dayList).queryByRole('button', { name: /Show/ })).not.toBeInTheDocument();

  fireEvent.click(within(dayList).getByRole('link', { name: /1119 Garden Lane/ }));
  expect(await screen.findByText('Detail 1119')).toBeInTheDocument();
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});

test('the day list closes on request and when the month changes', async () => {
  fetchOpenHousesInRange.mockResolvedValue(Array.from({ length: 5 }, (_, i) => event(1000 + i, '2026-12-05')));
  render();
  await screen.findByText('5 open houses in December 2026');
  fireEvent.click(screen.getByRole('button', { name: '+2 more' }));
  fireEvent.click(within(screen.getByRole('region')).getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('region')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '+2 more' }));
  expect(screen.getByRole('region')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Next month/ }));
  await screen.findByText('5 open houses in January 2027');
  expect(screen.queryByRole('region')).not.toBeInTheDocument();
});
