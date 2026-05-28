/**
 * Order Routes
 * Public: POST (place order)
 * Protected (admin): GET all, GET one, PATCH status
 *
 * Base path: /api/orders
 */

const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Medicine = require("../models/Medicine");
const { protect } = require("../middleware/auth");

// ─── POST /api/orders ─────────────────────────
// Place a new order (public)
router.post("/", async (req, res) => {
  try {
    const {
      customerName, phone, address, email,
      items,          // Array of { medicineId, name, price, quantity }
      paymentMode,    // "cod" | "online"
      whatsappSent,
    } = req.body;

    // Basic validation
    if (!customerName || !phone || !address) {
      return res.status(400).json({ success: false, message: "Name, phone, and address are required" });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Order must have at least one item" });
    }
    if (!["cod", "online"].includes(paymentMode)) {
      return res.status(400).json({ success: false, message: "Invalid payment mode" });
    }

    // Build order items and verify medicines exist
    const orderItems = [];
    for (const item of items) {
      const med = await Medicine.findById(item.medicineId);
      if (!med) {
        return res.status(400).json({ success: false, message: `Medicine ${item.medicineId} not found` });
      }
      orderItems.push({
        medicine: med._id,
        name:     med.name,
        price:    med.price,
        quantity: parseInt(item.quantity),
        subtotal: med.price * parseInt(item.quantity),
      });
    }

    // Calculate totals
    const subtotal = orderItems.reduce((sum, i) => sum + i.subtotal, 0);
    const deliveryCharge = subtotal >= 299 ? 0 : 49;
    const total = subtotal + deliveryCharge;

    // Create order
    const order = await Order.create({
      customerName,
      phone,
      address,
      email: email || "",
      items: orderItems,
      subtotal,
      deliveryCharge,
      total,
      paymentMode,
      paymentStatus: paymentMode === "cod" ? "Pending" : "Pending",
      whatsappSent: whatsappSent || false,
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully! 🎉",
      data: order,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/orders ──────────────────────────
// Get all orders (Admin only)
router.get("/", protect, async (req, res) => {
  try {
    const { page = 1, limit = 20, paymentMode, paymentStatus, orderStatus } = req.query;

    const query = {};
    if (paymentMode)   query.paymentMode   = paymentMode;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (orderStatus)   query.orderStatus   = orderStatus;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("items.medicine", "name image category");

    res.json({
      success: true,
      count: orders.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      data: orders,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/orders/:id ──────────────────────
// Get single order (Admin only)
router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("items.medicine", "name image category description");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PATCH /api/orders/:id/status ─────────────
// Update order status (Admin only)
router.patch("/:id/status", protect, async (req, res) => {
  try {
    const { orderStatus, paymentStatus } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (orderStatus)   order.orderStatus   = orderStatus;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    await order.save();
    res.json({ success: true, message: "Order status updated", data: order });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ─── GET /api/orders/stats/summary ────────────
// Order statistics (Admin only)
router.get("/stats/summary", protect, async (req, res) => {
  try {
    const totalOrders  = await Order.countDocuments();
    const codOrders    = await Order.countDocuments({ paymentMode: "cod" });
    const onlineOrders = await Order.countDocuments({ paymentMode: "online" });
    const paidOrders   = await Order.countDocuments({ paymentStatus: "Paid" });

    const revenueResult = await Order.aggregate([
      { $match: { paymentStatus: "Paid" } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);
    const totalRevenue = revenueResult[0]?.total || 0;

    res.json({
      success: true,
      data: { totalOrders, codOrders, onlineOrders, paidOrders, totalRevenue },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
