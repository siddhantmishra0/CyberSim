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
  id         INT AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(100) NOT NULL,
  password   VARCHAR(255) NOT NULL,
  email      VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed demo users — plain-text passwords intentionally for demo
-- Passwords match the "Valid credentials" payload in SqlInjection.jsx
INSERT INTO demo_login_users (id, username, password, email) VALUES
  (1, 'alice',   'password123', 'alice@demo.com'),
  (2, 'bob',     'securepass',  'bob@demo.com'),
  (3, 'charlie', 'qwerty',      'charlie@demo.com'),
  (4, 'admin',   'admin123',    'admin@demo.com')
ON DUPLICATE KEY UPDATE
  password = VALUES(password),
  email    = VALUES(email);

-- ── Simulation activity logs (used by all simulation routes) ─
CREATE TABLE IF NOT EXISTS simulation_logs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  simulation_type VARCHAR(50) NOT NULL,
  input_data      TEXT,
  result          VARCHAR(255),
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── Phishing quiz questions ───────────────────────────────────
CREATE TABLE IF NOT EXISTS phishing_questions (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  category    ENUM('email', 'url', 'webpage') NOT NULL,
  difficulty  TINYINT NOT NULL DEFAULT 1,   -- 1=Easy, 2=Medium, 3=Hard
  content     TEXT NOT NULL,
  is_phishing TINYINT(1) NOT NULL,          -- 1=phishing, 0=legitimate
  explanation TEXT NOT NULL
);

INSERT INTO phishing_questions (category, difficulty, content, is_phishing, explanation) VALUES

-- ── EMAIL questions ───────────────────────────────────────────

(
  'email', 1,
  'From: security@paypa1.com\nSubject: Urgent: Your account has been limited\n\nDear Customer,\n\nWe have detected unusual activity on your PayPal account. Your account has been temporarily limited. Please verify your identity within 24 hours or your account will be permanently suspended.\n\nClick here to verify: http://paypai-secure.xyz/verify\n\nPayPal Security Team',
  1,
  'Multiple red flags: the sender domain is "paypa1.com" (number 1 instead of letter l), the link goes to "paypai-secure.xyz" (not paypal.com), and it creates artificial urgency with a 24-hour threat.'
),

(
  'email', 1,
  'From: noreply@amazon.com\nSubject: Your Amazon order #112-4789234-5678901 has shipped\n\nHello Siddhant,\n\nYour order has shipped and is estimated to arrive Tuesday, April 8.\n\nTrack your package: https://www.amazon.com/track/TBA123456789000\n\nThank you for shopping with Amazon.',
  0,
  'This is a legitimate shipping confirmation. The sender domain is amazon.com, the tracking link goes to amazon.com, it references a real-format order number, uses your name, and contains no threats or urgency.'
),

(
  'email', 2,
  'From: it-support@yourcompany-helpdesk.net\nSubject: Action Required: Reset Your Password\n\nDear Employee,\n\nOur security team has detected that your corporate password will expire in 2 days. Please click the link below to reset your password immediately:\n\nhttps://yourcompany-helpdesk.net/password-reset?token=abc123\n\nIT Support Team\nYour Company',
  1,
  'Suspicious: the domain "yourcompany-helpdesk.net" is NOT an official corporate domain. Legitimate IT teams use internal company email domains. The vague "Dear Employee" greeting, urgency, and external domain are classic spear-phishing signs.'
),

(
  'email', 2,
  'From: billing@netflix.com\nSubject: Your Netflix monthly statement\n\nHi there,\n\nYour monthly Netflix subscription of $15.49 was charged to your Visa card ending in 4242 on April 1, 2026.\n\nView your billing history at netflix.com/account\n\nIf you have questions, visit our Help Center.\n\n– The Netflix Team',
  0,
  'This is a legitimate billing notification. It comes from netflix.com, references a specific card and charge amount, directs you to netflix.com (not a redirect), and contains no urgency or threats.'
),

