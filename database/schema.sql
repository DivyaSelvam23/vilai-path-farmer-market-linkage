-- VilaiPath Planned MySQL Database Schema (Reference for Future Backend Integration)
-- Note: The current web application runs as a frontend-only React demonstration
-- using client-side sample data. Execute this schema when connecting a Python Flask + MySQL backend.

CREATE DATABASE IF NOT EXISTS vilaipath_db;
USE vilaipath_db;

CREATE TABLE IF NOT EXISTS farmers (
  farmer_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  village VARCHAR(100) NOT NULL,
  district VARCHAR(100) NOT NULL,
  state VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
  phone_number VARCHAR(20),
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS crop_submissions (
  submission_id INT AUTO_INCREMENT PRIMARY KEY,
  farmer_id INT,
  crop_name VARCHAR(80) NOT NULL,
  variety VARCHAR(80),
  quantity_kg DECIMAL(10, 2) NOT NULL,
  origin_location VARCHAR(120) NOT NULL,
  harvest_date DATE NOT NULL,
  photo_path VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (farmer_id) REFERENCES farmers(farmer_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS markets (
  market_id INT AUTO_INCREMENT PRIMARY KEY,
  market_name VARCHAR(150) NOT NULL,
  district VARCHAR(100) NOT NULL,
  market_type VARCHAR(60) NOT NULL,
  operating_hours VARCHAR(60),
  payment_cycle VARCHAR(80),
  base_loading_fee_inr DECIMAL(10, 2) DEFAULT 500.00
);

CREATE TABLE IF NOT EXISTS market_crop_rates (
  rate_id INT AUTO_INCREMENT PRIMARY KEY,
  market_id INT NOT NULL,
  crop_name VARCHAR(80) NOT NULL,
  price_per_kg_inr DECIMAL(10, 2) NOT NULL,
  demand_level ENUM('High', 'Steady', 'Moderate') NOT NULL,
  active_buyers_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (market_id) REFERENCES markets(market_id) ON DELETE CASCADE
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
