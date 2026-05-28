import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";

export default function Navbar() {
  const { cartCount } = useApp();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const links = [
    { to: "/",       label: "Home" },
    { to: "/admin",  label: "Admin" },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-white shadow-md border-b border-emerald-100">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">⚕️</span>
          <span className="font-black text-xl tracking-tight text-emerald-700">
            Medi<span className="text-teal-500">Cart</span>
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-6">
          {links.map(l => (
            <Link key={l.to} to={l.to}
              className={`text-sm font-semibold transition-colors ${pathname === l.to ? "text-emerald-600" : "text-gray-600 hover:text-emerald-600"}`}>
              {l.label}
            </Link>
          ))}
          <Link to="/cart" className="relative bg-emerald-600 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-emerald-700 transition-all">
            🛒 Cart
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                {cartCount}
              </span>
            )}
          </Link>
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-3 md:hidden">
          <Link to="/cart" className="relative text-emerald-600 text-xl font-bold">
            🛒
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {cartCount}
              </span>
            )}
          </Link>
          <button onClick={() => setOpen(!open)} className="text-gray-600 text-xl">
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-2 flex flex-col gap-1">
          {links.map(l => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)}
              className="py-2 px-2 text-sm font-medium text-gray-700 hover:text-emerald-600 rounded">
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
