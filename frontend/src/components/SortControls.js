// Sort selector for the listings page. Option values are "sortBy-sortOrder"
// pairs understood by the API; the empty value means the server default order.
export const SORT_OPTIONS = [
  { value: '', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'date-desc', label: 'Newest listings' },
  { value: 'date-asc', label: 'Oldest listings' },
  { value: 'sqft-desc', label: 'Largest first' },
  { value: 'beds-desc', label: 'Most beds' },
];

export default function SortControls({ value, onChange }) {
  return (
    <label className="sort-controls">Sort by
      <select value={value} onChange={event => onChange(event.target.value)}>
        {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
