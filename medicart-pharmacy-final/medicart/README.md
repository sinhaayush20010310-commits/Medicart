# 🏥 MediCart Pharmacy — Full Stack App

Apollo-Pharmacy-style online pharmacy built with **React + Node.js + Express + MongoDB**.

---

## 📁 Project Structure

```
medicart/
├── backend/                   # Node.js + Express API
│   ├── models/
│   │   ├── Medicine.js        # Medicine schema
│   │   ├── Order.js           # Order schema
│   │   └── Admin.js           # Admin schema (bcrypt password)
│   ├── routes/
│   │   ├── medicines.js       # CRUD for medicines
│   │   ├── orders.js          # Place & manage orders
│   │   └── admin.js           # Auth (login, profile)
│   ├── middleware/
│   │   ├── auth.js            # JWT protect middleware
│   │   └── upload.js          # Multer image upload
│   ├── config/
│   │   └── seed.js            # Seed DB with sample data
│   ├── uploads/               # Uploaded medicine images
│   ├── server.js              # Entry point
│   ├── .env                   # Environment variables
│   └── package.json
│
└── frontend/                  # React app
    ├── src/
    │   ├── api/index.js       # Axios instance + API methods
    │   ├── context/
    │   │   └── AppContext.jsx # Cart state + admin auth
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── Footer.jsx
    │   │   ├── MedicineCard.jsx
    │   │   └── Spinner.jsx
    │   ├── pages/
    │   │   ├── Home.jsx       # / — medicine listing
    │   │   ├── Product.jsx    # /product/:id
    │   │   ├── Cart.jsx       # /cart
    │   │   ├── Checkout.jsx   # /checkout — WhatsApp + QR
    │   │   ├── Admin.jsx      # /admin — dashboard
    │   │   └── NotFound.jsx   # 404
    │   ├── App.jsx            # Routes setup
    │   └── index.css          # Tailwind + global styles
    ├── .env
    ├── tailwind.config.js
    └── package.json
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

---

### 1. Backend Setup

```bash
cd backend
npm install

# Edit .env with your MongoDB URI and settings
cp .env .env.local

# Seed the database with sample medicines + admin account
npm run seed

# Start the server
npm run dev      # development (nodemon)
npm start        # production
```

Backend runs on: `http://localhost:5000`

---

### 2. Frontend Setup

```bash
cd frontend
npm install

# Edit .env if needed (API URL, WhatsApp number, UPI ID)

npm start        # development
npm run build    # production build
```

Frontend runs on: `http://localhost:3000`

---

## 🌐 Routes

| URL | Page |
|-----|------|
| `/` | Homepage — browse medicines |
| `/product/:id` | Product detail page |
| `/cart` | Shopping cart |
| `/checkout` | Checkout + payment |
| `/admin` | Admin dashboard |

---

## 🔌 API Endpoints

### Medicines (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/medicines` | List all (search, category, pagination) |
| GET | `/api/medicines/:id` | Get single medicine |

### Medicines (Admin — JWT required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/medicines` | Add medicine (multipart/form-data) |
| PUT | `/api/medicines/:id` | Update medicine |
| DELETE | `/api/medicines/:id` | Soft-delete medicine |
| GET | `/api/medicines/admin/all` | All medicines incl. deleted |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Place order (public) |
| GET | `/api/orders` | List all orders (admin) |
| GET | `/api/orders/:id` | Single order (admin) |
| PATCH | `/api/orders/:id/status` | Update status (admin) |
| GET | `/api/orders/stats/summary` | Revenue & stats (admin) |

### Admin Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/login` | Login → returns JWT |
| GET | `/api/admin/profile` | Get profile (JWT) |
| PUT | `/api/admin/change-password` | Change password (JWT) |

---

## 📲 Order Flow

**Cash on Delivery (COD):**
1. Customer fills form → clicks Place Order
2. Frontend calls `POST /api/orders` → order saved in MongoDB
3. WhatsApp opens with pre-filled order message
4. Admin confirms via WhatsApp

**Online Payment:**
1. Same as above
2. After WhatsApp, UPI QR code is shown
3. Customer pays → clicks "Payment Done"
4. Admin can mark order as "Paid" in dashboard

---

## 🔐 Admin Credentials (default)

```
Username: admin
Password: admin123
```

Change via `.env` before running `npm run seed`, or use the Change Password API.

---

## 🌍 Deploy to Production

### Backend (Render / Railway / EC2)
```bash
# Set environment variables in your hosting platform:
MONGO_URI=mongodb+srv://...
JWT_SECRET=your_strong_secret
NODE_ENV=production
CLIENT_URL=https://your-frontend.com
```

### Frontend (Vercel / Netlify)
```bash
# Set environment variable:
REACT_APP_API_URL=https://your-backend.com/api
REACT_APP_WHATSAPP_NUMBER=919876543210
REACT_APP_UPI_ID=yourname@upi

npm run build
# Deploy the build/ folder
```

---

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, React Router v6, Tailwind CSS, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| File Upload | Multer |
| Notifications | react-hot-toast |
| WhatsApp | Click-to-chat API (`wa.me`) |
