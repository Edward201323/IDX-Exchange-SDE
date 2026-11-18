import { render, screen } from '@testing-library/react';
import OpenHouseSchedule from './OpenHouseSchedule';

test('formats calendar date without timezone shifts and extracts JSON remarks', () => {
  render(<OpenHouseSchedule events={[{ id: 1, OpenHouseDate: '2026-11-22T00:00:00.000Z', OH_StartTime: '13:00:00', OH_EndTime: '15:30:00', all_data: '{"OpenHouseRemarks":"Use the side entrance"}' }]} />);
  expect(screen.getByText('Sunday, November 22, 2026')).toBeInTheDocument();
  expect(screen.getByText('1:00 PM – 3:30 PM')).toBeInTheDocument();
  expect(screen.getByText('Use the side entrance')).toBeInTheDocument();
});
test.each(['broken', null, '{"OpenHouseRemarks":{}}'])('bad legacy fields %p do not crash', all_data => {
  render(<OpenHouseSchedule events={[{ OpenHouseDate: '0000-00-00', OH_StartTime: '25:00:00', all_data }]} />);
  expect(screen.getByText('Date unavailable')).toBeInTheDocument();
  expect(screen.getByText('Time unavailable – Time unavailable')).toBeInTheDocument();
});
test('empty schedule has the required message', () => {
  render(<OpenHouseSchedule events={[]} />);
  expect(screen.getByText('No open houses scheduled')).toBeInTheDocument();
});
