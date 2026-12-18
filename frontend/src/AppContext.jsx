import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';
import { SAUCES } from './lib.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

/** Menu (dari API) dan keranjang dipakai bersama oleh beberapa halaman. */
export function AppProvider({ children }) {
  const [menu, setMenu] = useState(null);
  const [menuErr, setMenuErr] = useState('');
  const [cart, setCart] = useState([]);

  const loadMenu = useCallback(async () => {
    setMenuErr('');
    try { setMenu(await api.menu()); } catch (e) { setMenuErr(e.message); }
  }, []);
  useEffect(() => { loadMenu(); }, [loadMenu]);

  const addToCart = (m, sauce) => {
    if (!m.available) return;
    const sa = m.hasSauce ? (sauce || SAUCES[0]) : '';
    setCart((c) => {
      const i = c.findIndex((x) => x.id === m.id && x.sa === sa);
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, q: x.q + 1 } : x));
      return [...c, { id: m.id, name: m.name, price: m.price, sa, q: 1 }];
    });
  };
  const changeQty = (i, d) => setCart((c) => c.flatMap((x, j) => (j !== i ? [x] : x.q + d < 1 ? [] : [{ ...x, q: x.q + d }])));
  const clearCart = () => setCart([]);
  const count = cart.reduce((a, x) => a + x.q, 0);

  return <Ctx.Provider value={{ menu, setMenu, menuErr, loadMenu, cart, addToCart, changeQty, clearCart, count }}>{children}</Ctx.Provider>;
}
