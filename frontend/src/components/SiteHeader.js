import { Link, NavLink } from 'react-router-dom';
import useFavorites from '../hooks/useFavorites';

export default function SiteHeader() {
  const { favorites, storageError } = useFavorites();
  return <><header className="site-header"><Link className="brand" to="/" aria-label="IDX Exchange home"><img className="brand-mark" src={`${process.env.PUBLIC_URL || ''}/idx-logo-mark.png`} alt="" width="318" height="232" />IDX Exchange</Link>
    <nav aria-label="Main navigation"><NavLink to="/" end>Search</NavLink><NavLink to="/openhouses">Open houses</NavLink><NavLink className="nav-favorites" to="/favorites">Saved ({favorites.length})</NavLink></nav>
  </header>{storageError && <p role="alert" className="storage-notice">{storageError}</p>}</>;
}
