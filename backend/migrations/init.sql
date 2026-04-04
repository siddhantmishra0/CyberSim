-- ============================================================
-- CyberSim Database Initialization Script
-- Run: mysql -u root -p < migrations/init.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS cyber_simulator
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cyber_simulator;

-- ── Demo login users (used by SQL Injection simulation) ──────
CREATE TABLE IF NOT EXISTS demo_login_users (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL,
  password VARCHAR(255) NOT NULL,
  email    VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed demo users (plain-text passwords intentionally for demo)
INSERT IGNORE INTO demo_login_users (id, username, password, email) VALUES
  (1, 'alice',   'password123',  'alice@demo.com'),
  (2, 'bob',     'securepass',   'bob@demo.com'),
  (3, 'charlie', 'qwerty',       'charlie@demo.com'),
  (4, 'admin',   'admin@secret', 'admin@demo.com');

-- ── Simulation activity logs (used by all simulation routes) ─
CREATE TABLE IF NOT EXISTS simulation_logs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  simulation_type VARCHAR(50)  NOT NULL,
  input_data      TEXT,
  result          VARCHAR(255),
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
