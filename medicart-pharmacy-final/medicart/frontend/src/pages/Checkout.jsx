/**
 * Checkout Page — /checkout
 * Form → WhatsApp → API save → QR (if online payment)
 */

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { orderAPI } from "../api";
import toast from "react-hot-toast";

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, cartSubtotal, cartDelivery, cartTotal, clearCart } = useApp();

  const [form, setForm]         = useState({ name: "", phone: "", address: "", email: "" });
  const [errors, setErrors]     = useState({});
  const [payMode, setPayMode]   = useState("cod");
  const [placing, setPlacing]   = useState(false);
  const [placedOrder, setPlaced] = useState(null); // triggers QR screen

  const field = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const validate = () => {
    const e = {};
    if (!form.name.trim())              e.name    = "Name is required";
    if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = "Enter a valid 10-digit mobile number";
    if (!form.address.trim())           e.address = "Address is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Build WhatsApp click-to-chat URL
  const buildWhatsApp = (order) => {
    const lines = order.items.map(i => `• ${i.name} x${i.quantity} = ₹${i.subtotal}`).join("%0A");
    const msg =
      `🏥 *New Order - MediCart Pharmacy*%0A%0A` +
      `👤 *Customer Details:*%0A` +
      `Name: ${encodeURIComponent(order.customerName)}%0A` +
      `Phone: ${order.phone}%0A` +
      `Address: ${encodeURIComponent(order.address)}%0A` +
      (order.email ? `Email: ${order.email}%0A` : ``) +
      `%0A💊 *Ordered Items:*%0A${lines}%0A%0A` +
      `📦 Delivery: ₹${order.deliveryCharge}%0A` +
      `💰 *Total: ₹${order.total}*%0A` +
      `🏷 Payment: ${order.paymentMode === "cod" ? "Cash on Delivery" : "Online UPI"}%0A%0A` +
      `Please confirm this order. Thank you! 🙏`;
    const waNum = process.env.REACT_APP_WHATSAPP_NUMBER || "919876543210";
    return `https://wa.me/${waNum}?text=${msg}`;
  };

  const handlePlace = async () => {
    if (!validate()) return;
    if (cart.length === 0) { toast.error("Your cart is empty!"); return; }

    setPlacing(true);
    try {
      // Build payload for API
      const payload = {
        customerName: form.name,
        phone:        form.phone,
        address:      form.address,
        email:        form.email,
        paymentMode:  payMode,
        whatsappSent: true,
        items: cart.map(i => ({
          medicineId: i._id,
          name:       i.name,
          price:      i.price,
          quantity:   i.qty,
        })),
      };

      const { data } = await orderAPI.place(payload);
      const order = data.data;

      // Open WhatsApp
      window.open(buildWhatsApp({
        ...order,
        customerName: form.name,
        phone: form.phone,
        address: form.address,
        email: form.email,
      }), "_blank");

      clearCart();
      setPlaced(order);

      if (payMode === "online") {
        // Show QR screen (handled below)
      } else {
        toast.success("Order placed! Check WhatsApp 🎉");
        setTimeout(() => navigate("/"), 1500);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to place order. Try again.");
    } finally {
      setPlacing(false);
    }
  };

  // ── QR Screen ──────────────────────────────────
  if (placedOrder && payMode === "online") {
    return (
      <div className="max-w-md mx-auto px-4 py-10 text-center">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="text-5xl mb-3">✅</div>
          <h2 className="font-black text-xl text-gray-800 mb-1">Order Confirmed!</h2>
          <p className="text-gray-500 text-sm mb-6">
            WhatsApp message sent! Complete payment via UPI:
          </p>

          {/* UPI QR (static sample — replace src with real QR image) */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-6 mb-4 mx-auto w-52">
            <div className="text-xs font-bold text-emerald-700 mb-3">UPI QR Code</div>
            <svg viewBox="0 0 120 120" className="w-full" xmlns="http://www.w3.org/2000/svg">
              <rect width="120" height="120" fill="white" rx="4"/>
              <rect x="8"  y="8"  width="34" height="34" fill="none" stroke="#059669" strokeWidth="2.5" rx="3"/>
              <rect x="14" y="14" width="22" height="22" fill="#059669" rx="2"/>
              <rect x="78" y="8"  width="34" height="34" fill="none" stroke="#059669" strokeWidth="2.5" rx="3"/>
              <rect x="84" y="14" width="22" height="22" fill="#059669" rx="2"/>
              <rect x="8"  y="78" width="34" height="34" fill="none" stroke="#059669" strokeWidth="2.5" rx="3"/>
              <rect x="14" y="84" width="22" height="22" fill="#059669" rx="2"/>
              {/* Data dots */}
              {[
                [54,8],[62,8],[70,8],[54,16],[70,16],[54,24],[62,24],[70,24],
                [8,54],[16,54],[24,54],[8,62],[24,62],[8,70],[16,70],[24,70],
                [54,54],[70,54],[86,54],[102,54],[54,62],[86,62],[54,70],[70,70],
                [86,78],[102,78],[54,86],[70,86],[86,94],[102,86],
              ].map(([x, y], i) => (
                <rect key={i} x={x} y={y} width="6" height="6" fill="#059669" rx="1"/>
              ))}
            </svg>
            <div className="text-xs text-emerald-800 font-bold mt-2">
              {process.env.REACT_APP_UPI_ID || "medicart@upi"}
            </div>
          </div>

          <div className="text-2xl font-black text-emerald-700 mb-2">₹{placedOrder.total}</div>
          <div className="text-xs text-gray-500 mb-6">Scan with GPay, PhonePe, Paytm</div>

          <button
            onClick={() => { toast.success("Payment recorded! Thank you 🎉"); navigate("/"); }}
            className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-all text-sm">
            ✅ Payment Done — Go to Home
          </button>
        </div>
      </div>
    );
  }

  // ── Empty cart guard ─────────────────────────
  if (cart.length === 0 && !placedOrder) return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="text-5xl mb-3">🛒</div>
      <h2 className="font-black text-gray-700 text-xl">No items to checkout</h2>
      <button onClick={() => navigate("/")}
        className="mt-4 bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold text-sm">
        Browse Medicines
      </button>
    </div>
  );

  // ── Main Checkout Form ───────────────────────
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-black text-gray-800 mb-6">Checkout</h1>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Left: Form + Payment */}
        <div className="md:col-span-2 space-y-5">

          {/* Delivery Form */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-black text-gray-800 mb-4">📋 Delivery Details</h2>
            <div className="space-y-4">
              {[
                { key: "name",    label: "Full Name *",        type: "text",     placeholder: "e.g. Rahul Kumar" },
                { key: "phone",   label: "Phone Number *",     type: "tel",      placeholder: "10-digit mobile number" },
                { key: "address", label: "Delivery Address *", type: "textarea", placeholder: "House no., Street, City, State, PIN" },
                { key: "email",   label: "Email (optional)",   type: "email",    placeholder: "you@email.com" },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-600 mb-1">{label}</label>
                  {type === "textarea" ? (
                    <textarea rows={3} value={form[key]}
                      onChange={e => field(key, e.target.value)}
                      placeholder={placeholder}
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none transition-colors
                        ${errors[key] ? "border-red-400 bg-red-50" : "border-gray-200"}`}
                    />
                  ) : (
                    <input type={type} value={form[key]}
                      onChange={e => field(key, e.target.value)}
                      placeholder={placeholder}
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition-colors
                        ${errors[key] ? "border-red-400 bg-red-50" : "border-gray-200"}`}
                    />
                  )}
                  {errors[key] && <p className="text-red-500 text-xs mt-1">⚠️ {errors[key]}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Payment Mode */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-black text-gray-800 mb-4">💳 Payment Method</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { mode: "cod",    icon: "💵", title: "Cash on Delivery", sub: "Pay when delivered" },
                { mode: "online", icon: "📱", title: "Online Payment",   sub: "UPI / QR Code" },
              ].map(({ mode, icon, title, sub }) => (
                <button key={mode} onClick={() => setPayMode(mode)}
                  className={`p-4 rounded-xl border-2 text-left transition-all
                    ${payMode === mode ? "border-emerald-500 bg-emerald-50" : "border-gray-200 hover:border-emerald-200"}`}>
                  <div className="text-2xl mb-1">{icon}</div>
                  <div className="font-bold text-sm text-gray-800">{title}</div>
                  <div className="text-xs text-gray-500">{sub}</div>
                  {payMode === mode && <div className="mt-2 text-xs text-emerald-600 font-bold">✓ Selected</div>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Summary + Place Order */}
        <div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sticky top-20">
            <h3 className="font-black text-gray-800 mb-4">Order Summary</h3>

            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto">
              {cart.map(i => (
                <div key={i._id} className="flex justify-between text-xs text-gray-600">
                  <span className="truncate mr-2">{i.name} ×{i.qty}</span>
                  <span className="font-semibold shrink-0">₹{i.price * i.qty}</span>
                </div>
              ))}
            </div>

            <div className="border-t pt-3 space-y-1">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span><span>₹{cartSubtotal}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Delivery</span>
                <span className={cartDelivery === 0 ? "text-emerald-600" : ""}>
                  {cartDelivery === 0 ? "FREE" : `₹${cartDelivery}`}
                </span>
              </div>
              <div className="flex justify-between font-black text-gray-900 text-base pt-1 border-t">
                <span>Grand Total</span><span>₹{cartTotal}</span>
              </div>
            </div>

            <button
              onClick={handlePlace}
              disabled={placing}
              className="w-full mt-4 bg-emerald-600 text-white font-black py-3 rounded-xl hover:bg-emerald-700 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {placing ? (
                <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Placing...</>
              ) : payMode === "cod" ? "📦 Place Order (COD)" : "💳 Pay & Place Order"}
            </button>
            <p className="text-xs text-center text-gray-400 mt-2">
              {payMode === "cod" ? "WhatsApp message will open" : "WhatsApp + UPI QR will open"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
