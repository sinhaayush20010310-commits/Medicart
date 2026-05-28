/**
 * Product Page — /product/:id
 * Fetches single medicine from API
 */

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { medicineAPI } from "../api";
import Spinner from "../components/Spinner";

const EMOJI_MAP = {
  "Pain Relief": "💊", Antibiotics: "💉", Allergy: "🌿",
  Digestive: "🟡", Vitamins: "☀️", Diabetes: "🔵",
  Cardiac: "❤️", "Cold & Flu": "🍯", Other: "💊",
};

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useApp();
  const [medicine, setMedicine] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [qty, setQty]           = useState(1);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await medicineAPI.getOne(id);
        setMedicine(data.data);
      } catch {
        setMedicine(null);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  if (loading) return <Spinner text="Loading product..." />;

  if (!medicine) return (
    <div className="text-center py-32 text-gray-400">
      <div className="text-5xl mb-3">😕</div>
      <p className="font-semibold text-lg">Medicine not found</p>
      <button onClick={() => navigate("/")}
        className="mt-4 bg-emerald-600 text-white px-6 py-2 rounded-xl text-sm font-bold">
        Back to Home
      </button>
    </div>
  );

  const emoji  = EMOJI_MAP[medicine.category] || "💊";
  const apiBase = process.env.REACT_APP_API_URL?.replace("/api", "");
  const imgSrc = medicine.image
    ? (medicine.image.startsWith("/uploads") ? `${apiBase}${medicine.image}` : medicine.image)
    : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-emerald-600 mb-6 font-medium transition-colors">
        ← Back
      </button>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="grid md:grid-cols-2">
          {/* Image */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center min-h-52 overflow-hidden">
            {imgSrc ? (
              <img src={imgSrc} alt={medicine.name} className="w-full h-64 object-cover" />
            ) : (
              <span className="text-8xl">{emoji}</span>
            )}
          </div>

          {/* Details */}
          <div className="p-8">
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
              {medicine.category}
            </span>
            <h1 className="text-2xl font-black text-gray-900 mt-3 mb-2">{medicine.name}</h1>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">{medicine.description}</p>

            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl font-black text-emerald-700">₹{medicine.price}</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${medicine.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                {medicine.stock > 0 ? `✓ In Stock (${medicine.stock})` : "Out of Stock"}
              </span>
            </div>

            {/* Qty */}
            <div className="flex items-center gap-3 mb-6">
              <span className="text-sm font-semibold text-gray-600">Quantity:</span>
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                <button onClick={() => setQty(q => Math.max(1, q - 1))}
                  className="px-3 py-2 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 transition-colors">−</button>
                <span className="px-4 py-2 font-bold text-gray-800 min-w-[3rem] text-center">{qty}</span>
                <button onClick={() => setQty(q => Math.min(medicine.stock, q + 1))}
                  className="px-3 py-2 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 transition-colors">+</button>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                disabled={medicine.stock === 0}
                onClick={() => { addToCart(medicine, qty); navigate("/cart"); }}
                className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                🛒 Add to Cart
              </button>
              <button onClick={() => navigate("/cart")}
                className="flex-1 border-2 border-emerald-600 text-emerald-700 font-bold py-3 rounded-xl hover:bg-emerald-50 transition-all text-sm">
                View Cart
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Badges */}
      <div className="grid grid-cols-3 gap-4 mt-6">
        {[["🚚", "Free Delivery", "On orders ₹299+"], ["💊", "Genuine Medicines", "100% authentic"], ["🔒", "Secure Checkout", "Safe payments"]].map(([icon, title, sub]) => (
          <div key={title} className="bg-white rounded-xl p-4 text-center border border-gray-100 shadow-sm">
            <div className="text-2xl mb-1">{icon}</div>
            <div className="font-bold text-xs text-gray-800">{title}</div>
            <div className="text-xs text-gray-500 mt-1">{sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
