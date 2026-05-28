/**
 * App.jsx — Root component
 * Sets up React Router, Toaster, and global providers
 */

import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AppProvider } from "./context/AppContext";
import Navbar  from "./components/Navbar";
import Footer  from "./components/Footer";
import Home    from "./pages/Home";
import Product from "./pages/Product";
import Cart    from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Admin   from "./pages/Admin";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 600, fontSize: 13 },
          }}
        />
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/"           element={<Home />} />
              <Route path="/product/:id" element={<Product />} />
              <Route path="/cart"        element={<Cart />} />
              <Route path="/checkout"    element={<Checkout />} />
              <Route path="/admin"       element={<Admin />} />
              <Route path="*"            element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
