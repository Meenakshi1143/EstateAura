import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { favouriteService } from '../services/marketplaceService';

export const FavouritesContext = createContext(null);

export function FavouritesProvider({ children }) {
  const { isAuthenticated } = useContext(AuthContext);
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadFavourites = useCallback(async () => {
    if (!isAuthenticated) {
      setFavouriteIds([]);
      setFavourites([]);
      return;
    }
    setLoading(true);
    try {
      const data = await favouriteService.list();
      const items = data.favourites || [];
      setFavourites(items);
      setFavouriteIds(items.map((item) => item.id));
    } catch {
      // Keep current state on transient failure
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadFavourites();
  }, [loadFavourites]);

  const isFavourite = (propertyId) => favouriteIds.includes(Number(propertyId));

  const toggleFavourite = async (propertyId) => {
    const id = Number(propertyId);
    if (!isAuthenticated) {
      throw new Error('AUTH_REQUIRED');
    }
    if (isFavourite(id)) {
      await favouriteService.remove(id);
      setFavouriteIds((prev) => prev.filter((fid) => fid !== id));
      setFavourites((prev) => prev.filter((item) => item.id !== id));
      return false;
    } else {
      await favouriteService.add(id);
      await loadFavourites();
      return true;
    }
  };

  return (
    <FavouritesContext.Provider
      value={{
        favouriteIds,
        favourites,
        loading,
        isFavourite,
        toggleFavourite,
        loadFavourites,
      }}
    >
      {children}
    </FavouritesContext.Provider>
  );
}
