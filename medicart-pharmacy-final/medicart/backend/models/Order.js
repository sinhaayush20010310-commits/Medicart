/**
 * Order Model
 * Represents a customer order (COD or Online)
 */

const mongoose = require("mongoose");

// Sub-schema for each item in the order
const orderItemSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Medicine",
    required: true,
  },
  name:     { type: String, required: true },   // Snapshot at time of order
  price:    { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  subtotal: { type: Number, required: true },
}, { _id: false });

const orderSchema = new mongoose.Schema(
  {
    // Customer details
    customerName:  { type: String, required: [true, "Customer name is required"], trim: true },
    phone:         { type: String, required: [true, "Phone number is required"], trim: true },
    address:       { type: String, required: [true, "Address is required"], trim: true },
    email:         { type: String, default: "", trim: true },

    // Items
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "Order must have at least one item",
      },
    },

    // Pricing
    subtotal:      { type: Number, required: true },
    deliveryCharge:{ type: Number, default: 0 },
    total:         { type: Number, required: true },

    // Payment
    paymentMode: {
      type: String,
      enum: ["cod", "online"],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },

    // Order lifecycle
    orderStatus: {
      type: String,
      enum: ["Placed", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"],
      default: "Placed",
    },

    // WhatsApp confirmation was sent
    whatsappSent: {
      type: Boolean,
      default: false,
    },

    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// Auto-calculate subtotal before saving
orderSchema.pre("save", function (next) {
  this.subtotal = this.items.reduce((sum, item) => sum + item.subtotal, 0);
  this.deliveryCharge = this.subtotal >= 299 ? 0 : 49;
  this.total = this.subtotal + this.deliveryCharge;
  next();
});

module.exports = mongoose.model("Order", orderSchema);