(
  'email', 3,
  'From: security-alerts@google.com\nSubject: New sign-in on Windows\n\nSomeone signed into your Google Account from a new Windows device.\n\nTime: April 3, 2026, 11:42 PM IST\nDevice: Windows PC\nLocation: Mumbai, India\n\nIf this was you, you can ignore this email.\n\nIf this wasn\'t you, secure your account:\nhttps://accounts.google.com/signin/v2/reauth\n\nThe Google Account Team',
  0,
  'This is a legitimate Google security alert. The sender is security-alerts@google.com (a real Google domain), the link goes to accounts.google.com (official Google domain), and the format matches real Google alerts. The key is checking the actual link domain carefully.'
),

(
  'email', 3,
  'From: no-reply@linkedln.com\nSubject: You have 3 new connection requests\n\nHi,\n\nYou have 3 pending connection requests from professionals in your network.\n\nView your invitations: https://www.linkedln.com/mynetwork/\n\nLinkedIn Team',
  1,
  'Subtle but critical: the domain is "linkedln.com" — the letter "i" is replaced by "l", making it a lookalike domain (typosquatting). The real LinkedIn domain is "linkedin.com". Always check domain spelling in email links carefully.'
),

-- ── URL questions ─────────────────────────────────────────────

(
  'url', 1,
  'http://www.paypal.com.account-verify.info/login',
  1,
  'This is a phishing URL. The actual domain here is "account-verify.info" — not paypal.com. The "www.paypal.com" part is just a subdomain prefix. Attackers add legitimate brand names as subdomains to confuse victims.'
),

(
  'url', 1,
  'https://www.bankofamerica.com/online-banking/sign-in/',
  0,
  'This is the legitimate Bank of America URL. It uses HTTPS, the domain is exactly "bankofamerica.com", and the path is a standard sign-in page. There are no typosquatting tricks or suspicious subdomains.'
),

(
  'url', 2,
  'https://arnazon.com/deals/prime-day-special?ref=homepage',
  1,
  'Typosquatting attack — "arnazon.com" looks like "amazon.com" at a glance but is completely different. The "rn" combination can look like "m" in certain fonts. Always read URLs character by character.'
),

(
  'url', 2,
  'https://github.com/torvalds/linux',
  0,
  'This is a legitimate GitHub URL pointing to Linus Torvalds\' Linux kernel repository. GitHub.com is the correct domain, and the structure /username/repo is the standard GitHub format.'
),

(
  'url', 3,
  'https://secure-login.microsoftonline.com.auth-verify.net/oauth2/token',
  1,
  'Deceptive URL: the actual domain is "auth-verify.net" — everything before it is a subdomain. "microsoftonline.com" is just a subdomain label, not the actual domain. Microsoft\'s real login is at "login.microsoftonline.com".'
),

(
  'url', 3,
  'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
  0,
  'This is Microsoft\'s legitimate OAuth2 authorization endpoint. The domain is "microsoftonline.com" (official Microsoft domain), uses HTTPS, and the path matches the real Microsoft identity platform URL structure.'
),

-- ── WEBPAGE questions ─────────────────────────────────────────

(
  'webpage', 2,
  'Page title: "Apple ID - Sign In"\nURL in address bar: https://apple.id-verification.support/signin\nContent: "Your Apple ID has been locked. Enter your credentials to unlock your account."\nSSL padlock: ✅ Present',
  1,
  'The HTTPS padlock does NOT mean the site is legitimate — only that the connection is encrypted. The actual domain is "id-verification.support" (not apple.com). The message "your account is locked" is a classic urgency tactic to rush you into entering credentials.'
),

(
  'webpage', 3,
  'Page title: "Sign in to GitHub"\nURL in address bar: https://github.com/login\nContent: Standard GitHub login form with username and password fields\nSSL padlock: ✅ Present\nFavicon: GitHub Octocat icon',
  0,
  'This is the legitimate GitHub login page. The domain is exactly "github.com", used HTTPS, has a correct page title, and the URL path /login is the standard GitHub sign-in URL. All indicators check out.'
);
