import { fireEvent, render, screen, within } from '@testing-library/react';
import PropertyImageGallery from './PropertyImageGallery';

test('thumbnail selection, modal buttons, keyboard navigation, focus trap and Escape', () => {
  render(<PropertyImageGallery address="Home" photos='["https://example.com/1.jpg","https://example.com/2.jpg"]' />);
  fireEvent.click(screen.getByRole('button', { name: 'Show photo 2' }));
  const opener = screen.getByRole('button', { name: 'Open full-screen photos' });
  expect(within(opener).getByRole('img')).toHaveAttribute('src', 'https://example.com/2.jpg');
  fireEvent.click(opener);
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Close photos' })).toHaveFocus();
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
  expect(within(dialog).getByRole('button', { name: 'Next photo' })).toHaveFocus();
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'https://example.com/1.jpg');
  fireEvent.keyDown(document, { key: 'ArrowLeft' });
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'https://example.com/2.jpg');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Previous photo' }));
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'https://example.com/1.jpg');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Next photo' }));
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'https://example.com/2.jpg');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
  expect(document.body.style.overflow).toBe('');
});

test('single photo, failed image, and click-outside close', () => {
  render(<PropertyImageGallery address="Home" photos={['https://example.com/1.jpg']} />);
  fireEvent.error(screen.getByRole('img'));
  fireEvent.click(screen.getByRole('button', { name: 'Open full-screen photos' }));
  expect(screen.queryByRole('button', { name: 'Next photo' })).not.toBeInTheDocument();
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('Photo unavailable')).toBeInTheDocument();
  fireEvent.click(dialog);
  expect(dialog).toBeInTheDocument();
  // The click-outside target is the backdrop node, which exposes no accessible role.
  // eslint-disable-next-line testing-library/no-node-access
  fireEvent.click(dialog.parentElement);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test.each([null, 'invalid', '[]'])('missing photos %p cannot open an empty modal', photos => {
  render(<PropertyImageGallery address="Home" photos={photos} />);
  expect(screen.getByRole('button', { name: 'Open full-screen photos' })).toBeDisabled();
  expect(screen.getByText('Photo unavailable')).toBeInTheDocument();
});
