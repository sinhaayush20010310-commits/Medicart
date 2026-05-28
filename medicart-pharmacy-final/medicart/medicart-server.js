#!/usr/bin/env node
/**
 * MediCart Pharmacy - Complete Standalone Server
 * Uses ONLY Node.js built-in modules (http, crypto, fs, path, url)
 * No npm install needed. Run: node medicart-server.js
 */

const http   = require('http');
const crypto = require('crypto');
const url    = require('url');

const PORT = 4000;

// ─────────────────────────────────────────────
// IN-MEMORY DATABASE
// ─────────────────────────────────────────────
const db = {
  medicines: [
    { _id:'m1', name:'Paracetamol 500mg',    price:25,  description:'Fever & pain relief tablet. Pack of 10 strips.',    category:'Pain Relief', stock:100, image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m2', name:'Azithromycin 250mg',   price:85,  description:'Antibiotic for bacterial infections. 6 tablets.',   category:'Antibiotics', stock:50,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m3', name:'Cetirizine 10mg',      price:32,  description:'Antihistamine for allergy relief. 10 tablets.',     category:'Allergy',     stock:75,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m4', name:'Omeprazole 20mg',      price:58,  description:'Acidity & GERD treatment. 10 capsules.',            category:'Digestive',   stock:60,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m5', name:'Vitamin D3 60K',       price:120, description:'Weekly vitamin D supplement sachet.',               category:'Vitamins',    stock:40,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m6', name:'Metformin 500mg',      price:45,  description:'Diabetes management tablet. 20 tablets.',           category:'Diabetes',    stock:80,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m7', name:'Amlodipine 5mg',       price:38,  description:'Blood pressure control tablet. 10 tablets.',        category:'Cardiac',     stock:55,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m8', name:'Ibuprofen 400mg',      price:28,  description:'Anti-inflammatory & pain relief. 10 tablets.',      category:'Pain Relief', stock:90,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m9', name:'Pantoprazole 40mg',    price:72,  description:'Proton pump inhibitor for acidity. 10 tablets.',   category:'Digestive',   stock:45,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m10',name:'Dolo 650mg',           price:35,  description:'Popular fever & pain relief for flu season.',       category:'Pain Relief', stock:120, image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m11',name:'Multivitamin Complex', price:180, description:'Complete daily nutrition. 30 tablets.',             category:'Vitamins',    stock:35,  image:'', isActive:true, createdAt:new Date().toISOString() },
    { _id:'m12',name:'Cough Syrup 100ml',    price:65,  description:'Dry & wet cough relief. Honey-lemon flavour.',      category:'Cold & Flu',  stock:70,  image:'', isActive:true, createdAt:new Date().toISOString() },
  ],
  orders: [],
  // Admin: password = "admin123" (bcrypt-style: we'll use sha256 for simplicity)
  admins: [
    { _id:'a1', username:'admin', passwordHash: crypto.createHash('sha256').update('admin123').digest('hex') }
  ]
};

const JWT_SECRET = 'medicart_secret_2026';

// ─────────────────────────────────────────────
// SIMPLE JWT (base64 + hmac sha256)
// ─────────────────────────────────────────────
function signToken(payload) {
  const header  = Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
  const body    = Buffer.from(JSON.stringify({...payload, exp: Date.now() + 7*24*3600*1000})).toString('base64url');
  const sig     = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}
function verifyToken(token) {
  try {
    const [h, b, s] = token.split('.');
    const expected  = crypto.createHmac('sha256', JWT_SECRET).update(`${h}.${b}`).digest('base64url');
    if (s !== expected) return null;
    const payload = JSON.parse(Buffer.from(b, 'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}

// ─────────────────────────────────────────────
// HTTP HELPERS
// ─────────────────────────────────────────────
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => data += c);
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  });
  res.end(body);
}

function auth(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  return verifyToken(h.slice(7));
}

function newId() { return '_' + Math.random().toString(36).slice(2, 11); }

// ─────────────────────────────────────────────
// API ROUTER
// ─────────────────────────────────────────────
async function apiRouter(req, res) {
  const parsed   = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const query    = parsed.query;
  const method   = req.method;
  const segments = pathname.replace(/^\/api\//, '').split('/');

  // ── GET /api/medicines ────────────────────
  if (segments[0] === 'medicines' && !segments[1] && method === 'GET') {
    let list = db.medicines.filter(m => m.isActive);
    if (query.category && query.category !== 'All')
      list = list.filter(m => m.category === query.category);
    if (query.search) {
      const s = query.search.toLowerCase();
      list = list.filter(m => m.name.toLowerCase().includes(s) || m.description.toLowerCase().includes(s));
    }
    return json(res, 200, { success:true, count:list.length, total:list.length, data:list });
  }

  // ── GET /api/medicines/admin/all ──────────
  if (segments[0]==='medicines' && segments[1]==='admin' && segments[2]==='all' && method==='GET') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    return json(res, 200, { success:true, count:db.medicines.length, data:db.medicines });
  }

  // ── GET /api/medicines/:id ────────────────
  if (segments[0]==='medicines' && segments[1] && method==='GET') {
    const m = db.medicines.find(x => x._id === segments[1] && x.isActive);
    if (!m) return json(res, 404, { success:false, message:'Medicine not found' });
    return json(res, 200, { success:true, data:m });
  }

  // ── POST /api/medicines ───────────────────
  if (segments[0]==='medicines' && !segments[1] && method==='POST') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    const body = await readBody(req);
    if (!body.name || !body.price) return json(res, 400, { success:false, message:'Name and price required' });
    const med = { _id:newId(), ...body, price:Number(body.price), stock:Number(body.stock)||0, image:'', isActive:true, createdAt:new Date().toISOString() };
    db.medicines.push(med);
    return json(res, 201, { success:true, message:'Medicine added', data:med });
  }

  // ── PUT /api/medicines/:id ────────────────
  if (segments[0]==='medicines' && segments[1] && method==='PUT') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    const body = await readBody(req);
    const idx  = db.medicines.findIndex(m => m._id === segments[1]);
    if (idx === -1) return json(res, 404, { success:false, message:'Not found' });
    db.medicines[idx] = { ...db.medicines[idx], ...body, price:Number(body.price||db.medicines[idx].price), stock:Number(body.stock ?? db.medicines[idx].stock) };
    return json(res, 200, { success:true, message:'Medicine updated', data:db.medicines[idx] });
  }

  // ── DELETE /api/medicines/:id ─────────────
  if (segments[0]==='medicines' && segments[1] && method==='DELETE') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    const idx = db.medicines.findIndex(m => m._id === segments[1]);
    if (idx === -1) return json(res, 404, { success:false, message:'Not found' });
    db.medicines[idx].isActive = false;
    return json(res, 200, { success:true, message:'Medicine deleted' });
  }

  // ── POST /api/orders ──────────────────────
  if (segments[0]==='orders' && !segments[1] && method==='POST') {
    const body = await readBody(req);
    if (!body.customerName || !body.phone || !body.address)
      return json(res, 400, { success:false, message:'Name, phone, address required' });
    if (!body.items || !body.items.length)
      return json(res, 400, { success:false, message:'Order must have items' });

    // Build items with price snapshot
    const items = body.items.map(item => {
      const med = db.medicines.find(m => m._id === item.medicineId);
      const price = med ? med.price : item.price || 0;
      const qty   = Number(item.quantity) || 1;
      return { medicine:item.medicineId, name:item.name||med?.name, price, quantity:qty, subtotal:price*qty };
    });
    const subtotal = items.reduce((s,i) => s+i.subtotal, 0);
    const deliveryCharge = subtotal >= 299 ? 0 : 49;
    const total = subtotal + deliveryCharge;
    const order = {
      _id: newId(),
      customerName: body.customerName,
      phone: body.phone,
      address: body.address,
      email: body.email || '',
      items, subtotal, deliveryCharge, total,
      paymentMode:   body.paymentMode || 'cod',
      paymentStatus: 'Pending',
      orderStatus:   'Placed',
      whatsappSent:  body.whatsappSent || false,
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(order);
    return json(res, 201, { success:true, message:'Order placed!', data:order });
  }

  // ── GET /api/orders/stats/summary ─────────
  if (segments[0]==='orders' && segments[1]==='stats' && method==='GET') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    const paidOrders = db.orders.filter(o => o.paymentStatus==='Paid');
    return json(res, 200, { success:true, data:{
      totalOrders:  db.orders.length,
      codOrders:    db.orders.filter(o => o.paymentMode==='cod').length,
      onlineOrders: db.orders.filter(o => o.paymentMode==='online').length,
      paidOrders:   paidOrders.length,
      totalRevenue: paidOrders.reduce((s,o) => s+o.total, 0),
    }});
  }

  // ── GET /api/orders ───────────────────────
  if (segments[0]==='orders' && !segments[1] && method==='GET') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    return json(res, 200, { success:true, count:db.orders.length, total:db.orders.length, data:db.orders });
  }

  // ── PATCH /api/orders/:id/status ──────────
  if (segments[0]==='orders' && segments[1] && segments[2]==='status' && method==='PATCH') {
    if (!auth(req)) return json(res, 401, { success:false, message:'Not authorized' });
    const body = await readBody(req);
    const idx  = db.orders.findIndex(o => o._id === segments[1]);
    if (idx === -1) return json(res, 404, { success:false, message:'Order not found' });
    if (body.paymentStatus) db.orders[idx].paymentStatus = body.paymentStatus;
    if (body.orderStatus)   db.orders[idx].orderStatus   = body.orderStatus;
    return json(res, 200, { success:true, message:'Updated', data:db.orders[idx] });
  }

  // ── POST /api/admin/login ─────────────────
  if (segments[0]==='admin' && segments[1]==='login' && method==='POST') {
    const body = await readBody(req);
    const admin = db.admins.find(a => a.username === (body.username||'').toLowerCase());
    const hash  = crypto.createHash('sha256').update(body.password||'').digest('hex');
    if (!admin || admin.passwordHash !== hash)
      return json(res, 401, { success:false, message:'Invalid username or password' });
    const token = signToken({ id: admin._id, username: admin.username });
    return json(res, 200, { success:true, message:'Login successful', token, admin:{ id:admin._id, username:admin.username, role:'admin' } });
  }

  // ── GET /api/admin/profile ────────────────
  if (segments[0]==='admin' && segments[1]==='profile' && method==='GET') {
    const payload = auth(req);
    if (!payload) return json(res, 401, { success:false, message:'Not authorized' });
    const admin = db.admins.find(a => a._id === payload.id);
    return json(res, 200, { success:true, data:{ id:admin._id, username:admin.username } });
  }

  // ── Health ────────────────────────────────
  if (pathname === '/api/health') {
    return json(res, 200, { status:'OK', message:'MediCart API running 🚀', medicines:db.medicines.filter(m=>m.isActive).length, orders:db.orders.length });
  }

  return json(res, 404, { success:false, message:'API route not found' });
}

