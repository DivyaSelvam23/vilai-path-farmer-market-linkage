from datetime import datetime
from backend.config import Config
from backend.database.db import ensure_mysql_database_exists, get_db

def _normalize_legacy_arrival_date(raw_value: str) -> str:
    text = str(raw_value or "").strip()
    if not text:
        return "1970-01-01"
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            return datetime.strptime(text[:10], fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return "1970-01-01"

SAMPLE_MARKETS_SEED = [
    (
        "mkt-orathanadu-local",
        "Orathanadu Local Agri Yard (Sample)",
        "Thanjavur",
        "Regulated APMC Mandi",
        "06:30 AM – 02:00 PM",
        "Within 48 hours (Sample)",
        450.0,
        1,
    ),
    (
        "mkt-kumbakonam-coop",
        "Kumbakonam Grain & Produce Co-op (Sample)",
        "Thanjavur",
        "Farmers Cooperative",
        "07:00 AM – 04:00 PM",
        "Same-day digital slip (Sample)",
        550.0,
        1,
    ),
    (
        "mkt-trichy-gandhi",
        "Tiruchirappalli Gandhi Wholesale Hub (Sample)",
        "Tiruchirappalli",
        "Wholesale Hub",
        "05:00 AM – 03:00 PM",
        "Same-day settlement (Sample)",
        700.0,
        1,
    ),
    (
        "mkt-erode-spice",
        "Erode Spice & Regulated Mandi (Sample)",
        "Erode",
        "Regulated APMC Mandi",
        "08:00 AM – 05:00 PM",
        "24-hour bank transfer (Sample)",
        750.0,
        1,
    ),
    (
        "mkt-salem-uzhavarsandai",
        "Salem Regional Produce Exchange (Sample)",
        "Salem",
        "Wholesale Hub",
        "05:30 AM – 02:30 PM",
        "Same-day settlement (Sample)",
        650.0,
        1,
    ),
    (
        "mkt-madurai-central",
        "Madurai Mattuthavani Agri Complex (Sample)",
        "Madurai",
        "Direct Processing Buyer",
        "05:00 AM – 04:00 PM",
        "24-hour settlement (Sample)",
        800.0,
        1,
    ),
]

SAMPLE_PRICES_SEED: dict[str, dict[str, float]] = {
    "mkt-orathanadu-local": {
        "Paddy": 22.8,
        "Tomato": 21.0,
        "Turmeric": 112.0,
        "Red Onion": 31.5,
        "Groundnut": 64.0,
        "Maize": 20.5,
        "Banana": 24.0,
    },
    "mkt-kumbakonam-coop": {
        "Paddy": 24.6,
        "Tomato": 23.5,
        "Turmeric": 118.0,
        "Red Onion": 34.0,
        "Groundnut": 68.5,
        "Maize": 22.0,
        "Banana": 28.0,
    },
    "mkt-trichy-gandhi": {
        "Paddy": 25.4,
        "Tomato": 28.5,
        "Turmeric": 120.0,
        "Red Onion": 38.0,
        "Groundnut": 69.0,
        "Maize": 23.4,
        "Banana": 31.5,
    },
    "mkt-erode-spice": {
        "Paddy": 24.9,
        "Tomato": 27.0,
        "Turmeric": 136.0,
        "Red Onion": 37.5,
        "Groundnut": 73.0,
        "Maize": 23.8,
        "Banana": 27.5,
    },
    "mkt-salem-uzhavarsandai": {
        "Paddy": 24.2,
        "Tomato": 31.0,
        "Turmeric": 128.5,
        "Red Onion": 36.5,
        "Groundnut": 71.0,
        "Maize": 24.2,
        "Banana": 29.0,
    },
    "mkt-madurai-central": {
        "Paddy": 26.1,
        "Tomato": 29.5,
        "Turmeric": 122.0,
        "Red Onion": 40.5,
        "Groundnut": 70.5,
        "Maize": 22.9,
        "Banana": 33.0,
    },
}

SAMPLE_DEMAND_SEED = [
    (
        "mkt-orathanadu-local",
        "Moderate",
        6,
        "Local mill agents purchasing standard lots; slower off-take above 30 quintals.",
    ),
    (
        "mkt-kumbakonam-coop",
        "High",
        14,
        "Active cooperative procurement for cleaned, dry grain lots and grade-A bunches.",
    ),
    (
        "mkt-trichy-gandhi",
        "High",
        22,
        "Strong urban wholesale demand for vegetables, onions, and fine paddy varieties.",
    ),
    (
        "mkt-erode-spice",
        "High",
        27,
        "Regional turmeric & oilseed hub with competitive sample bidding from spice processors.",
    ),
    (
        "mkt-salem-uzhavarsandai",
        "Steady",
        16,
        "Steady buyer turnout for fresh tomato crates and cured turmeric lots.",
    ),
    (
        "mkt-madurai-central",
        "High",
        19,
        "High retail & wholesale absorption across southern districts; higher haulage cost from Delta.",
    ),
]

SAMPLE_DISTANCES_SEED: dict[str, dict[str, int]] = {
    "mkt-orathanadu-local": {
        "Thanjavur": 18,
        "Kumbakonam": 42,
        "Tiruchirappalli": 68,
        "Erode": 195,
        "Salem": 175,
        "Coimbatore": 245,
        "Madurai": 162,
        "Pollachi": 260,
    },
    "mkt-kumbakonam-coop": {
        "Thanjavur": 39,
        "Kumbakonam": 10,
        "Tiruchirappalli": 92,
        "Erode": 208,
        "Salem": 184,
        "Coimbatore": 258,
        "Madurai": 196,
        "Pollachi": 278,
    },
    "mkt-trichy-gandhi": {
        "Thanjavur": 58,
        "Kumbakonam": 94,
        "Tiruchirappalli": 12,
        "Erode": 144,
        "Salem": 136,
        "Coimbatore": 208,
        "Madurai": 132,
        "Pollachi": 224,
    },
    "mkt-erode-spice": {
        "Thanjavur": 192,
        "Kumbakonam": 210,
        "Tiruchirappalli": 142,
        "Erode": 14,
        "Salem": 62,
        "Coimbatore": 98,
        "Madurai": 195,
        "Pollachi": 112,
    },
    "mkt-salem-uzhavarsandai": {
        "Thanjavur": 178,
        "Kumbakonam": 185,
        "Tiruchirappalli": 136,
        "Erode": 64,
        "Salem": 11,
        "Coimbatore": 158,
        "Madurai": 224,
        "Pollachi": 168,
    },
    "mkt-madurai-central": {
        "Thanjavur": 164,
        "Kumbakonam": 196,
        "Tiruchirappalli": 132,
        "Erode": 194,
        "Salem": 226,
        "Coimbatore": 212,
        "Madurai": 12,
        "Pollachi": 175,
    },
}

TRANSPORT_RATES_SEED = [
    (
        "tractor-trailer",
        "Shared Tractor / Mini Carrier",
        22.0,
        3000,
        "Best for short local runs under 50 km",
    ),
    (
        "mini-truck",
        "Mini Truck (1.5–3 Ton)",
        28.0,
        3500,
        "Balanced cost for regional mandis",
    ),
    (
        "tempo",
        "Heavy Tempo / Lorry (5 Ton)",
        36.0,
        6000,
        "Suitable for large bulk harvests & long hauls",
    ),
]


def _create_sqlite_tables(db) -> None:
    statements = [
        """
        CREATE TABLE IF NOT EXISTS farmers (
          farmer_id INTEGER PRIMARY KEY AUTOINCREMENT,
          full_name TEXT NOT NULL,
          phone_number TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          village TEXT NOT NULL,
          district TEXT NOT NULL,
          state TEXT NOT NULL DEFAULT 'Tamil Nadu',
          farm_size_acres REAL NOT NULL DEFAULT 2.50,
          preferred_language TEXT NOT NULL DEFAULT 'en',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS crop_submissions (
          submission_id INTEGER PRIMARY KEY AUTOINCREMENT,
          farmer_id INTEGER NULL,
          crop_name TEXT NOT NULL,
          variety TEXT DEFAULT '',
          quantity REAL NOT NULL,
          unit TEXT NOT NULL DEFAULT 'kg',
          quantity_kg REAL NOT NULL,
          farmer_location TEXT NOT NULL,
          harvest_date TEXT NOT NULL,
          photo_name TEXT DEFAULT '',
          photo_data TEXT,
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (farmer_id) REFERENCES farmers(farmer_id) ON DELETE SET NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS markets (
          market_id TEXT PRIMARY KEY,
          market_name TEXT NOT NULL,
          district TEXT NOT NULL,
          market_type TEXT NOT NULL,
          operating_hours TEXT NOT NULL,
          payment_cycle TEXT NOT NULL,
          base_loading_fee_inr REAL NOT NULL DEFAULT 500.00,
          is_sample_data INTEGER NOT NULL DEFAULT 1
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS market_crop_prices (
          price_id INTEGER PRIMARY KEY AUTOINCREMENT,
          market_id TEXT NOT NULL,
          crop_name TEXT NOT NULL,
          sample_price_per_kg_inr REAL NOT NULL,
          is_sample_data INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (market_id, crop_name),
          FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS buyer_demand (
          demand_id INTEGER PRIMARY KEY AUTOINCREMENT,
          market_id TEXT NOT NULL,
          crop_name TEXT NOT NULL,
          demand_level TEXT NOT NULL,
          active_sample_buyers INTEGER NOT NULL DEFAULT 0,
          buyer_notes TEXT,
          is_sample_data INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (market_id, crop_name),
          FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS market_distances (
          distance_id INTEGER PRIMARY KEY AUTOINCREMENT,
          market_id TEXT NOT NULL,
          origin_location TEXT NOT NULL,
          distance_km INTEGER NOT NULL,
          UNIQUE (market_id, origin_location),
          FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS transport_rate_configs (
          vehicle_type TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          rate_per_km_inr REAL NOT NULL,
          max_capacity_kg INTEGER NOT NULL,
          description TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS facilitator_logs (
          log_id INTEGER PRIMARY KEY AUTOINCREMENT,
          farmer_name TEXT NOT NULL,
          village TEXT NOT NULL,
          crop_name TEXT NOT NULL,
          quantity_kg REAL NOT NULL,
          recommended_market TEXT NOT NULL,
          estimated_net_inr REAL NOT NULL,
          assisted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS agmarknet_price_cache (
          cache_id INTEGER PRIMARY KEY AUTOINCREMENT,
          market_name TEXT NOT NULL,
          district TEXT NOT NULL,
          state TEXT NOT NULL DEFAULT 'Tamil Nadu',
          crop_name TEXT NOT NULL,
          commodity TEXT NOT NULL,
          variety TEXT NOT NULL DEFAULT '',
          grade TEXT NOT NULL DEFAULT '',
          min_price_quintal_inr REAL NOT NULL,
          max_price_quintal_inr REAL NOT NULL,
          modal_price_quintal_inr REAL NOT NULL,
          modal_price_per_kg_inr REAL NOT NULL,
          arrival_date TEXT NOT NULL,
          source_name TEXT NOT NULL DEFAULT 'AGMARKNET (data.gov.in)',
          record_status TEXT NOT NULL DEFAULT 'LIVE',
          is_sample_data INTEGER NOT NULL DEFAULT 0,
          fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (state, district, market_name, commodity, variety, arrival_date)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS agmarknet_sync_status (
          sync_id INTEGER PRIMARY KEY AUTOINCREMENT,
          scope_key TEXT NOT NULL UNIQUE,
          commodity TEXT NOT NULL DEFAULT '',
          state TEXT NOT NULL DEFAULT '',
          last_synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          records_fetched INTEGER NOT NULL DEFAULT 0,
          records_stored INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'OK',
          error_message TEXT NOT NULL DEFAULT ''
        )
        """,
        "CREATE INDEX IF NOT EXISTS idx_agmarknet_commodity_state_date ON agmarknet_price_cache (commodity, state, arrival_date)",
        "CREATE INDEX IF NOT EXISTS idx_agmarknet_crop_state_date ON agmarknet_price_cache (crop_name, state, arrival_date)",
        "CREATE INDEX IF NOT EXISTS idx_agmarknet_date ON agmarknet_price_cache (arrival_date)",
    ]
    for stmt in statements:
        db.execute(stmt)


def _create_mysql_tables(db) -> None:
    statements = [
        """
        CREATE TABLE IF NOT EXISTS farmers (
          farmer_id INT AUTO_INCREMENT PRIMARY KEY,
          full_name VARCHAR(120) NOT NULL,
          phone_number VARCHAR(20) NOT NULL UNIQUE,
          password_hash VARCHAR(255) NOT NULL,
          village VARCHAR(100) NOT NULL,
          district VARCHAR(100) NOT NULL,
          state VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
          farm_size_acres DECIMAL(6, 2) NOT NULL DEFAULT 2.50,
          preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS crop_submissions (
          submission_id INT AUTO_INCREMENT PRIMARY KEY,
          farmer_id INT NULL,
          crop_name VARCHAR(80) NOT NULL,
          variety VARCHAR(80) DEFAULT '',
          quantity DECIMAL(10, 2) NOT NULL,
          unit ENUM('kg', 'quintal') NOT NULL DEFAULT 'kg',
          quantity_kg DECIMAL(10, 2) NOT NULL,
          farmer_location VARCHAR(120) NOT NULL,
          harvest_date DATE NOT NULL,
          photo_name VARCHAR(255) DEFAULT '',
          photo_data MEDIUMTEXT,
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (farmer_id) REFERENCES farmers(farmer_id) ON DELETE SET NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS markets (
          market_id VARCHAR(64) PRIMARY KEY,
          market_name VARCHAR(150) NOT NULL,
          district VARCHAR(100) NOT NULL,
          market_type VARCHAR(80) NOT NULL,
          operating_hours VARCHAR(80) NOT NULL,
          payment_cycle VARCHAR(100) NOT NULL,
          base_loading_fee_inr DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
          is_sample_data BOOLEAN NOT NULL DEFAULT TRUE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS market_crop_prices (
          price_id INT AUTO_INCREMENT PRIMARY KEY,
          market_id VARCHAR(64) NOT NULL,
          crop_name VARCHAR(80) NOT NULL,
          sample_price_per_kg_inr DECIMAL(10, 2) NOT NULL,
          is_sample_data BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY uq_market_crop (market_id, crop_name),
          FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS buyer_demand (
          demand_id INT AUTO_INCREMENT PRIMARY KEY,
          market_id VARCHAR(64) NOT NULL,
          crop_name VARCHAR(80) NOT NULL,
          demand_level ENUM('High', 'Steady', 'Moderate') NOT NULL,
          active_sample_buyers INT NOT NULL DEFAULT 0,
          buyer_notes TEXT,
          is_sample_data BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY uq_demand_market_crop (market_id, crop_name),
          FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS market_distances (
          distance_id INT AUTO_INCREMENT PRIMARY KEY,
          market_id VARCHAR(64) NOT NULL,
          origin_location VARCHAR(100) NOT NULL,
          distance_km INT NOT NULL,
          UNIQUE KEY uq_market_origin (market_id, origin_location),
          FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS transport_rate_configs (
          vehicle_type VARCHAR(40) PRIMARY KEY,
          label VARCHAR(100) NOT NULL,
          rate_per_km_inr DECIMAL(8, 2) NOT NULL,
          max_capacity_kg INT NOT NULL,
          description VARCHAR(255) NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS facilitator_logs (
          log_id INT AUTO_INCREMENT PRIMARY KEY,
          farmer_name VARCHAR(120) NOT NULL,
          village VARCHAR(100) NOT NULL,
          crop_name VARCHAR(80) NOT NULL,
          quantity_kg DECIMAL(10, 2) NOT NULL,
          recommended_market VARCHAR(150) NOT NULL,
          estimated_net_inr DECIMAL(12, 2) NOT NULL,
          assisted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS agmarknet_price_cache (
          cache_id INT AUTO_INCREMENT PRIMARY KEY,
          market_name VARCHAR(150) NOT NULL,
          district VARCHAR(100) NOT NULL,
          state VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
          crop_name VARCHAR(80) NOT NULL,
          commodity VARCHAR(120) NOT NULL,
          variety VARCHAR(80) NOT NULL DEFAULT '',
          grade VARCHAR(80) NOT NULL DEFAULT '',
          min_price_quintal_inr DECIMAL(10, 2) NOT NULL,
          max_price_quintal_inr DECIMAL(10, 2) NOT NULL,
          modal_price_quintal_inr DECIMAL(10, 2) NOT NULL,
          modal_price_per_kg_inr DECIMAL(10, 2) NOT NULL,
          arrival_date DATE NOT NULL,
          source_name VARCHAR(80) NOT NULL DEFAULT 'AGMARKNET (data.gov.in)',
          record_status VARCHAR(20) NOT NULL DEFAULT 'LIVE',
          is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
          fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_agmarknet_history (state, district, market_name, commodity, variety, arrival_date),
          INDEX idx_agmarknet_commodity_state_date (commodity, state, arrival_date),
          INDEX idx_agmarknet_crop_state_date (crop_name, state, arrival_date),
          INDEX idx_agmarknet_date (arrival_date)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS agmarknet_sync_status (
          sync_id INT AUTO_INCREMENT PRIMARY KEY,
          scope_key VARCHAR(160) NOT NULL UNIQUE,
          commodity VARCHAR(120) NOT NULL DEFAULT '',
          state VARCHAR(80) NOT NULL DEFAULT '',
          last_synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          records_fetched INT NOT NULL DEFAULT 0,
          records_stored INT NOT NULL DEFAULT 0,
          status VARCHAR(40) NOT NULL DEFAULT 'OK',
          error_message VARCHAR(255) NOT NULL DEFAULT ''
        )
        """,
    ]
    for stmt in statements:
        db.execute(stmt)


def migrate_agmarknet_schema(db) -> None:
    """Safely migrate legacy agmarknet_price_cache tables without losing historical rows."""
    if Config.DB_ENGINE == "sqlite":
        cols = db.fetch_all("PRAGMA table_info(agmarknet_price_cache)")
        col_names = {str(c.get("name") or "") for c in cols}
        needs_rebuild = "grade" not in col_names or "record_status" not in col_names
        if not needs_rebuild:
            idx_rows = db.fetch_all("PRAGMA index_list(agmarknet_price_cache)")
            has_commodity_unique = False
            for idx in idx_rows:
                idx_name = str(idx.get("name") or "")
                if not idx.get("unique") or not idx_name:
                    continue
                idx_cols = {
                    str(ic.get("name") or "")
                    for ic in db.fetch_all(f"PRAGMA index_info('{idx_name}')")
                }
                if {"state", "district", "market_name", "commodity", "variety", "arrival_date"} <= idx_cols:
                    has_commodity_unique = True
            needs_rebuild = not has_commodity_unique

        if needs_rebuild:
            existing_rows = db.fetch_all("SELECT * FROM agmarknet_price_cache")
            db.execute("ALTER TABLE agmarknet_price_cache RENAME TO agmarknet_price_cache_legacy")
            db.execute(
                """
                CREATE TABLE agmarknet_price_cache (
                  cache_id INTEGER PRIMARY KEY AUTOINCREMENT,
                  market_name TEXT NOT NULL,
                  district TEXT NOT NULL,
                  state TEXT NOT NULL DEFAULT 'Tamil Nadu',
                  crop_name TEXT NOT NULL,
                  commodity TEXT NOT NULL,
                  variety TEXT NOT NULL DEFAULT '',
                  grade TEXT NOT NULL DEFAULT '',
                  min_price_quintal_inr REAL NOT NULL,
                  max_price_quintal_inr REAL NOT NULL,
                  modal_price_quintal_inr REAL NOT NULL,
                  modal_price_per_kg_inr REAL NOT NULL,
                  arrival_date TEXT NOT NULL,
                  source_name TEXT NOT NULL DEFAULT 'AGMARKNET (data.gov.in)',
                  record_status TEXT NOT NULL DEFAULT 'LIVE',
                  is_sample_data INTEGER NOT NULL DEFAULT 0,
                  fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                  UNIQUE (state, district, market_name, commodity, variety, arrival_date)
                )
                """
            )
            for row in existing_rows:
                iso_date = _normalize_legacy_arrival_date(str(row.get("arrival_date") or ""))
                db.execute(
                    """
                    INSERT OR IGNORE INTO agmarknet_price_cache
                    (market_name, district, state, crop_name, commodity, variety, grade,
                     min_price_quintal_inr, max_price_quintal_inr,
                     modal_price_quintal_inr, modal_price_per_kg_inr,
                     arrival_date, source_name, record_status, is_sample_data, fetched_at, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        row["market_name"],
                        row["district"],
                        row["state"],
                        row["crop_name"],
                        row["commodity"],
                        row.get("variety") or "",
                        row.get("grade") or "",
                        float(row["min_price_quintal_inr"]),
                        float(row["max_price_quintal_inr"]),
                        float(row["modal_price_quintal_inr"]),
                        float(row["modal_price_per_kg_inr"]),
                        iso_date,
                        row.get("source_name") or "AGMARKNET (data.gov.in)",
                        row.get("record_status") or "LIVE",
                        int(row.get("is_sample_data") or 0),
                        row.get("fetched_at"),
                        row.get("created_at") or row.get("fetched_at"),
                    ),
                )
            db.execute("DROP TABLE agmarknet_price_cache_legacy")
            db.execute("CREATE INDEX IF NOT EXISTS idx_agmarknet_commodity_state_date ON agmarknet_price_cache (commodity, state, arrival_date)")
            db.execute("CREATE INDEX IF NOT EXISTS idx_agmarknet_crop_state_date ON agmarknet_price_cache (crop_name, state, arrival_date)")
            db.execute("CREATE INDEX IF NOT EXISTS idx_agmarknet_date ON agmarknet_price_cache (arrival_date)")
        return

    # MySQL incremental migration for pre-existing tables
    cols = db.fetch_all(
        """
        SELECT COLUMN_NAME, DATA_TYPE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = %s AND TABLE_NAME = 'agmarknet_price_cache'
        """,
        (Config.MYSQL_DATABASE,),
    )
    col_types = {str(r["COLUMN_NAME"]): str(r["DATA_TYPE"]).lower() for r in cols}
    if "grade" not in col_types:
        db.execute("ALTER TABLE agmarknet_price_cache ADD COLUMN grade VARCHAR(80) NOT NULL DEFAULT '' AFTER variety")
    if "record_status" not in col_types:
        db.execute("ALTER TABLE agmarknet_price_cache ADD COLUMN record_status VARCHAR(20) NOT NULL DEFAULT 'LIVE' AFTER source_name")
    if "created_at" not in col_types:
        db.execute("ALTER TABLE agmarknet_price_cache ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER fetched_at")
    if col_types.get("arrival_date") and col_types["arrival_date"] != "date":
        legacy_dates = db.fetch_all("SELECT cache_id, arrival_date FROM agmarknet_price_cache")
        for row in legacy_dates:
            iso_date = _normalize_legacy_arrival_date(str(row.get("arrival_date") or ""))
            db.execute(
                "UPDATE agmarknet_price_cache SET arrival_date = %s WHERE cache_id = %s",
                (iso_date, int(row["cache_id"])),
            )
        db.execute("ALTER TABLE agmarknet_price_cache MODIFY COLUMN arrival_date DATE NOT NULL")

    idx_rows = db.fetch_all(
        """
        SELECT DISTINCT INDEX_NAME
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = %s AND TABLE_NAME = 'agmarknet_price_cache'
        """,
        (Config.MYSQL_DATABASE,),
    )
    idx_names = {str(r["INDEX_NAME"]) for r in idx_rows}
    if "uq_agmarknet_cache" in idx_names:
        db.execute("ALTER TABLE agmarknet_price_cache DROP INDEX uq_agmarknet_cache")
    if "uq_agmarknet_history" not in idx_names:
        db.execute(
            "ALTER TABLE agmarknet_price_cache MODIFY COLUMN variety VARCHAR(80) NOT NULL DEFAULT ''"
        )
        db.execute(
            "ALTER TABLE agmarknet_price_cache ADD UNIQUE KEY uq_agmarknet_history (state, district, market_name, commodity, variety, arrival_date)"
        )
    if "idx_agmarknet_commodity_state_date" not in idx_names:
        db.execute("ALTER TABLE agmarknet_price_cache ADD INDEX idx_agmarknet_commodity_state_date (commodity, state, arrival_date)")


def initialize_database_and_seed() -> None:
    """Create database & tables if missing, migrate legacy schemas, and seed sample records."""
    ensure_mysql_database_exists()
    with get_db() as db:
        if Config.DB_ENGINE == "sqlite":
            _create_sqlite_tables(db)
        else:
            _create_mysql_tables(db)
        migrate_agmarknet_schema(db)

        for row in SAMPLE_MARKETS_SEED:
            existing = db.fetch_one(
                "SELECT market_id FROM markets WHERE market_id = %s", (row[0],)
            )
            if not existing:
                db.execute(
                    """
                    INSERT INTO markets
                    (market_id, market_name, district, market_type, operating_hours, payment_cycle, base_loading_fee_inr, is_sample_data)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    row,
                )

        for market_id, crops in SAMPLE_PRICES_SEED.items():
            for crop_name, price in crops.items():
                existing = db.fetch_one(
                    "SELECT price_id FROM market_crop_prices WHERE market_id = %s AND crop_name = %s",
                    (market_id, crop_name),
                )
                if not existing:
                    db.execute(
                        """
                        INSERT INTO market_crop_prices
                        (market_id, crop_name, sample_price_per_kg_inr, is_sample_data)
                        VALUES (%s, %s, %s, 1)
                        """,
                        (market_id, crop_name, price),
                    )

        for market_id, demand_level, buyer_count, notes in SAMPLE_DEMAND_SEED:
            for crop_name in SAMPLE_PRICES_SEED[market_id].keys():
                existing = db.fetch_one(
                    "SELECT demand_id FROM buyer_demand WHERE market_id = %s AND crop_name = %s",
                    (market_id, crop_name),
                )
                if not existing:
                    db.execute(
                        """
                        INSERT INTO buyer_demand
                        (market_id, crop_name, demand_level, active_sample_buyers, buyer_notes, is_sample_data)
                        VALUES (%s, %s, %s, %s, %s, 1)
                        """,
                        (market_id, crop_name, demand_level, buyer_count, notes),
                    )

        for market_id, distances in SAMPLE_DISTANCES_SEED.items():
            for origin, km in distances.items():
                existing = db.fetch_one(
                    "SELECT distance_id FROM market_distances WHERE market_id = %s AND origin_location = %s",
                    (market_id, origin),
                )
                if not existing:
                    db.execute(
                        """
                        INSERT INTO market_distances (market_id, origin_location, distance_km)
                        VALUES (%s, %s, %s)
                        """,
                        (market_id, origin, km),
                    )

        for rate in TRANSPORT_RATES_SEED:
            existing = db.fetch_one(
                "SELECT vehicle_type FROM transport_rate_configs WHERE vehicle_type = %s",
                (rate[0],),
            )
            if not existing:
                db.execute(
                    """
                    INSERT INTO transport_rate_configs
                    (vehicle_type, label, rate_per_km_inr, max_capacity_kg, description)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    rate,
                )

        count_row = db.fetch_one("SELECT COUNT(*) AS total FROM facilitator_logs")
        if count_row and int(count_row["total"]) == 0:
            db.execute(
                """
                INSERT INTO facilitator_logs
                (farmer_name, village, crop_name, quantity_kg, recommended_market, estimated_net_inr)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    "Selvamani K.",
                    "Pattukkottai",
                    "Paddy",
                    1800,
                    "Tiruchirappalli Gandhi Wholesale Hub (Sample)",
                    42310,
                ),
            )
            db.execute(
                """
                INSERT INTO facilitator_logs
                (farmer_name, village, crop_name, quantity_kg, recommended_market, estimated_net_inr)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    "Lakshmi Narayanan",
                    "Perundurai",
                    "Turmeric",
                    1500,
                    "Erode Spice & Regulated Mandi (Sample)",
                    201650,
                ),
            )
