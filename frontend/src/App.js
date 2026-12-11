import { useLayoutEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { FavoritesProvider } from './hooks/useFavorites';
import { SearchMemoryProvider } from './hooks/useSearchMemory';
import ErrorBoundary from './components/ErrorBoundary';
import SiteHeader from './components/SiteHeader';
import ListingsPage from './pages/ListingsPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import FavoritesPage from './pages/FavoritesPage';
import OpenHouseCalendarPage from './pages/OpenHouseCalendarPage';

// A page reached by a link starts at the top. Going back or forward is left alone, so the
// browser (and the search page's own memory) can return to where the visitor was.
function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  useLayoutEffect(() => {
    if (navigationType !== 'POP') document.documentElement.scrollTop = 0;
  }, [pathname, navigationType]);
  return null;
}

export default function App() {
  return <ErrorBoundary><FavoritesProvider><SearchMemoryProvider>
    <ScrollToTop />
    <a className="skip-link" href="#content">Skip to content</a>
    <SiteHeader /><div id="content" tabIndex={-1}><Routes>
    <Route path="/" element={<ListingsPage />} />
    <Route path="/property/:id" element={<PropertyDetailPage />} />
    <Route path="/favorites" element={<FavoritesPage />} />
    <Route path="/openhouses" element={<OpenHouseCalendarPage />} />
    {/* Plain-language search now lives on the search page itself. */}
    <Route path="/search/natural" element={<Navigate to="/" replace />} />
    <Route path="*" element={<main className="page empty-state"><h1>Page not found</h1><Link to="/">Return to listings</Link></main>} />
  </Routes></div></SearchMemoryProvider></FavoritesProvider></ErrorBoundary>;
}
