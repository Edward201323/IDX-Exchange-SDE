import { useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import useFavorites from '../hooks/useFavorites';
import usePageTitle from '../hooks/usePageTitle';
import { routeRendered } from '../utils/transition';

export default function FavoritesPage() {
  const { favorites } = useFavorites();
  usePageTitle('Saved homes');
  useLayoutEffect(() => { routeRendered(); }, []);
  return <main className="page favorites-page"><header className="page-heading"><h1>Saved homes</h1><p>Each home is shown as it was when you saved it.</p></header>
    {favorites.length ? <div className="property-grid">{favorites.map(property => <PropertyCard key={property.L_ListingID} property={property} />)}</div> : <div className="empty-state"><h2>No saved homes yet</h2><p>Select the heart on a listing to save it here.</p><Link className="primary-button" to="/">Search homes</Link></div>}
  </main>;
}
