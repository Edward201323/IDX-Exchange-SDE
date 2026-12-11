import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { FavoritesProvider } from './hooks/useFavorites';
import { SearchMemoryProvider } from './hooks/useSearchMemory';
import ErrorBoundary from './components/ErrorBoundary';
import SiteHeader from './components/SiteHeader';
import ListingsPage from './pages/ListingsPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import FavoritesPage from './pages/FavoritesPage';
import OpenHouseCalendarPage from './pages/OpenHouseCalendarPage';

export default function App() {
  return <ErrorBoundary><FavoritesProvider><SearchMemoryProvider>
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
