-- ============================================================
--  CyberSim Database Setup Script
--  Run this file in MySQL to initialise the entire schema.
--  mysql -u root -p < setup.sql
-- ============================================================

-- Create & select database
CREATE DATABASE IF NOT EXISTS cyber_simulator
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cyber_simulator;

-- ────────────────────────────────────────────────────────────
-- 1. USERS TABLE (optional login module)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50)  NOT NULL UNIQUE,
  email       VARCHAR(100) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,          -- bcrypt hash
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- ────────────────────────────────────────────────────────────
-- 2. SIMULATION LOGS TABLE
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS simulation_logs (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT          DEFAULT NULL,   -- NULL = anonymous
  simulation_type  VARCHAR(50)  NOT NULL,       -- 'sql' | 'password' | 'encrypt' | 'phishing'
  input_data       TEXT         NOT NULL,
  result           VARCHAR(255) NOT NULL,
  created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ────────────────────────────────────────────────────────────
-- 3. SQL INJECTION DEMO USERS TABLE
--    (the "vulnerable" table the SQL sim attacks)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS demo_login_users (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  username  VARCHAR(50)  NOT NULL,
  password  VARCHAR(100) NOT NULL   -- plain text intentionally for demo
);

-- Seed with a few demo accounts
INSERT INTO demo_login_users (username, password) VALUES
  ('admin',    'admin123'),
  ('alice',    'p@ssw0rd'),
  ('bob',      'qwerty'),
  ('charlie',  'letmein')
ON DUPLICATE KEY UPDATE username = username;

-- ────────────────────────────────────────────────────────────
-- 4. PHISHING QUESTIONS TABLE
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS phishing_questions (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  content      TEXT        NOT NULL,   -- email body / URL shown to user
  is_phishing  BOOLEAN     NOT NULL,
  explanation  TEXT        NOT NULL,
  category     VARCHAR(50) DEFAULT 'email',  -- 'email' | 'url' | 'webpage'
  difficulty   TINYINT     DEFAULT 1         -- 1 Easy  2 Medium  3 Hard
);

-- Seed phishing questions
INSERT INTO phishing_questions
  (content, is_phishing, explanation, category, difficulty)
VALUES
  (
    'From: security@paypa1.com\nSubject: Urgent: Verify your account\n\nDear Customer,\nYour PayPal account has been limited. Click here immediately to restore access:\nhttp://paypa1-secure-login.net/verify\n\nPayPal Security Team',
    TRUE,
    'The sender domain is "paypa1.com" (numeral 1 instead of letter l). The link leads to a non-PayPal domain. Legitimate companies never ask you to verify credentials via email links.',
    'email', 1
  ),
  (
    'From: no-reply@github.com\nSubject: Your pull request was merged\n\nHi developer,\nYour pull request #42 "Fix: null pointer exception" was successfully merged into main by a collaborator.\n\nView on GitHub: https://github.com/your-org/your-repo/pull/42\n\nGitHub',
    FALSE,
    'This is a legitimate GitHub notification. The sender domain is genuinely github.com, the link leads to github.com, and the message is a routine automated notification with no urgency or request for credentials.',
    'email', 1
  ),
  (
    'From: it-support@yourcompany-helpdesk.net\nSubject: Password Reset Required – Action Needed\n\nIT Department Notice:\nYour corporate password expires in 24 hours. To avoid losing access, reset it now:\nhttps://yourcompany-helpdesk.net/reset?token=abc123\n\nIT Support',
    TRUE,
    'The domain "yourcompany-helpdesk.net" is NOT the company\'s actual domain. Attackers register similar-sounding domains to impersonate IT departments. Real IT teams use internal domains (e.g., yourcompany.com). The 24-hour urgency is a classic pressure tactic.',
    'email', 2
  ),
  (
    'From: orders@amazon.com\nSubject: Your order #114-9283756 has shipped\n\nHello,\nYour order of "Laptop Stand – Adjustable" has shipped and is expected to arrive Thursday.\nTrack your package: https://www.amazon.com/progress-tracker/package/?orderId=114-9283756\n\nAmazon',
    FALSE,
    'Legitimate Amazon shipping confirmation. The sender is @amazon.com, the tracking link goes directly to amazon.com, and the message contains no request for passwords or financial information.',
    'email', 1
  ),
  (
    'http://www.micros0ft-support.com/windows-activation',
    TRUE,
    'The URL uses "0" (zero) in "micros0ft" instead of the letter "o" — a classic homoglyph/typosquatting attack. Microsoft\'s real domain is microsoft.com. Never trust URLs with character substitutions.',
    'url', 2
  ),
  (
    'https://accounts.google.com/signin/v2/identifier',
    FALSE,
    'This is the legitimate Google Sign-In page. It uses HTTPS, the domain is accounts.google.com (a valid Google subdomain), and the path follows Google\'s standard authentication flow.',
    'url', 1
  ),
  (
    'From: billing@netflix-account-update.com\nSubject: Payment Declined – Update your billing info\n\nYour Netflix membership is on hold because we are having trouble with your current billing information.\n\nUpdate your billing details:\nhttps://netflix-account-update.com/billing\n\nNetflix Support Team',
    TRUE,
    'Netflix sends emails from @netflix.com only, never third-party domains. "netflix-account-update.com" is a phishing domain. Payment update requests via email should always be verified by going directly to the official website.',
    'email', 2
  ),
  (
    'From: donotreply@coursera.org\nSubject: Certificate of Completion – Machine Learning\n\nCongratulations!\nYou have successfully completed "Machine Learning" by Stanford University on Coursera.\nDownload your certificate: https://www.coursera.org/account/accomplishments/certificate/XXXXXXXX\n\nCoursera Team',
    FALSE,
    'Legitimate Coursera certificate email. The sender domain is @coursera.org, the download link goes to coursera.org, and the message celebrates a user achievement with no requests for sensitive data.',
    'email', 1
  )
ON DUPLICATE KEY UPDATE content = content;

-- ────────────────────────────────────────────────────────────
-- Confirm setup
-- ────────────────────────────────────────────────────────────
SELECT 'cyber_simulator database setup complete ✅' AS status;
SHOW TABLES;
