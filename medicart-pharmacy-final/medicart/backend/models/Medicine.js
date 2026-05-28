/**
 * Medicine Model
 * Represents a medicine/product in the pharmacy
 */

const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Medicine name is required"],
      trim: true,
      maxlength: [200, "Name cannot exceed 200 characters"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    description: {
      type: String,
      default: "",
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: ["Pain Relief", "Antibiotics", "Allergy", "Digestive", "Vitamins", "Diabetes", "Cardiac", "Cold & Flu", "Other"],
        message: "{VALUE} is not a valid category",
      },
      default: "Other",
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    image: {
      type: String,       // Stores filename or URL
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,      // Soft delete support
    },
  },
  {
    timestamps: true,     // Adds createdAt and updatedAt
  }
);

// Index for faster search
medicineSchema.index({ name: "text", description: "text" });
medicineSchema.index({ category: 1 });

module.exports = mongoose.model("Medicine", medicineSchema);
