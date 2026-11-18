import { fireEvent, render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

test('catches render failures and allows recovery after the fault is removed', () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  let fail = true;
  function Child() { if (fail) throw new Error('Render failure'); return <p>Recovered</p>; }
  try {
    render(<ErrorBoundary><Child /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('link', { name: 'Return to listings' })).toHaveAttribute('href', '/');
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered')).toBeInTheDocument();
  } finally { consoleError.mockRestore(); }
});
