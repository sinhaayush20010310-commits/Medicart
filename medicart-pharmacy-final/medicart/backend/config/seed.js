/**
 * Seed Script
 * Run: npm run seed
 * Seeds initial medicines and admin account
 */

const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../.env") });

const Medicine = require("../models/Medicine");
const Admin = require("../models/Admin");

const medicines = [
  { name: "Paracetamol 500mg",    price: 25,  description: "Fever & pain relief tablet. Pack of 10 strips.", category: "Pain Relief", stock: 100 },
  { name: "Azithromycin 250mg",   price: 85,  description: "Antibiotic for bacterial infections. 6 tablets.", category: "Antibiotics", stock: 50 },
  { name: "Cetirizine 10mg",      price: 32,  description: "Antihistamine for allergy relief. 10 tablets.", category: "Allergy", stock: 75 },
  { name: "Omeprazole 20mg",      price: 58,  description: "Acidity & GERD treatment. 10 capsules.", category: "Digestive", stock: 60 },
  { name: "Vitamin D3 60K",       price: 120, description: "Weekly vitamin D supplement sachet.", category: "Vitamins", stock: 40 },
  { name: "Metformin 500mg",      price: 45,  description: "Diabetes management tablet. 20 tablets.", category: "Diabetes", stock: 80 },
  { name: "Amlodipine 5mg",       price: 38,  description: "Blood pressure control tablet. 10 tablets.", category: "Cardiac", stock: 55 },
  { name: "Ibuprofen 400mg",      price: 28,  description: "Anti-inflammatory & pain relief. 10 tablets.", category: "Pain Relief", stock: 90 },
  { name: "Pantoprazole 40mg",    price: 72,  description: "Proton pump inhibitor for acidity. 10 tablets.", category: "Digestive", stock: 45 },
  { name: "Dolo 650mg",           price: 35,  description: "Popular fever & pain relief for flu season.", category: "Pain Relief", stock: 120 },
  { name: "Multivitamin Complex", price: 180, description: "Complete daily nutrition. 30 tablets.", category: "Vitamins", stock: 35 },
  { name: "Cough Syrup 100ml",    price: 65,  description: "Dry & wet cough relief. Honey-lemon flavour.", category: "Cold & Flu", stock: 70 },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // Clear existing data
    await Medicine.deleteMany({});
    await Admin.deleteMany({});
    console.log("🗑️  Cleared existing data");

    // Seed medicines
    await Medicine.insertMany(medicines);
    console.log(`💊 Seeded ${medicines.length} medicines`);

    // Seed admin
    const admin = new Admin({
      username: process.env.ADMIN_USERNAME || "admin",
      password: process.env.ADMIN_PASSWORD || "admin123",
    });
    await admin.save();
    console.log(`🔐 Admin created: ${admin.username} / ${process.env.ADMIN_PASSWORD || "admin123"}`);

    console.log("\n✅ Seeding complete!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
  }
}

seed();
