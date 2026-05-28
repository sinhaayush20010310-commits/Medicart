/**
 * Home Page — /
 * Fetches medicines from real API, with search + category filtering
 */

import React, { useState, useEffect, useCallback } from "react";
import MedicineCard from "../components/MedicineCard";
import Spinner from "../components/Spinner";
import { medicineAPI } from "../api";

const CATEGORIES = [
  "All", "Pain Relief", "Antibiotics", "Allergy",
  "Digestive", "Vitamins", "Diabetes", "Cardiac", "Cold & Flu",
];

export default function Home() {
  const [medicines, setMedicines]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [category, setCategory]     = useState("All");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce search input by 400ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (category !== "All") params.category = category;
      const { data } = await medicineAPI.getAll(params);
      setMedicines(data.data || []);
    } catch (err) {
      console.error("Failed to fetch medicines:", err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category]);

  useEffect(() => { fetchMedicines(); }, [fetchMedicines]);

  return (
    <div>
      {/* ── Hero ── */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white">
        <div className="max-w-7xl mx-auto px-4 py-14 md:py-20">
          <div className="max-w-2xl">
            <div className="inline-block bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full mb-4">
              🚚 FREE delivery on orders above ₹299
            </div>
            <h1 className="text-3xl md:text-5xl font-black leading-tight mb-4">
              Your Trusted<br />
              <span className="text-yellow-300">Online Pharmacy</span>
            </h1>
            <p className="text-emerald-100 text-base md:text-lg mb-6">
              Genuine medicines · Fast delivery · Doctor-approved
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicines, e.g. Paracetamol..."
                className="flex-1 px-4 py-3 rounded-xl text-gray-800 text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-yellow-300"
              />
              <button className="bg-yellow-400 text-gray-900 font-bold px-5 py-3 rounded-xl hover:bg-yellow-300 transition-all text-sm">
                Search
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats Bar ── */}
      <div className="bg-emerald-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3 grid grid-cols-3 gap-2 text-center">
          {[["500+", "Medicines"], ["10K+", "Customers"], ["24/7", "Support"]].map(([num, label]) => (
            <div key={label}>
              <div className="font-black text-lg text-yellow-300">{num}</div>
              <div className="text-xs text-emerald-200">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`shrink-0 text-xs font-bold px-4 py-2 rounded-full border transition-all
                ${category === cat
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Count header */}
        <div className="flex items-center justify-between mt-6 mb-4">
          <h2 className="font-black text-gray-800 text-xl">
            {category === "All" ? "All Medicines" : category}
            {!loading && (
              <span className="ml-2 text-sm font-medium text-gray-400">
                ({medicines.length} items)
              </span>
            )}
          </h2>
        </div>

        {/* Grid */}
        {loading ? (
          <Spinner text="Loading medicines..." />
        ) : medicines.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {medicines.map((med) => (
              <MedicineCard key={med._id} medicine={med} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">🔍</div>
            <p className="font-semibold">No medicines found</p>
            <p className="text-sm mt-1">Try a different search or category</p>
            <button
              onClick={() => { setSearch(""); setCategory("All"); }}
              className="mt-4 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