// ─────────────────────────────────────────────
// FRONTEND HTML (single-page React-like app)
// ─────────────────────────────────────────────
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>MediCart Pharmacy</title>
<style>
/* Inline Tailwind-compatible base + utilities (offline-safe) */
*,::before,::after{box-sizing:border-box;border-width:0;border-style:solid;border-color:#e5e7eb}
html{line-height:1.5;-webkit-text-size-adjust:100%;font-family:ui-sans-serif,system-ui,sans-serif}
body{margin:0;line-height:inherit}
a{color:inherit;text-decoration:inherit}
button,input,select,textarea{font-family:inherit;font-size:100%;line-height:inherit;color:inherit;margin:0;padding:0}
button{cursor:pointer;background-color:transparent}
textarea{resize:vertical}
input::placeholder,textarea::placeholder{color:#9ca3af}
table{border-collapse:collapse}
*{font-family:'Segoe UI',system-ui,-apple-system,sans-serif}
.min-h-screen{min-height:100vh}.flex{display:flex}.flex-col{flex-direction:column}.flex-1{flex:1 1 0%}.flex-wrap{flex-wrap:wrap}.items-center{align-items:center}.items-start{align-items:flex-start}.justify-center{justify-content:center}.justify-between{justify-content:space-between}.justify-end{justify-content:flex-end}.gap-1{gap:.25rem}.gap-2{gap:.5rem}.gap-3{gap:.75rem}.gap-4{gap:1rem}.gap-5{gap:1.25rem}.gap-6{gap:1.5rem}.gap-8{gap:2rem}
.grid{display:grid}.grid-cols-1{grid-template-columns:repeat(1,minmax(0,1fr))}.grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.grid-cols-4{grid-template-columns:repeat(4,minmax(0,1fr))}
.hidden{display:none!important}.block{display:block}.inline-block{display:inline-block}.overflow-hidden{overflow:hidden}.overflow-x-auto{overflow-x:auto}.overflow-y-auto{overflow-y:auto}
.w-full{width:100%}.w-4{width:1rem}.w-5{width:1.25rem}.w-8{width:2rem}.w-10{width:2.5rem}.w-52{width:13rem}.max-w-sm{max-width:24rem}.max-w-md{max-width:28rem}.max-w-lg{max-width:32rem}.max-w-xl{max-width:36rem}.max-w-4xl{max-width:56rem}.max-w-6xl{max-width:72rem}.max-w-7xl{max-width:80rem}.max-w-xs{max-width:20rem}
.h-4{height:1rem}.h-5{height:1.25rem}.h-8{height:2rem}.h-10{height:2.5rem}.h-32{height:8rem}.h-52{height:13rem}.min-h-52{min-height:13rem}.max-h-36{max-height:9rem}.max-h-40{max-height:10rem}.max-h-screen{max-height:100vh}
.mx-auto{margin-left:auto;margin-right:auto}.mb-1{margin-bottom:.25rem}.mb-2{margin-bottom:.5rem}.mb-3{margin-bottom:.75rem}.mb-4{margin-bottom:1rem}.mb-5{margin-bottom:1.25rem}.mb-6{margin-bottom:1.5rem}.mb-8{margin-bottom:2rem}.mt-1{margin-top:.25rem}.mt-2{margin-top:.5rem}.mt-3{margin-top:.75rem}.mt-4{margin-top:1rem}.mt-0\.5{margin-top:.125rem}.mr-2{margin-right:.5rem}.ml-auto{margin-left:auto}
.p-0{padding:0}.p-3{padding:.75rem}.p-4{padding:1rem}.p-5{padding:1.25rem}.p-6{padding:1.5rem}.p-8{padding:2rem}.p-12{padding:3rem}.px-2{padding-left:.5rem;padding-right:.5rem}.px-3{padding-left:.75rem;padding-right:.75rem}.px-4{padding-left:1rem;padding-right:1rem}.px-5{padding-left:1.25rem;padding-right:1.25rem}.px-6{padding-left:1.5rem;padding-right:1.5rem}.px-8{padding-left:2rem;padding-right:2rem}.py-1{padding-top:.25rem;padding-bottom:.25rem}.py-1\.5{padding-top:.375rem;padding-bottom:.375rem}.py-2{padding-top:.5rem;padding-bottom:.5rem}.py-2\.5{padding-top:.625rem;padding-bottom:.625rem}.py-3{padding-top:.75rem;padding-bottom:.75rem}.py-4{padding-top:1rem;padding-bottom:1rem}.py-5{padding-top:1.25rem;padding-bottom:1.25rem}.py-6{padding-top:1.5rem;padding-bottom:1.5rem}.py-8{padding-top:2rem;padding-bottom:2rem}.py-10{padding-top:2.5rem;padding-bottom:2.5rem}.py-12{padding-top:3rem;padding-bottom:3rem}.py-14{padding-top:3.5rem;padding-bottom:3.5rem}.py-16{padding-top:4rem;padding-bottom:4rem}.py-20{padding-top:5rem;padding-bottom:5rem}.pt-2{padding-top:.5rem}.pt-3{padding-top:.75rem}.pb-2{padding-bottom:.5rem}.pb-3{padding-bottom:.75rem}
.text-xs{font-size:.75rem;line-height:1rem}.text-sm{font-size:.875rem;line-height:1.25rem}.text-base{font-size:1rem;line-height:1.5rem}.text-lg{font-size:1.125rem;line-height:1.75rem}.text-xl{font-size:1.25rem;line-height:1.75rem}.text-2xl{font-size:1.5rem;line-height:2rem}.text-3xl{font-size:1.875rem;line-height:2.25rem}.text-4xl{font-size:2.25rem;line-height:2.5rem}.text-5xl{font-size:3rem;line-height:1}.text-6xl{font-size:3.75rem;line-height:1}.text-7xl{font-size:4.5rem;line-height:1}.text-8xl{font-size:6rem;line-height:1}
.font-medium{font-weight:500}.font-semibold{font-weight:600}.font-bold{font-weight:700}.font-black{font-weight:900}
.text-center{text-align:center}.text-left{text-align:left}.text-right{text-align:right}
.text-white{color:#fff}.text-gray-400{color:#9ca3af}.text-gray-500{color:#6b7280}.text-gray-600{color:#4b5563}.text-gray-700{color:#374151}.text-gray-800{color:#1f2937}.text-gray-900{color:#111827}.text-red-400{color:#f87171}.text-red-500{color:#ef4444}.text-red-600{color:#dc2626}.text-amber-600{color:#d97706}.text-green-700{color:#15803d}.text-yellow-300{color:#fcd34d}.text-emerald-100{color:#d1fae5}.text-emerald-200{color:#a7f3d0}.text-emerald-600{color:#059669}.text-emerald-700{color:#047857}.text-emerald-800{color:#065f46}.text-teal-400{color:#2dd4bf}.text-teal-500{color:#14b8a6}.text-orange-600{color:#ea580c}.text-blue-600{color:#2563eb}.text-yellow-700{color:#a16207}
.bg-white{background-color:#fff}.bg-gray-50{background-color:#f9fafb}.bg-gray-100{background-color:#f3f4f6}.bg-gray-900{background-color:#111827}.bg-red-50{background-color:#fef2f2}.bg-green-100{background-color:#dcfce7}.bg-amber-50{background-color:#fffbeb}.bg-yellow-100{background-color:#fef9c3}.bg-orange-50{background-color:#fff7ed}.bg-blue-50{background-color:#eff6ff}.bg-emerald-50{background-color:#ecfdf5}.bg-emerald-100{background-color:#d1fae5}.bg-emerald-600{background-color:#059669}.bg-emerald-700{background-color:#047857}.bg-emerald-800{background-color:#065f46}.bg-teal-600{background-color:#0d9488}.bg-teal-700{background-color:#0f766e}.bg-yellow-400{background-color:#facc15}.bg-red-500{background-color:#ef4444}.bg-black\/40{background-color:rgba(0,0,0,.4)}
.border{border-width:1px}.border-0{border-width:0}.border-2{border-width:2px}.border-4{border-width:4px}.border-b{border-bottom-width:1px}.border-t{border-top-width:1px}.border-gray-100{border-color:#f3f4f6}.border-gray-200{border-color:#e5e7eb}.border-gray-400{border-color:#9ca3af}.border-gray-800{border-color:#1f2937}.border-red-200{border-color:#fecaca}.border-emerald-100{border-color:#d1fae5}.border-emerald-200{border-color:#a7f3d0}.border-emerald-500{border-color:#10b981}.border-emerald-600{border-color:#059669}
.rounded{border-radius:.25rem}.rounded-lg{border-radius:.5rem}.rounded-xl{border-radius:.75rem}.rounded-2xl{border-radius:1rem}.rounded-full{border-radius:9999px}.rounded-none{border-radius:0}
.shadow-sm{box-shadow:0 1px 2px 0 rgba(0,0,0,.05)}.shadow{box-shadow:0 1px 3px 0 rgba(0,0,0,.1)}.shadow-lg{box-shadow:0 10px 15px -3px rgba(0,0,0,.1)}.shadow-md{box-shadow:0 4px 6px -1px rgba(0,0,0,.1)}.shadow-2xl{box-shadow:0 25px 50px -12px rgba(0,0,0,.25)}
.transition-all{transition:all .15s ease}.transition-colors{transition:color .15s ease,background-color .15s ease,border-color .15s ease}.transition-transform{transition:transform .15s ease}
.hover\:bg-gray-50:hover{background-color:#f9fafb}.hover\:bg-gray-100:hover{background-color:#f3f4f6}.hover\:bg-emerald-50:hover{background-color:#ecfdf5}.hover\:bg-emerald-100:hover{background-color:#d1fae5}.hover\:bg-emerald-700:hover{background-color:#047857}.hover\:bg-teal-700:hover{background-color:#0f766e}.hover\:bg-yellow-300:hover{background-color:#fde047}.hover\:bg-red-100:hover{background-color:#fee2e2}.hover\:bg-blue-100:hover{background-color:#dbeafe}.hover\:bg-green-100:hover{background-color:#dcfce7}.hover\:text-emerald-600:hover{color:#059669}.hover\:text-emerald-700:hover{color:#047857}.hover\:text-teal-400:hover{color:#2dd4bf}.hover\:text-red-600:hover{color:#dc2626}.hover\:border-emerald-300:hover{border-color:#6ee7b7}.hover\:border-red-400:hover{border-color:#f87171}.hover\:scale-105:hover{transform:scale(1.05)}.active\:scale-95:active{transform:scale(.95)}
.sticky{position:sticky}.fixed{position:fixed}.relative{position:relative}.absolute{position:absolute}.inset-0{top:0;right:0;bottom:0;left:0}.top-0{top:0}.top-4{top:1rem}.top-20{top:5rem}.right-4{right:1rem}.-top-2{top:-.5rem}.-right-2{right:-.5rem}.z-40{z-index:40}.z-50{z-index:50}
.truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.whitespace-nowrap{white-space:nowrap}.resize-none{resize:none}.shrink-0{flex-shrink:0}.leading-tight{line-height:1.25}.leading-relaxed{line-height:1.625}.space-y-1>*+*{margin-top:.25rem}.space-y-3>*+*{margin-top:.75rem}.space-y-4>*+*{margin-top:1rem}.space-y-5>*+*{margin-top:1.25rem}.divide-y>*+*{border-top-width:1px;border-color:#f3f4f6}.min-w-0{min-width:0}.min-w-\[3rem\]{min-width:3rem}.col-span-2{grid-column:span 2/span 2}.col-span-full{grid-column:1/-1}
.line-clamp-2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.scrollbar-hide::-webkit-scrollbar{display:none}.scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}
.font-mono{font-family:ui-monospace,monospace}
.disabled\:opacity-50:disabled{opacity:.5}.disabled\:cursor-not-allowed:disabled{cursor:not-allowed}
/* gradient backgrounds */
.bg-gradient-to-r{background-image:linear-gradient(to right,var(--tw-gradient-stops))}.bg-gradient-to-br{background-image:linear-gradient(to bottom right,var(--tw-gradient-stops))}.from-emerald-50{--tw-gradient-from:#ecfdf5;--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to,rgba(236,253,245,0))}.from-emerald-600{--tw-gradient-from:#059669;--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to,rgba(5,150,105,0))}.via-teal-600{--tw-gradient-stops:var(--tw-gradient-from),#0d9488,var(--tw-gradient-to,rgba(13,148,136,0))}.to-teal-50{--tw-gradient-to:#f0fdfa}.to-teal-100{--tw-gradient-to:#ccfbf1}.to-cyan-600{--tw-gradient-to:#0891b2}
/* responsive */
@media(min-width:640px){.sm\:grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(min-width:768px){.md\:grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.md\:grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.md\:grid-cols-4{grid-template-columns:repeat(4,minmax(0,1fr))}.md\:col-span-2{grid-column:span 2/span 2}.md\:py-20{padding-top:5rem;padding-bottom:5rem}.md\:block{display:block}.md\:text-5xl{font-size:3rem;line-height:1}.md\:text-lg{font-size:1.125rem;line-height:1.75rem}}
@media(min-width:1024px){.lg\:grid-cols-5{grid-template-columns:repeat(5,minmax(0,1fr))}}
/* animations */
@keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes slidein{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
.fade-in{animation:fadein .25s ease}
.slide-in{animation:slidein .3s ease}
.spin{animation:spin 1s linear infinite}
</style>
<style>
  *{font-family:'Plus Jakarta Sans',sans-serif}
  .line-clamp-2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .scrollbar-hide::-webkit-scrollbar{display:none}
  .scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}
  @keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
  @keyframes slidein{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
  .fade-in{animation:fadein .25s ease}
  .slide-in{animation:slidein .3s ease}
  .spin{animation:spin 1s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
</style>
</head>
<body class="bg-gray-50 min-h-screen flex flex-col">

<!-- TOAST -->
<div id="toast" class="fixed top-20 right-4 z-50 slide-in hidden px-5 py-3 rounded-xl shadow-2xl text-white font-semibold text-sm flex items-center gap-2"></div>

<!-- NAVBAR -->
<nav class="sticky top-0 z-40 bg-white shadow-md border-b border-emerald-100">
  <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
    <button onclick="navigate('home')" class="flex items-center gap-2">
      <span class="text-2xl">⚕️</span>
      <span class="font-black text-xl text-emerald-700">Medi<span class="text-teal-500">Cart</span></span>
    </button>
    <div class="flex items-center gap-4">
      <button onclick="navigate('home')" id="nav-home" class="text-sm font-semibold text-gray-600 hover:text-emerald-600 hidden md:block">Home</button>
      <button onclick="navigate('admin')" class="text-sm font-semibold text-gray-600 hover:text-emerald-600 hidden md:block">Admin</button>
      <button onclick="navigate('cart')" class="relative bg-emerald-600 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-emerald-700 transition-all">
        🛒 Cart
        <span id="cart-badge" class="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 rounded-full items-center justify-center font-bold hidden">0</span>
      </button>
    </div>
  </div>
</nav>

<!-- MAIN CONTENT -->
<main id="app" class="flex-1"></main>

<!-- FOOTER -->
<footer class="bg-gray-900 text-gray-300 mt-16">
  <div class="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
    <div>
      <div class="flex items-center gap-2 mb-3">
        <span class="text-2xl">⚕️</span>
        <span class="font-black text-xl text-white">Medi<span class="text-teal-400">Cart</span></span>
      </div>
      <p class="text-sm text-gray-400">Your trusted online pharmacy. Genuine medicines delivered to your door.</p>
    </div>
    <div>
      <h4 class="font-bold text-white mb-3">Quick Links</h4>
      <div class="flex flex-col gap-2 text-sm">
        <button onclick="navigate('home')" class="text-left text-gray-400 hover:text-teal-400">Home</button>
        <button onclick="navigate('cart')" class="text-left text-gray-400 hover:text-teal-400">Cart</button>
        <button onclick="navigate('admin')" class="text-left text-gray-400 hover:text-teal-400">Admin Panel</button>
      </div>
    </div>
    <div>
      <h4 class="font-bold text-white mb-3">Contact</h4>
      <p class="text-sm text-gray-400">📍 Patna, Bihar, India</p>
      <p class="text-sm text-gray-400 mt-1">📞 +91 98765 43210</p>
      <p class="text-sm text-gray-400 mt-1">✉️ support@medicart.in</p>
    </div>
  </div>
  <div class="border-t border-gray-800 text-center py-4 text-xs text-gray-500">© 2026 MediCart Pharmacy. All rights reserved.</div>
</footer>

<script>
// ═══════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════
const API = '/api';
let cart  = JSON.parse(localStorage.getItem('mc_cart') || '[]');
let token = localStorage.getItem('mc_token') || '';
let currentPage = 'home';
let currentProductId = null;
let prodQty = 1;
let payMode = 'cod';
let toastTimer;

const EMOJI = {'Pain Relief':'💊','Antibiotics':'💉','Allergy':'🌿','Digestive':'🟡','Vitamins':'☀️','Diabetes':'🔵','Cardiac':'❤️','Cold & Flu':'🍯','Other':'💊'};
const CATS  = ['All','Pain Relief','Antibiotics','Allergy','Digestive','Vitamins','Diabetes','Cardiac','Cold & Flu'];
let selCat  = 'All', searchQ = '';

function saveCart() { localStorage.setItem('mc_cart', JSON.stringify(cart)); }
function saveToken(t) { token = t; localStorage.setItem('mc_token', t); }

// ═══════════════════════════════════════════════
// API CALLS
// ═══════════════════════════════════════════════
async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body)  opts.body = JSON.stringify(body);
  try {
    const r = await fetch(API + path, opts);
    return await r.json();
  } catch(e) { return { success: false, message: e.message }; }
}

// ═══════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
  el.style.background = type === 'success' ? '#059669' : '#ef4444';
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
}

// ═══════════════════════════════════════════════
// CART HELPERS
// ═══════════════════════════════════════════════
function addToCart(med, qty = 1) {
  const ex = cart.find(i => i._id === med._id);
  if (ex) ex.qty += qty;
  else cart.push({ ...med, qty });
  saveCart(); updateBadge();
  toast(med.name + ' added to cart!');
}
function removeFromCart(id) {
  cart = cart.filter(i => i._id !== id);
  saveCart(); updateBadge();
}
function updateQty(id, delta) {
  const item = cart.find(i => i._id === id);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  saveCart(); renderCart();
}
function cartSubtotal() { return cart.reduce((s,i) => s + i.price * i.qty, 0); }
function cartDelivery()  { const s = cartSubtotal(); return s > 0 && s < 299 ? 49 : 0; }
function cartTotal()     { return cartSubtotal() + cartDelivery(); }
function cartCount()     { return cart.reduce((s,i) => s + i.qty, 0); }

function updateBadge() {
  const b = document.getElementById('cart-badge');
  const c = cartCount();
  b.textContent = c;
  c > 0 ? b.classList.remove('hidden') && b.classList.add('flex') : b.classList.add('hidden');
  if(c>0){b.classList.remove('hidden');b.classList.add('flex');}
}

// ═══════════════════════════════════════════════
// ROUTER
// ═══════════════════════════════════════════════
function navigate(page, id) {
  currentPage = page;
  currentProductId = id || null;
  window.history.pushState({page,id}, '', '#' + page + (id ? '/' + id : ''));
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function render() {
  switch(currentPage) {
    case 'home':     renderHome();     break;
    case 'product':  renderProduct();  break;
    case 'cart':     renderCart();     break;
    case 'checkout': renderCheckout(); break;
    case 'admin':    renderAdmin();    break;
    default:         renderHome();
  }
}

// ═══════════════════════════════════════════════
// HOME PAGE
// ═══════════════════════════════════════════════
async function renderHome() {
  const app = document.getElementById('app');
  app.innerHTML = \`
    <div class="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white">
      <div class="max-w-7xl mx-auto px-4 py-14 md:py-20">
        <div class="max-w-2xl">
          <div class="inline-block bg-white/20 text-xs font-bold px-3 py-1 rounded-full mb-4">🚚 FREE delivery on orders above ₹299</div>
          <h1 class="text-3xl md:text-5xl font-black leading-tight mb-4">Your Trusted<br><span class="text-yellow-300">Online Pharmacy</span></h1>
          <p class="text-emerald-100 mb-6 text-base md:text-lg">Genuine medicines · Fast delivery · Doctor-approved</p>
          <div class="flex gap-2">
            <input id="search-box" type="text" value="\${searchQ}" placeholder="Search medicines..." class="flex-1 px-4 py-3 rounded-xl text-gray-800 text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-yellow-300" oninput="searchQ=this.value;loadMeds()"/>
            <button class="bg-yellow-400 text-gray-900 font-bold px-5 py-3 rounded-xl hover:bg-yellow-300 text-sm">Search</button>
          </div>
        </div>
      </div>
    </div>
    <div class="bg-emerald-700 text-white">
      <div class="max-w-7xl mx-auto px-4 py-3 grid grid-cols-3 gap-2 text-center">
        <div><div class="font-black text-lg text-yellow-300">500+</div><div class="text-xs text-emerald-200">Medicines</div></div>
        <div><div class="font-black text-lg text-yellow-300">10K+</div><div class="text-xs text-emerald-200">Customers</div></div>
        <div><div class="font-black text-lg text-yellow-300">24/7</div><div class="text-xs text-emerald-200">Support</div></div>
      </div>
    </div>
    <div class="max-w-7xl mx-auto px-4 py-8">
      <div id="cat-pills" class="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        \${CATS.map(c => \`<button onclick="selCat='\${c}';loadMeds()" class="shrink-0 text-xs font-bold px-4 py-2 rounded-full border transition-all \${selCat===c?'bg-emerald-600 text-white border-emerald-600':'bg-white text-gray-600 border-gray-200 hover:border-emerald-300'}">\${c}</button>\`).join('')}
      </div>
      <div class="flex items-center justify-between mt-6 mb-4">
        <h2 class="font-black text-gray-800 text-xl">\${selCat==='All'?'All Medicines':selCat}</h2>
        <span id="med-count" class="text-sm text-gray-400"></span>
      </div>
      <div id="med-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        <div class="col-span-full flex justify-center py-16"><div class="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full spin"></div></div>
      </div>
    </div>
  \`;
  updateBadge();
  loadMeds();
}

async function loadMeds() {
  let qs = '?limit=50';
  if (searchQ) qs += '&search=' + encodeURIComponent(searchQ);
  if (selCat !== 'All') qs += '&category=' + encodeURIComponent(selCat);
  const data = await api('GET', '/medicines' + qs);
  const grid = document.getElementById('med-grid');
  if (!grid) return;
  // Update cat pills active state
  document.querySelectorAll('#cat-pills button').forEach(b => {
    const active = b.textContent === selCat;
    b.className = 'shrink-0 text-xs font-bold px-4 py-2 rounded-full border transition-all ' + (active ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-300');
  });
  const meds = data.data || [];
  const countEl = document.getElementById('med-count');
  if (countEl) countEl.textContent = '(' + meds.length + ' items)';
  if (!meds.length) {
    grid.innerHTML = \`<div class="col-span-full text-center py-20 text-gray-400"><div class="text-5xl mb-3">🔍</div><p class="font-semibold">No medicines found</p><button onclick="searchQ='';selCat='All';renderHome()" class="mt-3 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold">Clear Filters</button></div>\`;
    return;
  }
  grid.innerHTML = meds.map(m => \`
    <div class="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all border border-gray-100 overflow-hidden fade-in">
      <button onclick="navigate('product','\${m._id}')" class="w-full bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center text-5xl h-32 hover:scale-105 transition-transform">
        \${EMOJI[m.category]||'💊'}
      </button>
      <div class="p-4">
        <span class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">\${m.category}</span>
        <button onclick="navigate('product','\${m._id}')" class="block mt-2 text-left w-full">
          <h3 class="font-bold text-gray-800 text-sm leading-tight line-clamp-2 hover:text-emerald-700">\${m.name}</h3>
        </button>
        <p class="text-xs text-gray-500 mt-1 line-clamp-2">\${m.description}</p>
        <div class="flex items-center justify-between mt-3">
          <span class="text-lg font-black text-emerald-700">₹\${m.price}</span>
          \${m.stock > 0
            ? \`<button onclick='addToCartById("\${m._id}")' class="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl hover:bg-emerald-700 transition-all">+ Add</button>\`
            : \`<span class="text-xs font-bold text-red-400 bg-red-50 px-2 py-1 rounded-xl">Out of Stock</span>\`
          }
        </div>
      </div>
    </div>
  \`).join('');
}

async function addToCartById(id) {
  const data = await api('GET', '/medicines/' + id);
  if (data.success) addToCart(data.data);
}

// ═══════════════════════════════════════════════
// PRODUCT PAGE
// ═══════════════════════════════════════════════
async function renderProduct() {
  const app = document.getElementById('app');
  app.innerHTML = \`<div class="flex justify-center py-20"><div class="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full spin"></div></div>\`;
  const data = await api('GET', '/medicines/' + currentProductId);
  const m = data.data;
  if (!m) { app.innerHTML = \`<div class="text-center py-32 text-gray-400"><div class="text-5xl mb-3">😕</div><p class="font-semibold">Medicine not found</p><button onclick="navigate('home')" class="mt-4 bg-emerald-600 text-white px-6 py-2 rounded-xl text-sm font-bold">Back to Home</button></div>\`; return; }
  prodQty = 1;
  app.innerHTML = \`
    <div class="max-w-4xl mx-auto px-4 py-8 fade-in">
      <button onclick="navigate('home')" class="text-sm text-gray-500 hover:text-emerald-600 mb-6 font-medium flex items-center gap-1">← Back to Medicines</button>
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="grid md:grid-cols-2">
          <div class="bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center text-8xl min-h-52 p-12">\${EMOJI[m.category]||'💊'}</div>
          <div class="p-8">
            <span class="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">\${m.category}</span>
            <h1 class="text-2xl font-black text-gray-900 mt-3 mb-2">\${m.name}</h1>
            <p class="text-gray-600 text-sm leading-relaxed mb-6">\${m.description}</p>
            <div class="flex items-center gap-3 mb-6">
              <span class="text-3xl font-black text-emerald-700">₹\${m.price}</span>
              <span class="text-xs font-bold px-2 py-1 rounded-full \${m.stock>0?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}">
                \${m.stock>0?'✓ In Stock ('+m.stock+')':'Out of Stock'}
              </span>
            </div>
            <div class="flex items-center gap-3 mb-6">
              <span class="text-sm font-semibold text-gray-600">Qty:</span>
              <div class="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                <button onclick="setProdQty(-1)" class="px-3 py-2 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600">−</button>
                <span id="prod-qty" class="px-4 py-2 font-bold text-gray-800 min-w-[3rem] text-center">1</span>
                <button onclick="setProdQty(1)" class="px-3 py-2 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600">+</button>
              </div>
            </div>
            <div class="flex gap-3">
              <button onclick='addToCartById_qty("\${m._id}")' \${m.stock===0?'disabled':''} class="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 text-sm disabled:opacity-50">🛒 Add to Cart</button>
              <button onclick="navigate('cart')" class="flex-1 border-2 border-emerald-600 text-emerald-700 font-bold py-3 rounded-xl hover:bg-emerald-50 text-sm">View Cart</button>
            </div>
          </div>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-4 mt-6">
        \${[['🚚','Free Delivery','Orders ₹299+'],['💊','Genuine','100% authentic'],['🔒','Secure','Safe payments']].map(([i,t,s])=>\`<div class="bg-white rounded-xl p-4 text-center border border-gray-100 shadow-sm"><div class="text-2xl mb-1">\${i}</div><div class="font-bold text-xs text-gray-800">\${t}</div><div class="text-xs text-gray-500 mt-1">\${s}</div></div>\`).join('')}
      </div>
    </div>
  \`;
  updateBadge();
  // Store medicine for cart
  window._currentMed = m;
}

function setProdQty(d) {
  prodQty = Math.max(1, prodQty + d);
  const el = document.getElementById('prod-qty');
  if (el) el.textContent = prodQty;
}

async function addToCartById_qty(id) {
  const m = window._currentMed;
  if (m && m._id === id) { addToCart(m, prodQty); navigate('cart'); }
  else {
    const data = await api('GET', '/medicines/' + id);
    if (data.success) { addToCart(data.data, prodQty); navigate('cart'); }
  }
}

// ═══════════════════════════════════════════════
// CART PAGE
// ═══════════════════════════════════════════════
function renderCart() {
  const app = document.getElementById('app');
  updateBadge();
  if (!cart.length) {
    app.innerHTML = \`<div class="max-w-4xl mx-auto px-4 py-20 text-center fade-in"><div class="text-7xl mb-4">🛒</div><h2 class="text-2xl font-black text-gray-700 mb-2">Your cart is empty</h2><p class="text-gray-500 mb-6">Add medicines to get started</p><button onclick="navigate('home')" class="bg-emerald-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-emerald-700">Browse Medicines</button></div>\`;
    return;
  }
  const sub = cartSubtotal(), del = cartDelivery(), tot = cartTotal();
  app.innerHTML = \`
    <div class="max-w-4xl mx-auto px-4 py-8 fade-in">
      <h1 class="text-2xl font-black text-gray-800 mb-6">🛒 Your Cart</h1>
      <div class="grid md:grid-cols-3 gap-6">
        <div class="md:col-span-2 space-y-3">
          \${cart.map(item => \`
            <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4">
              <div class="bg-emerald-50 rounded-xl p-3 text-3xl shrink-0">\${EMOJI[item.category]||'💊'}</div>
              <div class="flex-1 min-w-0">
                <h3 class="font-bold text-gray-800 text-sm truncate">\${item.name}</h3>
                <p class="text-emerald-700 font-black text-base mt-0.5">₹\${item.price}</p>
              </div>
              <div class="flex items-center border border-gray-200 rounded-xl overflow-hidden shrink-0">
                <button onclick="updateQty('\${item._id}',-1)" class="px-2 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 text-sm">−</button>
                <span class="px-3 py-1.5 font-bold text-gray-800 text-sm">\${item.qty}</span>
                <button onclick="updateQty('\${item._id}',1)" class="px-2 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 text-sm">+</button>
              </div>
              <div class="text-right shrink-0">
                <p class="font-black text-gray-900 text-sm">₹\${item.price*item.qty}</p>
                <button onclick="removeFromCart('\${item._id}');renderCart()" class="text-red-400 text-xs hover:text-red-600 mt-1">Remove</button>
              </div>
            </div>
          \`).join('')}
        </div>
        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 h-fit sticky top-20">
          <h3 class="font-black text-gray-800 mb-4 text-lg">Order Summary</h3>
          <div class="space-y-1 mb-4 text-sm border-b pb-3">
            <div class="flex justify-between text-gray-600"><span>Subtotal</span><span>₹\${sub}</span></div>
            <div class="flex justify-between text-gray-600"><span>Delivery</span><span class="\${del===0?'text-emerald-600 font-semibold':''}">\${del===0?'FREE':'₹'+del}</span></div>
            \${sub > 0 && sub < 299 ? \`<div class="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg mt-1">Add ₹\${299-sub} more for free delivery!</div>\` : ''}
          </div>
          <div class="flex justify-between font-black text-gray-900 text-lg mb-4"><span>Total</span><span>₹\${tot}</span></div>
          <button onclick="navigate('checkout')" class="w-full bg-emerald-600 text-white font-black py-3 rounded-xl hover:bg-emerald-700">Proceed to Checkout →</button>
          <button onclick="navigate('home')" class="w-full text-center text-sm text-gray-500 hover:text-emerald-600 mt-2">Continue Shopping</button>
        </div>
      </div>
    </div>
  \`;
}

// ═══════════════════════════════════════════════
// CHECKOUT PAGE
// ═══════════════════════════════════════════════
function renderCheckout() {
  const app = document.getElementById('app');
  if (!cart.length) {
    app.innerHTML = \`<div class="text-center py-20"><div class="text-5xl mb-3">🛒</div><h2 class="font-black text-gray-700 text-xl">No items to checkout</h2><button onclick="navigate('home')" class="mt-4 bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold text-sm">Browse</button></div>\`;
    return;
  }
  const sub = cartSubtotal(), del = cartDelivery(), tot = cartTotal();
  app.innerHTML = \`
    <div class="max-w-4xl mx-auto px-4 py-8 fade-in">
      <h1 class="text-2xl font-black text-gray-800 mb-6">Checkout</h1>
      <div class="grid md:grid-cols-3 gap-6">
        <div class="md:col-span-2 space-y-5">
          <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 class="font-black text-gray-800 mb-4">📋 Delivery Details</h2>
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-gray-600 mb-1">Full Name *</label>
                <input id="co-name" type="text" placeholder="e.g. Rahul Kumar" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/>
                <div id="e-name" class="text-red-500 text-xs mt-1 hidden">⚠ Name is required</div>
              </div>
              <div>
                <label class="block text-xs font-bold text-gray-600 mb-1">Phone Number *</label>
                <input id="co-phone" type="tel" placeholder="10-digit mobile number" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/>
                <div id="e-phone" class="text-red-500 text-xs mt-1 hidden">⚠ Valid 10-digit number required</div>
              </div>
              <div>
                <label class="block text-xs font-bold text-gray-600 mb-1">Delivery Address *</label>
                <textarea id="co-addr" rows="3" placeholder="House no., Street, City, State, PIN" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"></textarea>
                <div id="e-addr" class="text-red-500 text-xs mt-1 hidden">⚠ Address is required</div>
              </div>
              <div>
                <label class="block text-xs font-bold text-gray-600 mb-1">Email (optional)</label>
                <input id="co-email" type="email" placeholder="you@email.com" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/>
              </div>
            </div>
          </div>
          <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 class="font-black text-gray-800 mb-4">💳 Payment Method</h2>
            <div class="grid grid-cols-2 gap-3" id="pay-options">
              <div id="opt-cod" onclick="selectPay('cod')" class="cursor-pointer p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50">
                <div class="text-2xl mb-1">💵</div><div class="font-bold text-sm">Cash on Delivery</div>
                <div class="text-xs text-gray-500">Pay when delivered</div><div class="text-xs text-emerald-600 font-bold mt-2">✓ Selected</div>
              </div>
              <div id="opt-online" onclick="selectPay('online')" class="cursor-pointer p-4 rounded-xl border-2 border-gray-200 bg-white">
                <div class="text-2xl mb-1">📱</div><div class="font-bold text-sm">Online Payment</div>
                <div class="text-xs text-gray-500">UPI / QR Code</div>
              </div>
            </div>
          </div>
        </div>
        <div>
          <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sticky top-20">
            <h3 class="font-black text-gray-800 mb-4">Order Summary</h3>
            <div class="space-y-1 max-h-36 overflow-y-auto mb-3 text-xs text-gray-600">
              \${cart.map(i=>\`<div class="flex justify-between"><span class="truncate mr-2">\${i.name} ×\${i.qty}</span><span class="font-semibold shrink-0">₹\${i.price*i.qty}</span></div>\`).join('')}
            </div>
            <div class="border-t pt-3 space-y-1 text-sm">
              <div class="flex justify-between text-gray-600"><span>Subtotal</span><span>₹\${sub}</span></div>
              <div class="flex justify-between text-gray-600"><span>Delivery</span><span class="\${del===0?'text-emerald-600':''}">\${del===0?'FREE':'₹'+del}</span></div>
              <div class="flex justify-between font-black text-gray-900 text-base border-t pt-2"><span>Grand Total</span><span>₹\${tot}</span></div>
            </div>
            <button id="place-btn" onclick="placeOrder()" class="w-full mt-4 bg-emerald-600 text-white font-black py-3 rounded-xl hover:bg-emerald-700 text-sm">
              📦 Place Order (COD)
            </button>
            <p id="pay-hint" class="text-xs text-center text-gray-400 mt-2">WhatsApp message will open</p>
          </div>
        </div>
      </div>
    </div>
  \`;
  payMode = 'cod';
}

function selectPay(mode) {
  payMode = mode;
  const cod = document.getElementById('opt-cod');
  const online = document.getElementById('opt-online');
  if (mode === 'cod') {
    cod.className    = 'cursor-pointer p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50';
    cod.innerHTML    = '<div class="text-2xl mb-1">💵</div><div class="font-bold text-sm">Cash on Delivery</div><div class="text-xs text-gray-500">Pay when delivered</div><div class="text-xs text-emerald-600 font-bold mt-2">✓ Selected</div>';
    online.className = 'cursor-pointer p-4 rounded-xl border-2 border-gray-200 bg-white';
    online.innerHTML = '<div class="text-2xl mb-1">📱</div><div class="font-bold text-sm">Online Payment</div><div class="text-xs text-gray-500">UPI / QR Code</div>';
    document.getElementById('place-btn').textContent = '📦 Place Order (COD)';
    document.getElementById('pay-hint').textContent  = 'WhatsApp message will open';
  } else {
    online.className = 'cursor-pointer p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50';
    online.innerHTML = '<div class="text-2xl mb-1">📱</div><div class="font-bold text-sm">Online Payment</div><div class="text-xs text-gray-500">UPI / QR Code</div><div class="text-xs text-emerald-600 font-bold mt-2">✓ Selected</div>';
    cod.className    = 'cursor-pointer p-4 rounded-xl border-2 border-gray-200 bg-white';
    cod.innerHTML    = '<div class="text-2xl mb-1">💵</div><div class="font-bold text-sm">Cash on Delivery</div><div class="text-xs text-gray-500">Pay when delivered</div>';
    document.getElementById('place-btn').textContent = '💳 Pay & Place Order';
    document.getElementById('pay-hint').textContent  = 'WhatsApp + UPI QR will open';
  }
}

async function placeOrder() {
  const name  = document.getElementById('co-name')?.value.trim();
  const phone = document.getElementById('co-phone')?.value.trim();
  const addr  = document.getElementById('co-addr')?.value.trim();
  const email = document.getElementById('co-email')?.value.trim();
  let ok = true;
  document.getElementById('e-name').classList.toggle('hidden', !!name);    if (!name)  ok = false;
  document.getElementById('e-phone').classList.toggle('hidden', /^[6-9]\\d{9}$/.test(phone)); if (!/^[6-9]\\d{9}$/.test(phone)) ok = false;
  document.getElementById('e-addr').classList.toggle('hidden', !!addr);    if (!addr)  ok = false;
  if (!ok) return;

  const btn = document.getElementById('place-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full spin mr-2"></span>Placing...';

  const payload = {
    customerName: name, phone, address: addr, email,
    paymentMode: payMode, whatsappSent: true,
    items: cart.map(i => ({ medicineId: i._id, name: i.name, price: i.price, quantity: i.qty }))
  };

  const data = await api('POST', '/orders', payload);

  if (!data.success) {
    toast(data.message || 'Order failed', 'error');
    btn.disabled = false;
    btn.textContent = payMode === 'cod' ? '📦 Place Order (COD)' : '💳 Pay & Place Order';
    return;
  }

  const order = data.data;
  // Open WhatsApp
  const items = cart.map(i => '• ' + i.name + ' x' + i.qty + ' = ₹' + (i.price*i.qty)).join('%0A');
  const msg = '🏥 *New Order - MediCart Pharmacy*%0A%0A👤 *Customer:*%0AName: ' + encodeURIComponent(name) + '%0APhone: ' + phone + '%0AAddress: ' + encodeURIComponent(addr) + (email ? '%0AEmail: ' + email : '') + '%0A%0A💊 *Items:*%0A' + items + '%0A%0A💰 *Total: ₹' + order.total + '*%0A📦 Payment: ' + (payMode==='cod'?'Cash on Delivery':'Online UPI') + '%0A%0APlease confirm! 🙏';
  window.open('https://wa.me/919876543210?text=' + msg, '_blank');

  cart = []; saveCart(); updateBadge();

  if (payMode === 'online') {
    renderQR(order);
  } else {
    toast('Order placed! Check WhatsApp 🎉');
    setTimeout(() => navigate('home'), 1500);
  }
}

function renderQR(order) {
  const app = document.getElementById('app');
  app.innerHTML = \`
    <div class="max-w-md mx-auto px-4 py-10 text-center fade-in">
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div class="text-5xl mb-3">✅</div>
        <h2 class="font-black text-xl text-gray-800 mb-1">Order Confirmed!</h2>
        <p class="text-gray-500 text-sm mb-6">WhatsApp message sent! Complete payment via UPI:</p>
        <div class="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-6 mb-4 mx-auto w-52">
          <div class="text-xs font-bold text-emerald-700 mb-3">UPI QR Code</div>
          <svg viewBox="0 0 120 120" class="w-full" xmlns="http://www.w3.org/2000/svg">
            <rect width="120" height="120" fill="white" rx="4"/>
            <rect x="8" y="8" width="34" height="34" fill="none" stroke="#059669" stroke-width="2.5" rx="3"/>
            <rect x="14" y="14" width="22" height="22" fill="#059669" rx="2"/>
            <rect x="78" y="8" width="34" height="34" fill="none" stroke="#059669" stroke-width="2.5" rx="3"/>
            <rect x="84" y="14" width="22" height="22" fill="#059669" rx="2"/>
            <rect x="8" y="78" width="34" height="34" fill="none" stroke="#059669" stroke-width="2.5" rx="3"/>
            <rect x="14" y="84" width="22" height="22" fill="#059669" rx="2"/>
            <g fill="#059669">
              <rect x="54" y="8" width="6" height="6" rx="1"/><rect x="62" y="8" width="6" height="6" rx="1"/>
              <rect x="54" y="16" width="6" height="6" rx="1"/><rect x="62" y="24" width="6" height="6" rx="1"/>
              <rect x="8" y="54" width="6" height="6" rx="1"/><rect x="16" y="54" width="6" height="6" rx="1"/>
              <rect x="8" y="62" width="6" height="6" rx="1"/><rect x="24" y="62" width="6" height="6" rx="1"/>
              <rect x="54" y="54" width="6" height="6" rx="1"/><rect x="70" y="54" width="6" height="6" rx="1"/>
              <rect x="86" y="54" width="6" height="6" rx="1"/><rect x="54" y="70" width="6" height="6" rx="1"/>
              <rect x="86" y="78" width="6" height="6" rx="1"/><rect x="102" y="78" width="6" height="6" rx="1"/>
              <rect x="70" y="86" width="6" height="6" rx="1"/><rect x="86" y="94" width="6" height="6" rx="1"/>
            </g>
          </svg>
          <div class="text-xs text-emerald-800 font-bold mt-2">medicart@upi</div>
        </div>
        <div class="text-2xl font-black text-emerald-700 mb-2">₹\${order.total}</div>
        <div class="text-xs text-gray-500 mb-6">Scan with GPay, PhonePe, Paytm</div>
        <button onclick="toast('Payment confirmed! Thank you 🎉');navigate('home')" class="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 text-sm">
          ✅ Payment Done — Go to Home
        </button>
      </div>
    </div>
  \`;
}

// ═══════════════════════════════════════════════
// ADMIN PAGE
// ═══════════════════════════════════════════════
async function renderAdmin() {
  if (!token) { renderAdminLogin(); return; }
  // Verify token
  const prof = await api('GET', '/admin/profile');
  if (!prof.success) { token = ''; localStorage.removeItem('mc_token'); renderAdminLogin(); return; }
  renderAdminDash(prof.data);
}

function renderAdminLogin() {
  const app = document.getElementById('app');
  app.innerHTML = \`
    <div class="min-h-screen flex items-center justify-center px-4 fade-in" style="min-height:70vh">
      <div class="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 w-full max-w-sm">
        <div class="text-center mb-6">
          <div class="text-4xl mb-2">🔐</div>
          <h2 class="font-black text-gray-800 text-xl">Admin Login</h2>
          <p class="text-xs text-gray-400 mt-1">Default: admin / admin123</p>
        </div>
        <div class="space-y-3">
          <input id="a-user" type="text" placeholder="Username" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/>
          <input id="a-pass" type="password" placeholder="Password" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" onkeydown="if(event.key==='Enter')doAdminLogin()"/>
          <div id="login-err" class="text-red-500 text-xs hidden">⚠ Invalid credentials</div>
          <button onclick="doAdminLogin()" id="login-btn" class="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 text-sm">Login →</button>
        </div>
      </div>
    </div>
  \`;
}

async function doAdminLogin() {
  const u = document.getElementById('a-user').value;
  const p = document.getElementById('a-pass').value;
  const btn = document.getElementById('login-btn');
  btn.disabled = true; btn.textContent = 'Logging in...';
  const data = await api('POST', '/admin/login', { username: u, password: p });
  if (data.success) {
    saveToken(data.token);
    toast('Welcome, Admin! 👋');
    renderAdmin();
  } else {
    document.getElementById('login-err').classList.remove('hidden');
    btn.disabled = false; btn.textContent = 'Login →';
  }
}

async function renderAdminDash(admin) {
  const app = document.getElementById('app');
  app.innerHTML = \`<div class="flex justify-center py-16"><div class="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full spin"></div></div>\`;

  const [medsRes, statsRes, ordersRes] = await Promise.all([
    api('GET', '/medicines/admin/all'),
    api('GET', '/orders/stats/summary'),
    api('GET', '/orders'),
  ]);
  const meds   = medsRes.data   || [];
  const stats  = statsRes.data  || {};
  const orders = ordersRes.data || [];

  window._adminMeds   = meds;
  window._adminOrders = orders;
  window._adminTab    = window._adminTab || 'medicines';

  app.innerHTML = \`
    <div class="max-w-6xl mx-auto px-4 py-8 fade-in">
      <div class="flex items-center justify-between mb-6">
        <div><h1 class="text-2xl font-black text-gray-800">Admin Dashboard</h1><p class="text-sm text-gray-500">Welcome, \${admin?.username} 👋</p></div>
        <button onclick="doAdminLogout()" class="text-sm text-red-500 border border-red-200 px-4 py-2 rounded-xl font-semibold hover:border-red-400">Logout</button>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        \${[
          [meds.filter(m=>m.isActive).length, 'Medicines', '💊'],
          [stats.totalOrders||0, 'Orders', '📦'],
          [stats.codOrders||0, 'COD Orders', '💵'],
          ['₹'+(stats.totalRevenue||0), 'Revenue', '💰'],
        ].map(([v,l,i])=>\`<div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-center"><div class="text-2xl">\${i}</div><div class="text-2xl font-black text-emerald-700 mt-1">\${v}</div><div class="text-xs text-gray-500 mt-1">\${l}</div></div>\`).join('')}
      </div>
      <div class="flex items-center gap-2 mb-5" id="admin-tabs">
        <button id="tab-meds" onclick="switchAdminTab('medicines')" class="px-5 py-2 rounded-xl font-bold text-sm bg-emerald-600 text-white">💊 Medicines</button>
        <button id="tab-orders" onclick="switchAdminTab('orders')" class="px-5 py-2 rounded-xl font-bold text-sm bg-white border border-gray-200 text-gray-600 hover:border-emerald-300">📦 Orders</button>
        <button id="add-med-btn" onclick="showMedModal(null)" class="ml-auto bg-teal-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-teal-700">+ Add Medicine</button>
      </div>
      <div id="admin-content"></div>
    </div>
    <!-- MODAL -->
    <div id="med-modal" class="fixed inset-0 z-50 bg-black/40 hidden items-center justify-center p-4">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b">
          <h3 id="modal-title" class="font-black text-gray-800 text-lg">Add Medicine</h3>
          <button onclick="closeMedModal()" class="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
        </div>
        <form onsubmit="saveMed(event)" class="p-5 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div class="col-span-2"><label class="block text-xs font-bold text-gray-600 mb-1">Name *</label><input id="f-name" type="text" required class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/></div>
            <div><label class="block text-xs font-bold text-gray-600 mb-1">Price (₹) *</label><input id="f-price" type="number" min="0" required class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/></div>
            <div><label class="block text-xs font-bold text-gray-600 mb-1">Stock</label><input id="f-stock" type="number" min="0" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"/></div>
            <div class="col-span-2"><label class="block text-xs font-bold text-gray-600 mb-1">Category</label>
              <select id="f-cat" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400">
                \${['Pain Relief','Antibiotics','Allergy','Digestive','Vitamins','Diabetes','Cardiac','Cold & Flu','Other'].map(c=>\`<option>\${c}</option>\`).join('')}
              </select>
            </div>
          </div>
          <div><label class="block text-xs font-bold text-gray-600 mb-1">Description</label><textarea id="f-desc" rows="2" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"></textarea></div>
          <input type="hidden" id="f-id"/>
          <div class="flex gap-3 pt-2">
            <button type="submit" id="save-btn" class="flex-1 bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-emerald-700">Save</button>
            <button type="button" onclick="closeMedModal()" class="flex-1 border border-gray-200 text-gray-600 font-bold py-2.5 rounded-xl text-sm">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  \`;
  switchAdminTab(window._adminTab);
}

function switchAdminTab(tab) {
  window._adminTab = tab;
  document.getElementById('tab-meds').className   = 'px-5 py-2 rounded-xl font-bold text-sm ' + (tab==='medicines' ? 'bg-emerald-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-emerald-300');
  document.getElementById('tab-orders').className = 'px-5 py-2 rounded-xl font-bold text-sm ' + (tab==='orders' ? 'bg-emerald-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-emerald-300');
  document.getElementById('add-med-btn').style.display = tab === 'medicines' ? '' : 'none';

  const content = document.getElementById('admin-content');
  if (tab === 'medicines') {
    const meds = window._adminMeds || [];
    content.innerHTML = \`
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-emerald-50 text-emerald-800">
              <tr>\${['','Name','Category','Price','Stock','Status','Actions'].map(h=>\`<th class="text-left px-4 py-3 font-bold text-xs">\${h}</th>\`).join('')}</tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              \${meds.map(m=>\`<tr class="hover:bg-gray-50">
                <td class="px-4 py-3 text-xl">\${EMOJI[m.category]||'💊'}</td>
                <td class="px-4 py-3 font-semibold text-gray-800 max-w-xs truncate">\${m.name}</td>
                <td class="px-4 py-3"><span class="bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-1 rounded-full">\${m.category}</span></td>
                <td class="px-4 py-3 font-bold text-emerald-700">₹\${m.price}</td>
                <td class="px-4 py-3 text-gray-600">\${m.stock}</td>
                <td class="px-4 py-3"><span class="text-xs font-bold px-2 py-1 rounded-full \${m.isActive?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}">\${m.isActive?'Active':'Deleted'}</span></td>
                <td class="px-4 py-3"><div class="flex gap-2">
                  <button onclick='showMedModal(\${JSON.stringify(m).replace(/'/g,"&#39;")})' class="text-xs bg-blue-50 text-blue-600 font-bold px-3 py-1 rounded-lg hover:bg-blue-100">Edit</button>
                  \${m.isActive ? \`<button onclick="deleteMed('\${m._id}')" class="text-xs bg-red-50 text-red-500 font-bold px-3 py-1 rounded-lg hover:bg-red-100">Delete</button>\` : ''}
                </div></td>
              </tr>\`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    \`;
  } else {
    const orders = window._adminOrders || [];
    content.innerHTML = !orders.length
      ? \`<div class="text-center py-12 text-gray-400"><div class="text-4xl mb-2">📦</div><p class="font-semibold">No orders yet</p></div>\`
      : \`<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm">
          <thead class="bg-emerald-50 text-emerald-800"><tr>
            \${['Order ID','Customer','Phone','Items','Total','Payment','Status','Date','Action'].map(h=>\`<th class="text-left px-4 py-3 font-bold text-xs">\${h}</th>\`).join('')}
          </tr></thead>
          <tbody class="divide-y divide-gray-50">
            \${orders.map(o=>\`<tr class="hover:bg-gray-50">
              <td class="px-4 py-3 text-xs text-gray-400 font-mono">#\${o._id.slice(-6)}</td>
              <td class="px-4 py-3 font-semibold text-gray-800">\${o.customerName}</td>
              <td class="px-4 py-3 text-gray-600">\${o.phone}</td>
              <td class="px-4 py-3 text-gray-600">\${o.items?.length} items</td>
              <td class="px-4 py-3 font-bold text-emerald-700">₹\${o.total}</td>
              <td class="px-4 py-3"><span class="text-xs font-bold px-2 py-1 rounded-full \${o.paymentMode==='cod'?'bg-orange-50 text-orange-600':'bg-blue-50 text-blue-600'}">\${o.paymentMode==='cod'?'COD':'Online'}</span></td>
              <td class="px-4 py-3"><span class="text-xs font-bold px-2 py-1 rounded-full \${o.paymentStatus==='Paid'?'bg-green-100 text-green-700':'bg-yellow-100 text-yellow-700'}">\${o.paymentStatus}</span></td>
              <td class="px-4 py-3 text-xs text-gray-400">\${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
              <td class="px-4 py-3">\${o.paymentStatus!=='Paid'?\`<button onclick="markPaid('\${o._id}')" class="text-xs bg-green-50 text-green-600 font-bold px-2 py-1 rounded-lg hover:bg-green-100">Mark Paid</button>\`:''}</td>
            </tr>\`).join('')}
          </tbody>
        </table></div></div>\`;
  }
}

function showMedModal(med) {
  const modal = document.getElementById('med-modal');
  document.getElementById('modal-title').textContent = med ? '✏️ Edit Medicine' : '➕ Add Medicine';
  document.getElementById('f-id').value    = med?._id || '';
  document.getElementById('f-name').value  = med?.name || '';
  document.getElementById('f-price').value = med?.price || '';
  document.getElementById('f-stock').value = med?.stock || '';
  document.getElementById('f-cat').value   = med?.category || 'Pain Relief';
  document.getElementById('f-desc').value  = med?.description || '';
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

function closeMedModal() {
  const modal = document.getElementById('med-modal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

async function saveMed(e) {
  e.preventDefault();
  const id   = document.getElementById('f-id').value;
  const body = {
    name:        document.getElementById('f-name').value,
    price:       document.getElementById('f-price').value,
    stock:       document.getElementById('f-stock').value,
    category:    document.getElementById('f-cat').value,
    description: document.getElementById('f-desc').value,
  };
  const btn = document.getElementById('save-btn');
  btn.disabled = true; btn.textContent = 'Saving...';
  const data = id ? await api('PUT', '/medicines/' + id, body) : await api('POST', '/medicines', body);
  if (data.success) {
    toast(id ? 'Medicine updated!' : 'Medicine added!');
    closeMedModal();
    renderAdmin();
  } else {
    toast(data.message || 'Save failed', 'error');
    btn.disabled = false; btn.textContent = 'Save';
  }
}

async function deleteMed(id) {
  if (!confirm('Delete this medicine?')) return;
  const data = await api('DELETE', '/medicines/' + id);
  if (data.success) { toast('Medicine deleted', 'error'); renderAdmin(); }
  else toast(data.message, 'error');
}

async function markPaid(id) {
  const data = await api('PATCH', '/orders/' + id + '/status', { paymentStatus: 'Paid' });
  if (data.success) { toast('Marked as Paid ✅'); renderAdmin(); }
}

function doAdminLogout() {
  token = ''; localStorage.removeItem('mc_token');
  window._adminTab = 'medicines';
  toast('Logged out 👋');
  renderAdmin();
}

// ═══════════════════════════════════════════════
// BOOT
// ═══════════════════════════════════════════════
updateBadge();
navigate('home');
</script>
</body>
</html>`;

// ─────────────────────────────────────────────
// HTTP SERVER
// ─────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,PATCH,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    });
    return res.end();
  }

  // API routes
  if (parsed.pathname.startsWith('/api/')) {
    return await apiRouter(req, res);
  }

  // All other routes → serve the SPA
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(HTML);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('MediCart Pharmacy Server running!');
  console.log('URL : http://localhost:' + PORT);
  console.log('API : http://localhost:' + PORT + '/api/health');
  console.log('Admin: admin / admin123');
  console.log('');
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error('Port ' + PORT + ' in use. Try: PORT=4001 node medicart-server.js');
  } else {
    console.error('Server error:', e);
  }
});
