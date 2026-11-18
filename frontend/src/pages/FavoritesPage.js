import { Link } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import useFavorites from '../hooks/useFavorites';

export default function FavoritesPage() {
  const { favorites } = useFavorites();
  return <main className="favorites-page"><h1>Your favorites</h1><p>Keep the places you love close. Saved property details reflect when you added them.</p>
    {favorites.length ? <div className="property-grid">{favorites.map(property => <PropertyCard key={property.L_ListingID} property={property} />)}</div> : <div className="empty-state"><h2>No favorites yet</h2><p>Select a heart on a listing to save it here.</p><Link to="/">Explore properties</Link></div>}
  </main>;
}
