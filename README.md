# ReWear v3.0 — Sustainable Fashion Marketplace (Modular Monolith)

**ReWear** is a consumer-to-consumer (C2C) circular pre-owned clothing marketplace built on a **Modular Monolith** architecture with **React + TanStack Query**, **Express + MongoDB**, **Redis Caching**, an **AI "Complete the Outfit" Recommender Module** (ready for `.onnx` CNN drop-in), and full **Jest + Supertest + Vitest/RTL + Postman** test suites.

---

## 1. Architecture & Tech Stack

- **Frontend (`client/` — Deployable to Vercel)**:
  - **React 18 + Vite 5**
  - **TanStack Query (`@tanstack/react-query`)**: Custom hooks (`useProducts`, `useProductDetails`, `useCompleteOutfit`, `useBuyerOrders`, `useSellerDashboard`) and cache-invalidating `useMutation` hooks (`useCreateProduct`, `useUpdateProduct`, `usePatchProduct`, `useDeleteProduct`, `useCreateOrder`).
  - **React Router v6**: Role-Based Protected Routes (`/dashboard`, `/buyer/dashboard`, `/seller/dashboard`, `/checkout`).
  - **Enhanced Marketplace UI**:
    - **"Complete the Outfit" AI Stylist** on Product Detail pages with match percentage badges and 1-click full outfit bundle add-to-bag.
    - **Stock Availability Progress Bars** (`StockBar.jsx`) across inventory and product views.
    - **Circular Eco-Impact Dashboard** (Total Spent, Garments Re-Circulated, $\text{CO}_2$ & Water Conserved).
- **Backend (`server/` — Deployable to Render)**:
  - **Node.js + Express.js Modular Monolith**
  - **MongoDB + Mongoose ODM** (Local MongoDB or **MongoDB Atlas**)
  - **Redis Caching Module (`server/modules/cache/redisCache.js`)**: Supports **Upstash Redis (`rediss://`)** & local Redis with automatic in-memory TTL fallback, cache-aside invalidation on mutations, and verifiable `X-Cache: HIT | MISS` HTTP headers.
  - **AI Outfit Recommender Module (`server/modules/ai/outfitRecommender.js`)**: Modular adapter that runs ONNX CNN inference when `server/modules/ai/models/outfit_cnn.onnx` is present and seamlessly provides a 16-D Style & Color-Harmony Embedding placeholder engine until the CNN is trained.
  - **Advanced Web Security**: `helmet`, strict `CORS` allowlist, `httpOnly` + `sameSite` JWT cookies, `bcryptjs` hashing, NoSQL operator sanitization, XSS sanitization, and RBAC (`Admin`, `Seller`, `Buyer`).
- **Testing Suites**:
  - **Backend API Integration**: **Jest + Supertest** (`server/__tests__/api.integration.test.js`)
  - **Security & Persistence Suite**: `server/test_security_mongo.mjs` (18 security & DB checks)
  - **Frontend Unit & Hook Tests**: **Vitest + React Testing Library** (`client/src/__tests__/rewear.suite.test.jsx`)
  - **Postman Automated Suite**: `ReWear.postman_collection.json`

---

## 2. Pre-Seeded Demo Accounts

| Role | Name | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | ReWear Admin | `admin@rewear.pk` | `demo123` | Global product `PATCH`/`DELETE` moderation & full catalog control |
| **Seller** | Mir | `mir@rewear.pk` | `demo123` | Create/edit/toggle listings, stock bars, revenue & seller orders |
| **Seller 2** | Fatima Zahra | `fatima@rewear.pk` | `demo123` | Multi-seller catalog & ownership boundary verification |
| **Buyer** | Hamza Khan | `hamza@rewear.pk` | `demo123` | Browse, AI Complete-the-Outfit bundle, checkout, eco-impact dashboard |

---

## 3. Running Locally

### Option A: Standard Node + Vite
1. Configure `server/.env` (already pre-configured for local MongoDB; paste your **MongoDB Atlas** `MONGODB_URI` and **Upstash** `REDIS_URL` whenever ready).
2. Start Backend (`http://localhost:5000`):
   ```powershell
   npm.cmd run server
   ```
3. Start Frontend (`http://localhost:5173`):
   ```powershell
   npm.cmd run client
   ```

### Option B: Docker Compose (MongoDB + Redis + API)
```powershell
docker compose up --build
```

---

## 4. Running All Automated Tests

### 1. Backend Jest + Supertest Suite (`PATCH` 200 / 422 `READ_ONLY_FIELD` / 404 / 403, Orders, Redis Cache, AI Outfit API)
```powershell
npm.cmd run test:server
```

### 2. Frontend Vitest + React Testing Library Suite (Dashboards, Form Validation, `useQuery` Success/Error Hooks)
```powershell
npm.cmd run test:client
```

### 3. Security & MongoDB Verification Suite (18 Checks)
```powershell
npm.cmd run test:security
```

### 4. Postman Collection
Import `ReWear.postman_collection.json` into Postman and run the collection via **Collection Runner** against `http://localhost:5000`.

---

## 5. Deploying to Render (Backend) & Vercel (Frontend)

1. **Deploy Backend on Render**:
   - Push repository to GitHub and connect it on Render (**New → Blueprint** using `render.yaml`, or **New → Web Service** with `Root Directory` set to `server`).
   - Set Environment Variables in Render:
     - `MONGODB_URI` → Your MongoDB Atlas `mongodb+srv://...` URI
     - `REDIS_URL` → Your Upstash Redis `rediss://...` URI
     - `JWT_SECRET` → Strong 64-char secret
     - `CLIENT_ORIGIN` → Your Vercel URL (e.g. `https://your-app.vercel.app`)
2. **Deploy Frontend on Vercel**:
   - Update `client/vercel.json` destination domain (`https://rewear-api.onrender.com`) to match your actual Render service URL.
   - Import repo in Vercel with **Root Directory** set to `client` and click **Deploy**.
   - Because `client/vercel.json` proxies `/api/*` to Render on the same domain, `httpOnly` secure session cookies work across all browsers without third-party cookie issues.
