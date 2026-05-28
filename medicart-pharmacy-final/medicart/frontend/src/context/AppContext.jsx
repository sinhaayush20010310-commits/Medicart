/**
 * AppContext
 * Global state: cart, auth, medicines cache
 * All data fetching goes through the real API.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import { medicineAPI, adminAPI } from "../api";

const AppContext = createContext();
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  // ── Cart (persisted in localStorage) ─────────
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mc_cart") || "[]"); }
    catch { return []; }
  });

  // ── Admin auth ────────────────────────────────
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem("adminToken") || "");
  const [adminUser,  setAdminUser]  = useState(null);
  const [adminLoading, setAdminLoading] = useState(false);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("mc_cart", JSON.stringify(cart));
  }, [cart]);

  // ── Cart helpers ──────────────────────────────
  const addToCart = useCallback((medicine, qty = 1) => {
    setCart((prev) => {
      const exists = prev.find((i) => i._id === medicine._id);
      if (exists) return prev.map((i) => i._id === medicine._id ? { ...i, qty: i.qty + qty } : i);
      return [...prev, { ...medicine, qty }];
    });
    toast.success(`${medicine.name} added to cart!`, { icon: "🛒" });
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart((prev) => prev.filter((i) => i._id !== id));
    toast.error("Item removed from cart");
  }, []);

  const updateQty = useCallback((id, qty) => {
    if (qty < 1) return;
    setCart((prev) => prev.map((i) => i._id === id ? { ...i, qty } : i));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartDelivery = cartSubtotal >= 299 ? 0 : cartSubtotal > 0 ? 49 : 0;
  const cartTotal    = cartSubtotal + cartDelivery;
  const cartCount    = cart.reduce((s, i) => s + i.qty, 0);

  // ── Admin auth helpers ────────────────────────
  const adminLogin = useCallback(async (username, password) => {
    setAdminLoading(true);
    try {
      const { data } = await adminAPI.login({ username, password });
      localStorage.setItem("adminToken", data.token);
      setAdminToken(data.token);
      setAdminUser(data.admin);
      toast.success("Welcome back, Admin! 👋");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
      return false;
    } finally {
      setAdminLoading(false);
    }
  }, []);

  const adminLogout = useCallback(() => {
    localStorage.removeItem("adminToken");
    setAdminToken("");
    setAdminUser(null);
    toast("Logged out", { icon: "👋" });
  }, []);

  // Validate token on mount
  useEffect(() => {
    if (!adminToken) return;
    adminAPI.profile()
      .then(({ data }) => setAdminUser(data.data))
      .catch(() => { localStorage.removeItem("adminToken"); setAdminToken(""); });
  }, [adminToken]);

  return (
    <AppContext.Provider value={{
      // Cart
      cart, cartSubtotal, cartDelivery, cartTotal, cartCount,
      addToCart, removeFromCart, updateQty, clearCart,
      // Admin
      adminToken, adminUser, adminLoading, adminLogin, adminLogout,
      isAdminLoggedIn: !!adminToken && !!adminUser,
    }}>
      {children}
    </AppContext.Provider>
  );
}
