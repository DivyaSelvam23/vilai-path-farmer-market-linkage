# VilaiPath

**Official Project Title:** Strengthening Market Linkages & Price Discovery for Farmers  
**Tagline:** *Helping Farmers Find the Right Market at the Right Price.*

---

## Project Objective

VilaiPath is a farmer-friendly agricultural decision-support web application designed to help farmers who have already harvested their crops evaluate suitable selling markets by comparing:

- Available crop market prices *(clearly labelled sample/demo data)*
- Buyer demand levels and active sample buyer counts
- Estimated transportation & loading expenses based on distance and vehicle size
- Estimated net amount remaining after transportation expenses

**Important Scope Notice:** VilaiPath is strictly a market information and price-discovery aid. It does **not** directly buy or sell crops, and all market prices, buyer counts, and logistics figures seeded in the database are **sample/demo data** for demonstration purposes—not real-time live mandi prices.

---

## Architecture Overview

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Motion
- **Backend (`backend/`):** Python 3.11+, Flask REST API, Flask-CORS, scrypt authentication & HMAC-SHA256 Bearer tokens
- **Database (`backend/database/schema.sql`):** MySQL relational database (`farmers`, `crop_submissions`, `markets`, `market_crop_prices`, `buyer_demand`, `market_distances`, `transport_rate_configs`, `facilitator_logs`, plus a separate `agmarknet_price_cache` table strictly marked `is_sample_data = FALSE`)

### Implemented REST API Endpoints

- `GET /api/health` — Backend & MySQL database connectivity check
- **Farmer Management:**
  - `POST /api/farmers/register` — Register a farmer account (scrypt password hashing)
  - `POST /api/farmers/login` — Sign in and obtain a Bearer token
  - `GET /api/farmers/profile` · `PUT /api/farmers/profile` — Protected profile read/update
- **Crop Management:**
  - `POST /api/crops` — Save harvested crop details
  - `GET /api/crops` · `GET /api/crops/<id>` — Retrieve crop submissions
- **Market Prices & Buyer Demand:**
  - `GET /api/markets/prices` · `POST /api/markets/prices` — Retrieve/store sample crop prices
  - `GET /api/markets/agmarknet` — Fetch official AGMARKNET (`data.gov.in`) daily mandi prices when `DATA_GOV_API_KEY` is configured
  - `GET /api/markets/demand` · `POST /api/markets/demand` — Retrieve/store buyer demand per crop
- **Transport, Comparison & Recommendations:**
  - `POST /api/transport/estimate` — Calculate haulage, loading/toll fees, and net return
  - `GET /api/markets/compare` — Compare sample markets by crop, quantity, origin, and vehicle
  - `POST /api/markets/recommend` — Rank markets with plain-language explanations
- **Village Facilitator Desk:**
  - `GET /api/facilitator/logs` · `POST /api/facilitator/logs` — Persist and list assisted farmer lookups

---

## Setup & Run Instructions

### 1. MySQL Database Setup
```bash
# Execute the MySQL schema (optional; backend/app.py also creates tables & seeds sample data on boot)
mysql -u root -p < backend/database/schema.sql
```

Configure environment variables in a local `.env` file (copied from `.env.example`, never committed):
```env
DB_ENGINE=mysql
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=vilaipath_db
FLASK_PORT=5000
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
# Optional official AGMARKNET Open Government Data key (server-side only):
DATA_GOV_API_KEY=
AGMARKNET_RESOURCE_ID=9ef84268-d588-465a-a308-a864a43d0070
AGMARKNET_CACHE_TTL_SECONDS=21600
```

### 2. Python Flask Backend
```bash
# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install backend dependencies (includes gunicorn for production)
pip install -r backend/requirements.txt

# Start the Flask development server (http://localhost:5000)
python -m backend.app

# Or serve in production via Gunicorn WSGI (or build backend/Dockerfile)
gunicorn --bind 0.0.0.0:5000 --workers 2 --threads 4 backend.wsgi:app
```

### 3. React Frontend
```bash
# Install frontend dependencies
npm install

# Start the Vite dev server (http://localhost:3000, proxies /api -> http://127.0.0.1:5000)
npm run dev

# Type-check and build for production
npm run lint
npm run build
```

> If the Flask server is not running when previewing the frontend, the UI automatically displays a clear offline notice and falls back to clearly labelled sample/demo data.

### 4. Backend Verification Tests
```bash
python3 -m unittest backend/tests/test_backend.py -v
```
