# 🌾 VilaiPath
### Strengthening Market Linkages & Price Discovery for Farmers

**Helping Farmers Find the Right Market at the Right Price.**

VilaiPath is a farmer-friendly agricultural decision-support web application designed to help farmers identify suitable markets for selling their harvested crops through market price comparison, buyer demand information, and estimated transportation cost analysis.

---

## 📌 Project Overview

Farmers often face difficulties identifying suitable markets after harvesting their crops. Differences in market prices, transportation expenses, and buyer demand can affect their selling decisions.

VilaiPath aims to simplify this process by providing a centralized platform to explore market information and estimate potential returns.

The application combines market information, transportation cost estimation, and market comparison to support informed selling decisions.

## ✨ Key Features

### 1. Farmer Management
- Farmer Registration and Login
- Secure Authentication
- Farmer Profile Management
- Crop Submission Management

### 2. Market Price Information
- Government AGMARKNET API Integration
- Commodity-wise Market Price Retrieval
- State and District-based Market Filtering
- Minimum, Maximum, and Modal Price Information
- Arrival Date and Market Details

### 3. Market Comparison
- Compare available market prices
- Identify suitable selling markets
- Calculate estimated transportation expenses
- Estimate net returns after transportation costs
- Provide market recommendations based on available information

### 4. Transportation Cost Estimation
- Distance-based transportation estimation
- Vehicle-size-based cost calculation
- Loading and additional expense estimation
- Estimated net return calculation

### 5. Crop Management
- Harvested crop details
- Crop submission records
- Crop photo upload and camera access

### 6. Voice Assistance
- Voice input support
- Farmer-friendly interface
- Multilingual interface support

### 7. Village Facilitator Desk
- Assisted farmer lookups
- Facilitator activity records
- Lookup history management

---

## 🏗️ System Architecture

VilaiPath follows a frontend-backend-database architecture.

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Icons | Lucide Icons |
| Animations | Motion |
| Build Tool | Vite |
| Backend | Python, Flask |
| API | Flask REST API |
| Database | MySQL |
| Authentication | scrypt, HMAC-SHA256 |
| External Data Source | Government of India AGMARKNET API |

## 🔄 Application Workflow

1. Farmer registers or logs in.
2. Farmer enters harvested crop information.
3. The application retrieves available market information.
4. Available markets are compared using their price information.
5. Transportation expenses are estimated.
6. Estimated net returns are calculated.
7. Suitable market options are presented to the farmer.

## 🔗 Government Data Integration

**Data Source:** Government of India – Open Government Data Platform

**Dataset:** Current Daily Price of Various Commodities from Various Markets (Mandi)

**Resource ID:** `9ef84268-d588-465a-a308-a864a43d0070`

**API Endpoint:**
`https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`

The backend is designed to retrieve official market information when valid API access and network connectivity are available.

The following fields are used where provided by the source:

- State
- District
- Market
- Commodity
- Variety
- Arrival Date
- Minimum Price
- Maximum Price
- Modal Price

**Data Integrity:** Official government records and academic demonstration data must remain clearly distinguished. No sample prices should be presented as live government market prices.

## 🧮 Transportation & Net Return Calculation

The application estimates the amount remaining after transportation expenses.

**Estimated Net Return = Estimated Gross Crop Value − Estimated Transportation Expenses**

The calculation uses the available market price, crop quantity, transportation distance, vehicle configuration, and applicable additional expenses.

Results are estimates and not guaranteed selling prices.

## 🗄️ Database Design

VilaiPath uses a MySQL relational database.

Main database tables:

| Table | Purpose |
|---|---|
| farmers | Farmer account information |
| crop_submissions | Harvested crop records |
| markets | Market information |
| market_crop_prices | Market price records |
| buyer_demand | Buyer demand information |
| market_distances | Market distance information |
| transport_rate_configs | Transportation rate settings |
| facilitator_logs | Facilitator activity records |
| agmarknet_price_cache | Official market price cache |

