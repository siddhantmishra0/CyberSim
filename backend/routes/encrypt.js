const router  = require("express").Router();
const bcrypt  = require("bcryptjs");
const crypto  = require("crypto");
const { pool } = require("../config/db");

/**
 * POST /api/simulate/encrypt
 * Body: { text, algorithm: "sha256" | "md5" | "bcrypt" | "base64" }
 */
router.post("/encrypt", async (req, res) => {
  const { text, algorithm = "sha256" } = req.body;

  if (!text) {
    return res.status(400).json({ error: "text is required" });
  }

  const allowed = ["sha256", "md5", "bcrypt", "base64"];
  if (!allowed.includes(algorithm)) {
    return res.status(400).json({ error: `algorithm must be one of: ${allowed.join(", ")}` });
  }

  try {
    const result = await processEncryption(text, algorithm);

    await pool.query(
      "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
      ["encrypt", `algo:${algorithm},len:${text.length}`, algorithm]
    ).catch(() => {});

    res.json(result);
  } catch (err) {
    console.error("Encrypt sim error:", err);
    res.status(500).json({ error: "Encryption simulation failed" });
  }
});

async function processEncryption(text, algorithm) {
  const base = {
    plainText : text,
    algorithm,
    inputLength: text.length,
  };

  switch (algorithm) {
    case "sha256": {
      const hash = crypto.createHash("sha256").update(text).digest("hex");
      return {
        ...base,
        output      : hash,
        outputLength: hash.length,
        isReversible: false,
        type        : "Cryptographic Hash",
        description : "SHA-256 produces a fixed 256-bit (64 hex chars) fingerprint. Even a one-character change produces a completely different hash (avalanche effect). It is a one-way function — you cannot recover the original text.",
        useCase     : "Password storage, file integrity checks, digital signatures",
        weakness    : "Vulnerable to brute-force/rainbow tables without a salt",
        demo: {
          same   : crypto.createHash("sha256").update(text).digest("hex") === hash,
          altered: crypto.createHash("sha256").update(text + "x").digest("hex"),
        },
      };
    }

    case "md5": {
      const hash = crypto.createHash("md5").update(text).digest("hex");
      return {
        ...base,
        output      : hash,
        outputLength: hash.length,
        isReversible: false,
        type        : "Cryptographic Hash (Deprecated)",
        description : "MD5 produces a 128-bit (32 hex chars) hash. It is BROKEN for security — collisions have been demonstrated (two different inputs with the same hash). Do NOT use MD5 for passwords or security-critical applications.",
        useCase     : "Legacy checksums only (NOT security)",
        weakness    : "Collision attacks demonstrated; rainbow tables widely available",
        severity    : "⚠️ INSECURE — Do not use for passwords",
      };
    }

    case "bcrypt": {
      const saltRounds = 10;
      const hash = await bcrypt.hash(text, saltRounds);
      const verified = await bcrypt.compare(text, hash);
      return {
        ...base,
        output      : hash,
        outputLength: hash.length,
        isReversible: false,
        type        : "Adaptive Password Hash (bcrypt)",
        description : "bcrypt is designed specifically for password hashing. It automatically applies a random salt and uses a cost factor to slow down brute-force attacks. Even the same password produces a different hash each time.",
        saltRounds,
        verified,
        useCase     : "Password storage in databases",
        strength    : "✅ Recommended for passwords — resistant to GPU cracking",
        parts: {
          algorithm  : hash.slice(0, 4),
          costFactor : hash.slice(4, 6),
          salt       : hash.slice(7, 29),
          checksum   : hash.slice(29),
        },
      };
    }

    case "base64": {
      const encoded = Buffer.from(text).toString("base64");
      const decoded = Buffer.from(encoded, "base64").toString("utf8");
      return {
        ...base,
        output      : encoded,
        outputLength: encoded.length,
        isReversible: true,
        decoded,
        type        : "Encoding (NOT Encryption)",
        description : "Base64 is an encoding scheme — NOT encryption. It is completely reversible with no key. Anyone can decode Base64 instantly. It is often mistaken for encryption by beginners.",
        useCase     : "Transmitting binary data as text (images in HTML, JWTs, etc.)",
        weakness    : "⚠️ Provides ZERO security — not a substitute for encryption",
      };
    }
  }
}

module.exports = router;
