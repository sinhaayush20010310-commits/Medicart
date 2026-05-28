/**
 * Medicine Routes
 * Public: GET all, GET one
 * Protected (admin): POST, PUT, DELETE
 *
 * Base path: /api/medicines
 */

const express = require("express");
const router = express.Router();
const Medicine = require("../models/Medicine");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");
const fs = require("fs");
const path = require("path");

// ─── GET /api/medicines ───────────────────────
// Get all active medicines (with optional search & category filter)
router.get("/", async (req, res) => {
  try {
    const { search, category, page = 1, limit = 50 } = req.query;

    const query = { isActive: true };

    // Category filter
    if (category && category !== "All") {
      query.category = category;
    }

    // Text search (name or description)
    if (search) {
      query.$or = [
        { name:        { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Medicine.countDocuments(query);
    const medicines = await Medicine.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: medicines.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      data: medicines,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/medicines/:id ───────────────────
// Get single medicine by ID
router.get("/:id", async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine || !medicine.isActive) {
      return res.status(404).json({ success: false, message: "Medicine not found" });
    }

    res.json({ success: true, data: medicine });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /api/medicines ──────────────────────
// Add a new medicine (Admin only)
router.post("/", protect, upload.single("image"), async (req, res) => {
  try {
    const { name, price, description, category, stock } = req.body;

    const medicine = new Medicine({
      name,
      price: parseFloat(price),
      description,
      category,
      stock: parseInt(stock) || 0,
      image: req.file ? `/uploads/${req.file.filename}` : "",
    });

    const saved = await medicine.save();
    res.status(201).json({ success: true, message: "Medicine added successfully", data: saved });
  } catch (err) {
    // Cleanup uploaded file if DB save fails
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(400).json({ success: false, message: err.message });
  }
});

// ─── PUT /api/medicines/:id ───────────────────
// Update a medicine (Admin only)
router.put("/:id", protect, upload.single("image"), async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({ success: false, message: "Medicine not found" });
    }

    const { name, price, description, category, stock } = req.body;

    // Update fields
    if (name)        medicine.name        = name;
    if (price)       medicine.price       = parseFloat(price);
    if (description !== undefined) medicine.description = description;
    if (category)    medicine.category    = category;
    if (stock !== undefined) medicine.stock = parseInt(stock);

    // Update image if new one uploaded
    if (req.file) {
      // Delete old image if it exists locally
      if (medicine.image && medicine.image.startsWith("/uploads/")) {
        const oldPath = path.join(__dirname, "..", medicine.image);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      medicine.image = `/uploads/${req.file.filename}`;
    }

    const updated = await medicine.save();
    res.json({ success: true, message: "Medicine updated", data: updated });
  } catch (err) {
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(400).json({ success: false, message: err.message });
  }
});

// ─── DELETE /api/medicines/:id ────────────────
// Soft-delete a medicine (Admin only)
router.delete("/:id", protect, async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({ success: false, message: "Medicine not found" });
    }

    // Soft delete — keep in DB but mark inactive
    medicine.isActive = false;
    await medicine.save();

    res.json({ success: true, message: "Medicine deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/medicines/admin/all ─────────────
// Get ALL medicines including inactive (Admin only)
router.get("/admin/all", protect, async (req, res) => {
  try {
    const medicines = await Medicine.find().sort({ createdAt: -1 });
    res.json({ success: true, count: medicines.length, data: medicines });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
