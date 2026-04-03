const router = require("express").Router();
const { pool } = require("../config/db");

/**
 * POST /api/simulate/password
 * Body: { password: string }
 * Returns: strength score, label, crack time estimate, feedback
 */
router.post("/password", async (req, res) => {
  const { password } = req.body;

  if (!password && password !== "") {
    return res.status(400).json({ error: "password field is required" });
  }

  const analysis = analyzePassword(password);

  // Log simulation
  try {
    await pool.query(
      "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
      ["password", `length:${password.length}`, analysis.label]
    );
  } catch (_) {}

  res.json(analysis);
});

// ── Core Analysis Logic ───────────────────────────────────────────────────────

function analyzePassword(pwd) {
  if (!pwd || pwd.length === 0) {
    return emptyResult();
  }

  // ── Character class checks ──
  const hasLower   = /[a-z]/.test(pwd);
  const hasUpper   = /[A-Z]/.test(pwd);
  const hasDigit   = /[0-9]/.test(pwd);
  const hasSymbol  = /[^a-zA-Z0-9]/.test(pwd);
  const hasCommon  = isCommonPassword(pwd);

  // Pool size for entropy calculation
  let poolSize = 0;
  if (hasLower)  poolSize += 26;
  if (hasUpper)  poolSize += 26;
  if (hasDigit)  poolSize += 10;
  if (hasSymbol) poolSize += 32;

  const entropy    = poolSize > 0 ? Math.log2(Math.pow(poolSize, pwd.length)) : 0;
  const charTypes  = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  // ── Score (0–100) ──
  let score = 0;
  score += Math.min(pwd.length * 4, 40);   // up to 40 pts for length
  score += charTypes * 10;                  // up to 40 pts for diversity (4 types × 10)
  score += Math.min(entropy / 4, 20);       // up to 20 pts for entropy
  if (hasCommon) score = Math.min(score, 15);
  score = Math.round(Math.min(score, 100));

  // ── Label & Color ──
  let label, color, emoji;
  if      (score < 20) { label = "Very Weak";  color = "#ff4d6d"; emoji = "🔴"; }
  else if (score < 40) { label = "Weak";        color = "#ff6b35"; emoji = "🟠"; }
  else if (score < 60) { label = "Fair";        color = "#ffd60a"; emoji = "🟡"; }
  else if (score < 80) { label = "Strong";      color = "#00d2ff"; emoji = "🔵"; }
  else                 { label = "Very Strong"; color = "#00ff88"; emoji = "🟢"; }

  // ── Crack time ──
  const crackTime = estimateCrackTime(entropy);

  // ── Feedback ──
  const feedback = [];
  if (pwd.length < 8)   feedback.push({ type: "error",   msg: "Use at least 8 characters" });
  if (pwd.length < 12)  feedback.push({ type: "warning", msg: "12+ characters is much stronger" });
  if (!hasLower)        feedback.push({ type: "warning", msg: "Add lowercase letters (a–z)" });
  if (!hasUpper)        feedback.push({ type: "warning", msg: "Add uppercase letters (A–Z)" });
  if (!hasDigit)        feedback.push({ type: "warning", msg: "Add numbers (0–9)" });
  if (!hasSymbol)       feedback.push({ type: "warning", msg: "Add symbols (!@#$%^&*)" });
  if (hasCommon)        feedback.push({ type: "error",   msg: "This is a commonly used password — avoid it!" });
  if (/(.)\1{2,}/.test(pwd)) feedback.push({ type: "warning", msg: "Avoid repeated characters (e.g., 'aaa')" });
  if (score >= 80)      feedback.push({ type: "success", msg: "Excellent password! Keep it safe." });

  return {
    score,
    label,
    color,
    emoji,
    length: pwd.length,
    entropy: Math.round(entropy),
    crackTime,
    charTypes: {
      hasLower,
      hasUpper,
      hasDigit,
      hasSymbol,
    },
    poolSize,
    feedback,
    isCommon: hasCommon,
    prevention: [
      "Use a passphrase: 4+ random words joined together",
      "Never reuse passwords across sites",
      "Use a password manager (Bitwarden, 1Password, etc.)",
      "Enable two-factor authentication (2FA) wherever possible",
      "Avoid personal info: names, birthdays, phone numbers",
    ],
  };
}

function estimateCrackTime(entropy) {
  // Assuming 10 billion guesses/second (modern GPU cluster)
  const guessesPerSecond = 1e10;
  const seconds = Math.pow(2, entropy) / guessesPerSecond;

  if (seconds < 1)        return { display: "Instantly",       seconds };
  if (seconds < 60)       return { display: `${Math.round(seconds)} seconds`, seconds };
  if (seconds < 3600)     return { display: `${Math.round(seconds / 60)} minutes`, seconds };
  if (seconds < 86400)    return { display: `${Math.round(seconds / 3600)} hours`, seconds };
  if (seconds < 2592000)  return { display: `${Math.round(seconds / 86400)} days`, seconds };
  if (seconds < 31536000) return { display: `${Math.round(seconds / 2592000)} months`, seconds };
  if (seconds < 3.15e9)   return { display: `${Math.round(seconds / 31536000)} years`, seconds };

  const years = seconds / 31536000;
  if (years < 1e6)  return { display: `${(years / 1000).toFixed(1)}K years`, seconds };
  if (years < 1e9)  return { display: `${(years / 1e6).toFixed(1)} million years`, seconds };
  return { display: "Billions of years", seconds };
}

function isCommonPassword(pwd) {
  const common = [
    "password","123456","password1","12345678","qwerty","abc123","111111",
    "1234567","password123","iloveyou","admin","letmein","monkey","dragon",
    "master","123123","welcome","login","princess","solo","passw0rd","shadow",
    "sunshine","tigger","654321","superman","qazwsx","michael","football","baseball",
  ];
  return common.includes(pwd.toLowerCase());
}

function emptyResult() {
  return {
    score: 0, label: "—", color: "#4a5a82", emoji: "⚪",
    length: 0, entropy: 0,
    crackTime: { display: "—", seconds: 0 },
    charTypes: { hasLower: false, hasUpper: false, hasDigit: false, hasSymbol: false },
    poolSize: 0, feedback: [], isCommon: false,
  };
}

module.exports = router;
