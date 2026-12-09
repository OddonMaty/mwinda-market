'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, useAuth } from './AuthProvider';

interface Ctx { ids: number[]; has: (id: number) => boolean; toggle: (id: number) => void }
const WishlistContext = createContext<Ctx>({ ids: [], has: () => false, toggle: () => undefined });
export const useWishlist = (): Ctx => useContext(WishlistContext);

const KEY = 'wishlist';
const readLocal = (): number[] => {
  try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as unknown[]).filter((n): n is number => typeof n === 'number') : []; } catch { return []; }
};

/**
 * Favoris : gardés sur l'appareil, et synchronisés avec le compte dès qu'on est connecté
 * (les favoris faits avant la connexion sont ajoutés à ceux du compte ; à la déconnexion la liste de l'appareil est vidée).
 */
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const [ids, setIds] = useState<number[]>([]);
  const [loaded, setLoaded] = useState(false);
  const lastUser = useRef<string | null>(null);

  useEffect(() => { setIds(readLocal()); setLoaded(true); }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* stockage indisponible */ }
  }, [ids, loaded]);

  useEffect(() => {
    if (!loaded || !ready) return;
    const uid = user?.id ?? null;
    if (uid === lastUser.current) return;
    const previous = lastUser.current;
    lastUser.current = uid;
    if (uid) {
      void api<{ ids: number[] }>('/me/favorites', { method: 'POST', body: { ids: readLocal() } }).then((r) => { if (r.ok) setIds(r.data.ids); });
    } else if (previous) {
      setIds([]); // déconnexion : on ne laisse pas les favoris du compte sur l'appareil
    }
  }, [user, ready, loaded]);

  const toggle = useCallback((id: number) => {
    setIds((cur) => {
      const adding = !cur.includes(id);
      if (user) void (adding ? api('/me/favorites', { method: 'POST', body: { ids: [id] } }) : api(`/me/favorites/${id}`, { method: 'DELETE' }));
      return adding ? [...cur, id] : cur.filter((i) => i !== id);
    });
  }, [user]);
  const has = useCallback((id: number) => ids.includes(id), [ids]);
  return <WishlistContext.Provider value={{ ids, has, toggle }}>{children}</WishlistContext.Provider>;
}
