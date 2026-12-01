import { Link } from 'react-router-dom';
import useFavorites from '../hooks/useFavorites';

export default function SiteHeader() {
  const { favorites, storageError } = useFavorites();
  return <><header className="site-header"><Link className="brand" to="/" aria-label="IDX Exchange home"><span className="brand-mark" aria-hidden="true">⌂</span>IDX<span>Exchange</span></Link>
    <nav aria-label="Main navigation"><Link to="/">Find a home</Link><Link to="/search/natural">Smart search</Link><Link to="/openhouses">Open houses</Link><Link to="/favorites">Favorites ({favorites.length})</Link></nav>
  </header>{storageError && <p role="alert" className="storage-notice">{storageError}</p>}</>;
}
