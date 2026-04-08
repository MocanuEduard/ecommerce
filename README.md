# 🛍️ LUXE — Professional E-Commerce Platform

A full-stack, production-ready e-commerce application built with React, Node.js, Express, and PostgreSQL. Features a dark luxury aesthetic, complete shopping flow, Stripe payments, and an admin dashboard.

---

## 🏗️ Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18, Vite, React Router v6   |
| Backend    | Node.js, Express 4                |
| Database   | PostgreSQL 16                     |
| Payments   | Stripe Checkout                   |
| Auth       | JWT (access + refresh tokens)     |
| Storage    | Local filesystem (multer)         |
| Styling    | Pure CSS with CSS Variables       |

---

## 📁 Project Structure

```
ecommerce/
├── database/
│   └── schema.sql          # Full DB schema + seed data
├── backend/
│   ├── src/
│   │   ├── config/db.js    # PostgreSQL pool
│   │   ├── controllers/    # authController, productController, cartController, orderController
│   │   ├── middleware/      # auth.js (JWT, requireAdmin, optionalAuth)
│   │   ├── routes/         # auth, products, cart, orders
│   │   ├── uploads/        # product images (gitignored)
│   │   └── index.js        # Express server entry
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/axios.js    # Axios with auto token refresh
│   │   ├── context/        # AuthContext, CartContext
│   │   ├── components/     # Navbar, Footer, ProductCard
│   │   ├── pages/          # Home, Shop, ProductDetail, Cart, Checkout…
│   │   └── pages/admin/    # Dashboard, Products, Orders
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start (Manual)

### 1. Database

```bash
# Create DB
createdb ecommerce_db

# Run schema (creates tables + seeds admin user + categories)
psql ecommerce_db -f database/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in .env with your values (see below)

npm install
npm run dev     # starts on :5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev     # starts on :5173
```

Open http://localhost:5173

---

## 🔧 Environment Variables (`backend/.env`)

```env
PORT=5000
NODE_ENV=development

# PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/ecommerce_db

# JWT — use strong random strings (min 32 chars)
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=another_super_secret_refresh_key
REFRESH_TOKEN_EXPIRES_IN=7d

# Stripe — get keys from https://dashboard.stripe.com
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...  # from: stripe listen --forward-to localhost:5000/api/orders/webhook

# Frontend URL (for Stripe success/cancel redirect)
FRONTEND_URL=http://localhost:5173
```

### Frontend env (`frontend/.env`)

```env
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

---

## 🐳 Docker (All-in-One)

```bash
# Edit docker-compose.yml to add real Stripe keys, then:
docker compose up --build
```

- Frontend: http://localhost:5173
- API:      http://localhost:5000
- DB:       localhost:5432

---

## 💳 Stripe Setup

1. Create a Stripe account at https://stripe.com
2. Get your test keys from the dashboard
3. For webhooks during development:
   ```bash
   # Install Stripe CLI: https://stripe.com/docs/stripe-cli
   stripe login
   stripe listen --forward-to localhost:5000/api/orders/webhook
   # Copy the webhook secret (whsec_...) into .env
   ```

---

## 🔐 Default Admin Account

| Field    | Value              |
|----------|--------------------|
| Email    | admin@store.com    |
| Password | Admin@123          |

⚠️ **Change this immediately after setup!**

Admin panel: http://localhost:5173/admin

---

## 📡 API Reference

### Auth
| Method | Endpoint                  | Description           |
|--------|---------------------------|-----------------------|
| POST   | /api/auth/register        | Register new user     |
| POST   | /api/auth/login           | Login                 |
| POST   | /api/auth/refresh         | Refresh access token  |
| POST   | /api/auth/logout          | Logout                |
| GET    | /api/auth/me              | Current user          |
| PUT    | /api/auth/profile         | Update name           |
| PUT    | /api/auth/change-password | Change password       |

### Products
| Method | Endpoint                    | Auth     | Description              |
|--------|-----------------------------|----------|--------------------------|
| GET    | /api/products               | Public   | List + filter products   |
| GET    | /api/products/categories    | Public   | All categories           |
| GET    | /api/products/:slug         | Public   | Single product + reviews |
| POST   | /api/products/:slug/reviews | User     | Add review               |
| GET    | /api/products/admin/all     | Admin    | All products (admin)     |
| POST   | /api/products               | Admin    | Create product           |
| PUT    | /api/products/:id           | Admin    | Update product           |
| DELETE | /api/products/:id           | Admin    | Deactivate product       |

### Cart
| Method | Endpoint         | Auth | Description       |
|--------|------------------|------|-------------------|
| GET    | /api/cart        | User | Get user cart     |
| POST   | /api/cart        | User | Add item          |
| PUT    | /api/cart/:id    | User | Update quantity   |
| DELETE | /api/cart/:id    | User | Remove item       |
| DELETE | /api/cart/clear  | User | Clear cart        |

### Orders
| Method | Endpoint                        | Auth  | Description           |
|--------|---------------------------------|-------|-----------------------|
| POST   | /api/orders/checkout            | User  | Create Stripe session |
| POST   | /api/orders/webhook             | —     | Stripe webhook        |
| GET    | /api/orders/my                  | User  | My orders             |
| GET    | /api/orders/:id                 | User  | Order detail          |
| GET    | /api/orders/admin/all           | Admin | All orders            |
| GET    | /api/orders/admin/stats         | Admin | Dashboard stats       |
| PUT    | /api/orders/admin/:id/status    | Admin | Update status         |

---

## ✨ Features

- **Authentication**: JWT access + refresh token rotation, password change, secure logout
- **Products**: Full CRUD, image upload (multi), categories, tags, stock management, reviews & ratings
- **Cart**: Persistent cart for logged-in users, quantity management, stock validation
- **Checkout**: Stripe Checkout integration, automatic tax (19% VAT) and shipping calculation
- **Orders**: Full order lifecycle tracking (pending → confirmed → shipped → delivered)
- **Admin Panel**: Dashboard with revenue chart, product management, order management with status updates
- **Security**: Helmet, CORS, rate limiting, bcrypt password hashing, JWT rotation

---

## 🎨 Design

Dark luxury aesthetic with:
- **Fonts**: Cormorant Garamond (display) + Jost (body)
- **Palette**: Deep obsidian backgrounds with gold accents
- **Animations**: Smooth CSS transitions, hero scroll indicator, product card hover effects
- **Responsive**: Mobile-first, works on all screen sizes
