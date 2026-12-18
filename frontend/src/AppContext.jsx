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

  const addToCart = useCallback((m, sauce, qty = 1) => {
    if (!m?.available) return;
    const addQty = Math.max(1, Math.min(20, Number(qty) || 1));
    const sa = m.hasSauce ? (sauce || SAUCES[0]) : '';
    setCart((c) => {
      const i = c.findIndex((x) => x.id === m.id && x.sa === sa);
      if (i >= 0) {
        return c.map((x, j) => (j === i ? { ...x, q: Math.min(20, x.q + addQty) } : x));
      }
      return [...c, { id: m.id, name: m.name, price: m.price, sa, q: addQty }];
    });
  }, []);

  const changeQty = useCallback((i, d) => {
    setCart((c) => c.flatMap((x, j) => {
      if (j !== i) return [x];
      const next = x.q + d;
      return next < 1 ? [] : [{ ...x, q: Math.min(20, next) }];
    }));
  }, []);

  const removeFromCart = useCallback((i) => {
    setCart((c) => c.filter((_, j) => j !== i));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);
  const count = cart.reduce((a, x) => a + x.q, 0);
  const total = cart.reduce((a, x) => a + x.price * x.q, 0);

  return (
    <Ctx.Provider
      value={{
        menu,
        setMenu,
        menuErr,
        loadMenu,
        cart,
        addToCart,
        changeQty,
        removeFromCart,
        clearCart,
        count,
        total,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
