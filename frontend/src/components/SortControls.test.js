import { render, screen, fireEvent } from '@testing-library/react';
import SortControls, { SORT_OPTIONS } from './SortControls';

test('renders every sort option with the default selected', () => {
  render(<SortControls value="" onChange={jest.fn()} />);
  const select = screen.getByLabelText('Sort by');
  expect(select).toHaveValue('');
  expect(screen.getAllByRole('option')).toHaveLength(SORT_OPTIONS.length);
  expect(screen.getByRole('option', { name: 'Price: low to high' })).toHaveValue('price-asc');
});

test('reflects the controlled value', () => {
  render(<SortControls value="date-desc" onChange={jest.fn()} />);
  expect(screen.getByLabelText('Sort by')).toHaveValue('date-desc');
});

test('reports a newly selected sort to onChange', () => {
  const onChange = jest.fn();
  render(<SortControls value="" onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'price-desc' } });
  expect(onChange).toHaveBeenCalledWith('price-desc');
});

test('reports clearing back to the default order', () => {
  const onChange = jest.fn();
  render(<SortControls value="beds-desc" onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: '' } });
  expect(onChange).toHaveBeenCalledWith('');
});
