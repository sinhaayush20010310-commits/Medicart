/**
 * Admin Page — /admin
 * JWT-protected dashboard: manage medicines, view orders, stats
 */

import React, { useState, useEffect, useCallback } from "react";
import { useApp } from "../context/AppContext";
import { medicineAPI, orderAPI } from "../api";
import Spinner from "../components/Spinner";
import toast from "react-hot-toast";

// ─── Admin Login ──────────────────────────────
function AdminLogin() {
  const { adminLogin, adminLoading } = useApp();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handle = async (e) => {
    e.preventDefault();
    await adminLogin(username, password);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🔐</div>
          <h2 className="font-black text-gray-800 text-xl">Admin Login</h2>
          <p className="text-xs text-gray-400 mt-1">Use admin / admin123 (default)</p>
        </div>
        <form onSubmit={handle} className="space-y-3">
          <input type="text" value={username} onChange={e => setUsername(e.target.value)}
            placeholder="Username" required autoFocus
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            placeholder="Password" required
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          <button type="submit" disabled={adminLoading}
            className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-all text-sm disabled:opacity-60 flex items-center justify-center gap-2">
            {adminLoading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Logging in...</> : "Login →"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Medicine Form Modal ──────────────────────
function MedForm({ editing, onClose, onSaved }) {
  const [form, setForm] = useState({
    name:        editing?.name        || "",
    price:       editing?.price       || "",
    description: editing?.description || "",
    category:    editing?.category    || "Pain Relief",
    stock:       editing?.stock       || "",
  });
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);

  const field = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price) return toast.error("Name and price are required");
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append("image", image);

      if (editing) {
        await medicineAPI.update(editing._id, fd);
        toast.success("Medicine updated!");
      } else {
        await medicineAPI.create(fd);
        toast.success("Medicine added!");
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const CATEGORIES = ["Pain Relief","Antibiotics","Allergy","Digestive","Vitamins","Diabetes","Cardiac","Cold & Flu","Other"];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b">
          <h3 className="font-black text-gray-800 text-lg">
            {editing ? "✏️ Edit Medicine" : "➕ Add Medicine"}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[
              { k: "name",  label: "Name *",     type: "text",   ph: "Medicine name",  full: true },
              { k: "price", label: "Price (₹) *", type: "number", ph: "0" },
              { k: "stock", label: "Stock",       type: "number", ph: "0" },
            ].map(({ k, label, type, ph, full }) => (
              <div key={k} className={full ? "col-span-2" : ""}>
                <label className="block text-xs font-bold text-gray-600 mb-1">{label}</label>
                <input type={type} value={form[k]} onChange={e => field(k, e.target.value)}
                  placeholder={ph} min={type === "number" ? 0 : undefined}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              </div>
            ))}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Category</label>
              <select value={form.category} onChange={e => field("category", e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400">
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={e => field("description", e.target.value)}
              placeholder="Short description..."
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none" />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Image (optional)</label>
            <input type="file" accept="image/*" onChange={e => setImage(e.target.files[0])}
              className="w-full text-sm text-gray-600 border border-gray-200 rounded-xl px-4 py-2 file:mr-2 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 file:border-0 file:rounded-lg file:px-2 file:py-1" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-emerald-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</> : editing ? "Update" : "Add Medicine"}
            </button>
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 font-bold py-2.5 rounded-xl text-sm hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Admin Dashboard ─────────────────────
function AdminDashboard() {
  const { adminUser, adminLogout } = useApp();
  const [tab, setTab]               = useState("medicines");
  const [medicines, setMedicines]   = useState([]);
  const [orders, setOrders]         = useState([]);
  const [stats, setStats]           = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await medicineAPI.adminAll();
      setMedicines(data.data || []);
    } catch { toast.error("Failed to load medicines"); }
    finally { setLoading(false); }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [o, s] = await Promise.all([orderAPI.getAll(), orderAPI.getStats()]);
      setOrders(o.data.data || []);
      setStats(s.data.data);
    } catch { toast.error("Failed to load orders"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === "medicines") loadMedicines();
    if (tab === "orders")    loadOrders();
  }, [tab, loadMedicines, loadOrders]);

  // Also load stats for dashboard header
  useEffect(() => {
    orderAPI.getStats().then(r => setStats(r.data.data)).catch(() => {});
    medicineAPI.adminAll().then(r => setMedicines(r.data.data || [])).catch(() => {});
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this medicine?")) return;
    try {
      await medicineAPI.delete(id);
      toast.success("Medicine deleted");
      loadMedicines();
    } catch { toast.error("Delete failed"); }
  };

  const updateOrderStatus = async (id, paymentStatus) => {
    try {
      await orderAPI.updateStatus(id, { paymentStatus });
      toast.success("Status updated");
      loadOrders();
    } catch { toast.error("Update failed"); }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {showForm && (
        <MedForm
          editing={editTarget}
          onClose={() => { setShowForm(false); setEditTarget(null); }}
          onSaved={() => { setShowForm(false); setEditTarget(null); loadMedicines(); }}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Admin Dashboard</h1>
          <p className="text-sm text-gray-500">Welcome, {adminUser?.username} 👋</p>
        </div>
        <button onClick={adminLogout}
          className="text-sm text-red-500 hover:text-red-700 font-semibold border border-red-200 px-4 py-2 rounded-xl transition-colors">
          Logout
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          [medicines.length, "Medicines",    "💊"],
          [stats?.totalOrders  || 0, "Total Orders", "📦"],
          [stats?.codOrders    || 0, "COD Orders",   "💵"],
          [`₹${stats?.totalRevenue || 0}`, "Revenue", "💰"],
        ].map(([v, l, i]) => (
          <div key={l} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-center">
            <div className="text-2xl">{i}</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{v}</div>
            <div className="text-xs text-gray-500 mt-1">{l}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-5">
        {[["medicines", "💊 Medicines"], ["orders", "📦 Orders"]].map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-xl font-bold text-sm transition-all
              ${tab === t ? "bg-emerald-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-emerald-300"}`}>
            {l}
          </button>
        ))}
        {tab === "medicines" && (
          <button onClick={() => { setEditTarget(null); setShowForm(true); }}
            className="ml-auto bg-teal-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-teal-700 transition-all">
            + Add Medicine
          </button>
        )}
      </div>

      {/* Medicines Table */}
      {tab === "medicines" && (
        loading ? <Spinner /> : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-emerald-50 text-emerald-800">
                  <tr>
                    {["", "Name", "Category", "Price", "Stock", "Status", "Actions"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-bold text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {medicines.map(med => (
                    <tr key={med._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-xl">
                        {med.image
                          ? <img src={`${process.env.REACT_APP_API_URL?.replace("/api","")}${med.image}`} alt="" className="w-8 h-8 rounded-lg object-cover"/>
                          : "💊"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-800 max-w-[160px] truncate">{med.name}</td>
                      <td className="px-4 py-3">
                        <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-1 rounded-full">
                          {med.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700">₹{med.price}</td>
                      <td className="px-4 py-3 text-gray-600">{med.stock}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${med.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                          {med.isActive ? "Active" : "Deleted"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => { setEditTarget(med); setShowForm(true); }}
                            className="text-xs bg-blue-50 text-blue-600 font-bold px-3 py-1 rounded-lg hover:bg-blue-100 transition-colors">
                            Edit
                          </button>
                          <button onClick={() => handleDelete(med._id)}
                            className="text-xs bg-red-50 text-red-500 font-bold px-3 py-1 rounded-lg hover:bg-red-100 transition-colors">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Orders Table */}
      {tab === "orders" && (
        loading ? <Spinner /> : orders.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-2">📦</div>
            <p className="font-semibold">No orders yet</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-emerald-50 text-emerald-800">
                  <tr>
                    {["Order ID", "Customer", "Phone", "Items", "Total", "Payment", "Status", "Date", "Action"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-bold text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.map(o => (
                    <tr key={o._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs text-gray-400 font-mono">#{o._id.slice(-6)}</td>
                      <td className="px-4 py-3 font-semibold text-gray-800">{o.customerName}</td>
                      <td className="px-4 py-3 text-gray-600">{o.phone}</td>
                      <td className="px-4 py-3 text-gray-600">{o.items?.length} items</td>
                      <td className="px-4 py-3 font-bold text-emerald-700">₹{o.total}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full
                          ${o.paymentMode === "cod" ? "bg-orange-50 text-orange-600" : "bg-blue-50 text-blue-600"}`}>
                          {o.paymentMode === "cod" ? "COD" : "Online"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full
                          ${o.paymentStatus === "Paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {new Date(o.createdAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        {o.paymentStatus !== "Paid" && (
                          <button onClick={() => updateOrderStatus(o._id, "Paid")}
                            className="text-xs bg-green-50 text-green-600 font-bold px-2 py-1 rounded-lg hover:bg-green-100">
                            Mark Paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
}

// ─── Export: shows Login or Dashboard ─────────
export default function Admin() {
  const { isAdminLoggedIn } = useApp();
  return isAdminLoggedIn ? <AdminDashboard /> : <AdminLogin />;
}
