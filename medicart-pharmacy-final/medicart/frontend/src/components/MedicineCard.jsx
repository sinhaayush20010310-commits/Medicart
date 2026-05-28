import React from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";

const EMOJI_MAP = {
  "Pain Relief": "💊",
  Antibiotics: "💉",
  Allergy: "🌿",
  Digestive: "🟡",
  Vitamins: "☀️",
  Diabetes: "🔵",
  Cardiac: "❤️",
  "Cold & Flu": "🍯",
  Other: "💊",
};

export default function MedicineCard({ medicine }) {
  const { addToCart } = useApp();
  const emoji = EMOJI_MAP[medicine.category] || "💊";
  const imgSrc = medicine.image
    ? medicine.image.startsWith("/uploads")
      ? `${process.env.REACT_APP_API_URL?.replace("/api", "")}${medicine.image}`
      : medicine.image
    : null;

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all border border-gray-100 overflow-hidden group">
      {/* Image / Emoji */}
      <Link to={`/product/${medicine._id}`}>
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center h-32 text-5xl group-hover:scale-105 transition-transform overflow-hidden">
          {imgSrc ? (
            <img src={imgSrc} alt={medicine.name} className="w-full h-full object-cover" />
          ) : (
            <span>{emoji}</span>
          )}
        </div>
      </Link>

      <div className="p-4">
        <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
          {medicine.category}
        </span>

        <Link to={`/product/${medicine._id}`}>
          <h3 className="font-bold text-gray-800 text-sm leading-tight mt-2 hover:text-emerald-700 transition-colors line-clamp-2">
            {medicine.name}
          </h3>
        </Link>

        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{medicine.description}</p>

        <div className="flex items-center justify-between mt-3">
          <span className="text-lg font-black text-emerald-700">₹{medicine.price}</span>
          {medicine.stock > 0 ? (
            <button
              onClick={() => addToCart(medicine)}
              className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl hover:bg-emerald-700 transition-all active:scale-95"
            >
              + Add
            </button>
          ) : (
            <span className="text-xs font-bold text-red-400 bg-red-50 px-3 py-2 rounded-xl">
              Out of Stock
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
