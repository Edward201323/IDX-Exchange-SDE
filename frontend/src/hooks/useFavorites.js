import { createContext, useContext, useEffect, useState } from 'react';

export const FAVORITES_KEY = 'idx-exchange:favorites:v1';
const FavoritesContext = createContext({ favorites: [], isFavorite: () => false, toggleFavorite: () => {}, storageError: '' });

function readFavorites() {
  const data = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
  if (!Array.isArray(data)) return [];
  const seen = new Set();
  return data.filter(property => {
    const id = property?.L_ListingID;
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function FavoritesProvider({ children }) {
  const [initial] = useState(() => {
    try { return { favorites: readFavorites(), error: '' }; }
    catch { return { favorites: [], error: 'Saved homes could not be read. You can still save homes for this visit.' }; }
  });
  const [favorites, setFavorites] = useState(initial.favorites);
  const [storageError, setStorageError] = useState(initial.error);

  useEffect(() => {
    function sync(event) {
      if (event.key !== FAVORITES_KEY && event.key !== null) return;
      try { setFavorites(readFavorites()); setStorageError(''); }
      catch { setStorageError('Saved homes could not be read.'); }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function toggleFavorite(property) {
    const id = property.L_ListingID;
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(id)) return;
    // Store only fields needed by the saved cards, not the full MLS record.
    const snapshot = Object.fromEntries(['L_ListingID', 'L_Address', 'L_City', 'L_State', 'L_Zip', 'L_SystemPrice', 'L_Keyword2', 'LM_Dec_3', 'LM_Int2_3', 'L_Photos', 'L_Type_', 'LO1_OrganizationName'].map(key => [key, property[key]]));
    const next = favorites.some(item => item.L_ListingID === id)
      ? favorites.filter(item => item.L_ListingID !== id) : [...favorites, snapshot];
    setFavorites(next);
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(next)); setStorageError(''); }
    catch { setStorageError('Homes are saved for this visit only because browser storage is unavailable.'); }
  }

  return <FavoritesContext.Provider value={{ favorites, storageError, toggleFavorite, isFavorite: id => favorites.some(property => property.L_ListingID === id) }}>{children}</FavoritesContext.Provider>;
}

export default function useFavorites() { return useContext(FavoritesContext); }
