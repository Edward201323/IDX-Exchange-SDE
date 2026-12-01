import { Link, Route, Routes } from 'react-router-dom';
import { FavoritesProvider } from './hooks/useFavorites';
import ErrorBoundary from './components/ErrorBoundary';
import SiteHeader from './components/SiteHeader';
import ListingsPage from './pages/ListingsPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import FavoritesPage from './pages/FavoritesPage';
import OpenHouseCalendarPage from './pages/OpenHouseCalendarPage';
import NaturalSearchPage from './pages/NaturalSearchPage';

export default function App() {
  return <ErrorBoundary><FavoritesProvider><SiteHeader /><Routes>
    <Route path="/" element={<ListingsPage />} />
    <Route path="/property/:id" element={<PropertyDetailPage />} />
    <Route path="/favorites" element={<FavoritesPage />} />
    <Route path="/openhouses" element={<OpenHouseCalendarPage />} />
    <Route path="/search/natural" element={<NaturalSearchPage />} />
    <Route path="*" element={<main className="empty-state"><h1>Page not found</h1><Link to="/">Return to listings</Link></main>} />
  </Routes></FavoritesProvider></ErrorBoundary>;
}
