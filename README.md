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

**Important Scope Notice:** VilaiPath is strictly a market information and price-discovery aid. It does **not** directly buy or sell crops, and all displayed prices, buyer figures, and logistics rates in this frontend build are **sample/demo data** for demonstration purposes—not real-time live mandi prices.

---

## Implemented Pages & Features

1. **Home Page**
   - Clean 3-zone navigation bar with VilaiPath logo and mobile navigation drawer
   - Hero section featuring the project title, tagline, and harvest visual
   - Short project objective overview
   - Key features grid and 4-step workflow explanation
   - **Three Farmer Access Methods**:
     - *Smartphone Users*: Mobile-friendly responsive web interface
     - *Basic Phone Users*: Planned IVR voice call support (future phase preview)
     - *Farmers Needing Assistance*: Dedicated Village Facilitator Portal
2. **Farmer Dashboard**
   - Editable farmer profile card (sample farmer record)
   - Active harvested crop preview card
   - Market price overview, buyer demand overview, and transportation cost overview
   - Top 3 recommended markets summary
3. **Crop Details Form**
   - Validated inputs for Crop Name (with custom crop option), Variety, Harvest Quantity (`kg` / `quintal`), Farmer Location, Harvest Date, and Notes
   - Quick sample harvest presets (Paddy, Tomato, Turmeric)
   - Local browser image upload with live preview and file validation
   - Browser Web Speech API voice input option (where supported by the browser)
4. **Market Comparison**
   - Adjustable transport vehicle selector and optional custom ₹/km rate override
   - Live search, demand filter (`All`, `High`, `Steady`, `Moderate`), max distance filter, and sorting
   - Visual comparison bar charts (Net Return vs. Transport Cost, and Sample Rate ₹/kg)
   - Full comparison table on desktop and responsive cards on mobile
5. **Market Recommendation**
   - Transparent scoring breakdown (net return after transport, buyer demand strength, haul proximity)
   - Plain-language reasons and trade-off notes for top recommended markets
   - Interactive 2–3 market side-by-side comparison matrix
6. **Village Facilitator Portal**
   - Assisted farmer lookup form with instant recommendation preview
   - Printable farmer guidance slip (`window.print()`)
   - Regional language switcher (`English`, `தமிழ்`, `हिन्दी`, `తెలుగు`, `ಕನ್ನಡ`) and browser Text-to-Speech readout (`window.speechSynthesis`)

---

## Technology Stack & Future Integration Readiness

- **Frontend (Implemented):** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Motion
- **Backend Readiness (Planned):** Clean typed API contract in `src/services/apiContract.ts` ready for future **Python Flask** REST endpoints (`/api/crops`, `/api/markets/compare`, `/api/markets/recommend`, `/api/facilitator/logs`)
- **Database Readiness (Planned):** Reference **MySQL** relational schema provided in `database/schema.sql`

> **Note:** Live market feeds, IVR telephony, Python Flask backend execution, and MySQL database persistence are **not** active in this frontend demonstration.

---

## Setup & Run Instructions

### Prerequisites
- Node.js 18+ and npm

### Local Development
```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on port 3000)
npm run dev

# 3. Type-check and build for production
npm run lint
npm run build
```

---

## Project Structure

```text
├── database/
│   └── schema.sql                # Reference MySQL schema for future integration
├── src/
│   ├── assets/images/            # Generated agricultural photography assets
│   ├── components/               # Reusable UI components (Navbar, UtilityBar, Footer, etc.)
│   ├── data/
│   │   └── sampleMarkets.ts      # Clearly labelled sample/demo market dataset
│   ├── i18n/
│   │   └── translations.ts       # Regional language dictionary (EN, TA, HI, TE, KN)
│   ├── pages/                    # Home, Dashboard, CropDetails, Comparison, Recommendation, Facilitator
│   ├── services/
│   │   ├── apiContract.ts        # Future Flask API integration contract
│   │   └── marketEngine.ts       # Transport cost & explainable recommendation engine
│   ├── types/
│   │   └── vilaipath.ts          # TypeScript interfaces
│   ├── App.tsx                   # Root navigation and shared harvest state
│   ├── index.css                 # Tailwind CSS configuration and typography rules
│   └── main.tsx                  # React entry point
├── index.html
├── metadata.json
└── package.json
```
