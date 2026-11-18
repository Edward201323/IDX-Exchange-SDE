import { render, screen } from '@testing-library/react';
import PropertyMap from './PropertyMap';

test('coordinates build the embedded map and directions URL', () => {
  render(<PropertyMap latitude="33.68" longitude="-117.82" apiKey="test-key" />);
  const url = new URL(screen.getByTitle('Property location map').src);
  expect(url.searchParams.get('q')).toBe('33.68,-117.82');
  expect(url.searchParams.get('key')).toBe('test-key');
  expect(screen.getByRole('link', { name: 'Get Directions' })).toHaveAttribute('href', 'https://www.google.com/maps/dir/?api=1&destination=33.68%2C-117.82');
});
test.each([[null, -117], [33, null], [0, 0], ['bad', -117], [91, 1], [33, 181]])('invalid coordinates %p %p never embed', (latitude, longitude) => {
  render(<PropertyMap latitude={latitude} longitude={longitude} apiKey="test-key" />);
  expect(screen.queryByTitle('Property location map')).not.toBeInTheDocument();
  expect(screen.getByText('Location unavailable.')).toBeInTheDocument();
});
test('missing key still offers directions', () => {
  render(<PropertyMap latitude={33} longitude={-117} apiKey="" />);
  expect(screen.queryByTitle('Property location map')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Get Directions' })).toBeInTheDocument();
});
