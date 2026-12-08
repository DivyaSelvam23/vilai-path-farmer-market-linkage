-- VilaiPath MySQL Database Schema (Synced with backend/database/schema.sql)
-- Project: Strengthening Market Linkages & Price Discovery for Farmers
-- All seeded sample market rates and buyer counts are explicitly marked with is_sample_data = TRUE.
-- All official AGMARKNET records are stored separately in agmarknet_price_cache with is_sample_data = FALSE.

CREATE DATABASE IF NOT EXISTS vilaipath_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE vilaipath_db;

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
);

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
);

CREATE TABLE IF NOT EXISTS markets (
  market_id VARCHAR(64) PRIMARY KEY,
  market_name VARCHAR(150) NOT NULL,
  district VARCHAR(100) NOT NULL,
  market_type VARCHAR(80) NOT NULL,
  operating_hours VARCHAR(80) NOT NULL,
  payment_cycle VARCHAR(100) NOT NULL,
  base_loading_fee_inr DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
  is_sample_data BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS market_crop_prices (
  price_id INT AUTO_INCREMENT PRIMARY KEY,
  market_id VARCHAR(64) NOT NULL,
  crop_name VARCHAR(80) NOT NULL,
  sample_price_per_kg_inr DECIMAL(10, 2) NOT NULL,
  is_sample_data BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_market_crop (market_id, crop_name),
  FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
);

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
);

CREATE TABLE IF NOT EXISTS market_distances (
  distance_id INT AUTO_INCREMENT PRIMARY KEY,
  market_id VARCHAR(64) NOT NULL,
  origin_location VARCHAR(100) NOT NULL,
  distance_km INT NOT NULL,
  UNIQUE KEY uq_market_origin (market_id, origin_location),
  FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transport_rate_configs (
  vehicle_type VARCHAR(40) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  rate_per_km_inr DECIMAL(8, 2) NOT NULL,
  max_capacity_kg INT NOT NULL,
  description VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS facilitator_logs (
  log_id INT AUTO_INCREMENT PRIMARY KEY,
  farmer_name VARCHAR(120) NOT NULL,
  village VARCHAR(100) NOT NULL,
  crop_name VARCHAR(80) NOT NULL,
  quantity_kg DECIMAL(10, 2) NOT NULL,
  recommended_market VARCHAR(150) NOT NULL,
  estimated_net_inr DECIMAL(12, 2) NOT NULL,
  assisted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Historical official AGMARKNET daily price storage (always marked is_sample_data = FALSE)
-- Preserves all historical arrival dates and keeps varieties distinct via uq_agmarknet_history.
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
);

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
);
