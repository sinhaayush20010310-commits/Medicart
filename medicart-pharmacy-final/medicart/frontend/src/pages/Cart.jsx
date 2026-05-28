/**
 * Cart Page — /cart
 */

import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";

export default function Cart() {
  const navigate = useNavigate();
  const { cart, cartSubtotal, cartDelivery, cartTotal, removeFromCart, updateQty } = useApp();

  if (cart.length === 0) return (
    <div className="max-w-4xl mx-auto px-4 py-20 text-center">
      <div className="text-7xl mb-4">🛒</div>
      <h2 className="text-2xl font-black text-gray-700 mb-2">Your cart is empty</h2>
      <p className="text-gray-500 mb-6">Add medicines to get started</p>
      <Link to="/" className="inline-block bg-emerald-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-emerald-700 transition-all">
        Browse Medicines
      </Link>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-black text-gray-800 mb-6">🛒 Your Cart</h1>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Items list */}
        <div className="md:col-span-2 space-y-3">
          {cart.map((item) => (
            <div key={item._id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4">
              <div className="bg-emerald-50 rounded-xl p-3 text-3xl shrink-0">
                {item.image ? (
                  <img
                    src={item.image.startsWith("/uploads")
                      ? `${process.env.REACT_APP_API_URL?.replace("/api", "")}${item.image}`
                      : item.image}
                    alt={item.name}
                    className="w-10 h-10 object-cover rounded-lg"
                  />
                ) : "💊"}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-800 text-sm truncate">{item.name}</h3>
                <p className="text-emerald-700 font-black text-base mt-0.5">₹{item.price}</p>
              </div>

              {/* Qty controls */}
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden shrink-0">
                <button onClick={() => updateQty(item._id, item.qty - 1)}
                  className="px-2 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 text-sm">−</button>
                <span className="px-3 py-1.5 font-bold text-gray-800 text-sm">{item.qty}</span>
                <button onClick={() => updateQty(item._id, item.qty + 1)}
                  className="px-2 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 text-sm">+</button>
              </div>

              <div className="text-right shrink-0">
                <p className="font-black text-gray-900 text-sm">₹{item.price * item.qty}</p>
                <button onClick={() => removeFromCart(item._id)}
                  className="text-red-400 text-xs hover:text-red-600 mt-1 transition-colors">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 h-fit sticky top-20">
          <h3 className="font-black text-gray-800 mb-4 text-lg">Order Summary</h3>

          <div className="space-y-2 mb-4 max-h-40 overflow-y-auto">
            {cart.map((i) => (
              <div key={i._id} className="flex justify-between text-sm text-gray-600">
                <span className="truncate mr-2">{i.name} ×{i.qty}</span>
                <span className="font-semibold shrink-0">₹{i.price * i.qty}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 mb-4 border-t pt-3">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>₹{cartSubtotal}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Delivery</span>
              <span className={cartDelivery === 0 ? "text-emerald-600 font-semibold" : ""}>
                {cartDelivery === 0 ? "FREE" : `₹${cartDelivery}`}
              </span>
            </div>
            {cartSubtotal > 0 && cartSubtotal < 299 && (
              <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                Add ₹{299 - cartSubtotal} more for free delivery!
              </div>
            )}
          </div>

          <div className="border-t pt-3 flex justify-between font-black text-gray-900 text-lg mb-4">
            <span>Total</span>
            <span>₹{cartTotal}</span>
          </div>

          <button onClick={() => navigate("/checkout")}
            className="w-full bg-emerald-600 text-white font-black py-3 rounded-xl hover:bg-emerald-700 transition-all">
            Proceed to Checkout →
          </button>
          <Link to="/" className="block text-center text-sm text-gray-500 hover:text-emerald-600 mt-2">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
