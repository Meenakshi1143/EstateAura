import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { FavouritesContext } from '../context/FavouritesContext';
import { ToastContext } from '../context/ToastContext';

export function useAuth() {
  return useContext(AuthContext);
}

export function useFavourites() {
  return useContext(FavouritesContext);
}

export function useToast() {
  return useContext(ToastContext);
}