## 🔌 REST API Endpoints

### Health & System
- `GET /api/health`

### Farmer Management
- `POST /api/farmers/register`
- `POST /api/farmers/login`
- `GET /api/farmers/profile`
- `PUT /api/farmers/profile`

### Crop Management
- `POST /api/crops`
- `GET /api/crops`
- `GET /api/crops/<id>`

### Market Information
- `GET /api/markets/prices`
- `POST /api/markets/prices`
- `GET /api/markets/agmarknet`
- `GET /api/markets/demand`
- `POST /api/markets/demand`

### Transportation & Comparison
- `POST /api/transport/estimate`
- `GET /api/markets/compare`
- `POST /api/markets/recommend`

### Facilitator
- `GET /api/facilitator/logs`
- `POST /api/facilitator/logs`

## 🛠️ Technology Stack

**Frontend**
- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- Lucide Icons
- Motion

**Backend**
- Python 3.11+
- Flask
- Flask-CORS
- Gunicorn

**Database**
- MySQL

**Security**
- scrypt password hashing
- HMAC-SHA256 Bearer token authentication
- Environment-based API key management

## 📁 Project Structure

```text
VilaiPath/
│
├── backend/
│   ├── app.py
│   ├── wsgi.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── database/
│       └── schema.sql
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── ...
│
├── public/
├── .env.example
├── .gitignore
├── package.json
├── vite.config.ts
└── README.md
```

*The structure above is illustrative; actual folders may differ depending on the current implementation.*

## ⚙️ Installation & Setup

### Prerequisites

- Python 3.11 or later
- Node.js and npm
- MySQL Server
- Government API key (for official AGMARKNET access)

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd VilaiPath
```

### 2. Backend Setup

```bash
python -m venv .venv
```

Activate the virtual environment.

**Windows:**
```bash
.venv\Scripts\activate
```

**Linux / macOS:**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r backend/requirements.txt
```

### 3. Environment Configuration

Create a `.env` file using `.env.example`.

Configure the required environment variables:

```env
DB_ENGINE=mysql
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=vilaipath_db

FLASK_PORT=5000

CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

DATA_GOV_API_KEY=your_api_key
AGMARKNET_RESOURCE_ID=9ef84268-d588-465a-a308-a864a43d0070
AGMARKNET_CACHE_TTL_SECONDS=21600
```

Never commit `.env` files or API secrets to GitHub.

### 4. Database Setup

```bash
mysql -u root -p < backend/database/schema.sql
```

### 5. Run Flask Backend

```bash
python -m backend.app
```

Backend runs at:

`http://localhost:5000`

### 6. Run Frontend

```bash
npm install
npm run dev
```

### 7. Build for Production

```bash
npm run lint
npm run build
```

## 🔐 Security & Data Integrity

- Passwords are protected using scrypt hashing.
- Authentication uses HMAC-SHA256 Bearer tokens.
- API credentials are stored in backend environment variables.
- Protected endpoints require authentication.
- Government market data is distinguished from demonstration data.
- Unavailable government data must never be replaced with fabricated live prices.

## 🚀 Future Enhancements

- Improved regional market coverage
- Advanced market trend analysis
- Enhanced multilingual voice assistance
- Better transportation estimation
- Additional farmer-friendly accessibility features

## ⚠️ Important Disclaimer

VilaiPath is an academic market information and price-discovery support project.

It does not directly purchase or sell agricultural products and does not guarantee buyer availability or selling prices.

Official government market prices are displayed only when successfully retrieved from the authorized data source.

Any demonstration or sample records must be explicitly labelled as sample data and must not be represented as live market information.

Transportation costs and net return values are estimates.

## 🎓 Project Information

**Project Name:** VilaiPath

**Official Title:** Strengthening Market Linkages & Price Discovery for Farmers

**Domain:** Agriculture Technology

**Category:** Web Application / Decision Support System

---

**VilaiPath – Helping Farmers Find the Right Market at the Right Price.** 🌱
