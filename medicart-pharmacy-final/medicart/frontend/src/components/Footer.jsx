import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">⚕️</span>
            <span className="font-black text-xl text-white">
              Medi<span className="text-teal-400">Cart</span>
            </span>
          </div>
          <p className="text-sm text-gray-400">
            Your trusted online pharmacy. Genuine medicines delivered to your door.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3">Quick Links</h4>
          <div className="flex flex-col gap-2 text-sm">
            {[
              { to: "/",        label: "Home" },
              { to: "/cart",    label: "Cart" },
              { to: "/admin",   label: "Admin Panel" },
            ].map(l => (
              <Link key={l.to} to={l.to}
                className="text-gray-400 hover:text-teal-400 transition-colors w-fit">
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3">Contact</h4>
          <p className="text-sm text-gray-400">📍 Patna, Bihar, India</p>
          <p className="text-sm text-gray-400 mt-1">📞 +91 98765 43210</p>
          <p className="text-sm text-gray-400 mt-1">✉️ support@medicart.in</p>
        </div>
      </div>
      <div className="border-t border-gray-800 text-center py-4 text-xs text-gray-500">
        © 2026 MediCart Pharmacy. All rights reserved.
      </div>
    </footer>
  );
}
