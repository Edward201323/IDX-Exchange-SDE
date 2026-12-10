import { createContext, useContext, useRef } from 'react';

// Remembers the last search (filters, page, sort, results) for the life of the app shell,
// so coming back from a listing shows the same results instead of a loading state.
const SearchMemoryContext = createContext(null);

export function SearchMemoryProvider({ children }) {
  const memory = useRef(null);
  return <SearchMemoryContext.Provider value={memory}>{children}</SearchMemoryContext.Provider>;
}

// Returns a ref ({ current }) inside the provider, or null when rendered standalone.
export default function useSearchMemory() { return useContext(SearchMemoryContext); }
