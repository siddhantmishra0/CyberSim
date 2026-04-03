const router = require("express").Router();
const { pool } = require("../config/db");

/**
 * POST /api/simulate/sql
 * Demonstrates SQL Injection vs. Parameterized queries
 *
 * Body: { username, password, mode: "normal" | "injection" }
 */
router.post("/sql", async (req, res) => {
  const { username, password, mode = "normal" } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "username and password are required" });
  }

  try {
    let query, params, result;

    if (mode === "injection") {
      // ──────────────────────────────────────────────────────────────────────
      // VULNERABLE query — string concatenation (intentionally unsafe for demo)
      // We run this against demo_login_users, NOT the real users table.
      // ──────────────────────────────────────────────────────────────────────
      const unsafeSQL = `SELECT * FROM demo_login_users WHERE username = '${username}' AND password = '${password}'`;

      let rows, injectionDetected = false;
      try {
        // mysql2 only allows one statement by default — safe enough for demo
        [rows] = await pool.query(unsafeSQL);
        injectionDetected =
          username.includes("'") ||
          username.toLowerCase().includes(" or ") ||
          password.includes("'") ||
          password.toLowerCase().includes(" or ");
      } catch (sqlErr) {
        return res.json({
          success: false,
          mode: "injection",
          query: unsafeSQL,
          injectionDetected: true,
          message: "SQL syntax error — injection may have broken the query!",
          sqlError: sqlErr.sqlMessage,
          vulnerability: getVulnerabilityInfo("injection"),
        });
      }

      result = {
        success  : rows.length > 0,
        mode     : "injection",
        query    : unsafeSQL,
        injectionDetected,
        rowsReturned: rows.length,
        matchedUsers: rows.map((r) => ({ id: r.id, username: r.username })),
        message  : rows.length > 0
          ? injectionDetected
            ? "🚨 Injection BYPASSED login! Attacker gained access without a valid password."
            : "✅ Login successful (legitimate credentials)."
          : "❌ Login failed — no matching user.",
        vulnerability: getVulnerabilityInfo("injection"),
      };
    } else {
      // ──────────────────────────────────────────────────────────────────────
      // SAFE query — parameterized / prepared statement
      // ──────────────────────────────────────────────────────────────────────
      query  = "SELECT * FROM demo_login_users WHERE username = ? AND password = ?";
      params = [username, password];
      const [rows] = await pool.query(query, params);

      result = {
        success      : rows.length > 0,
        mode         : "normal",
        query        : `SELECT * FROM demo_login_users WHERE username = ? AND password = ?`,
        paramsBound  : [`'${username}'`, `'${password}'`],
        rowsReturned : rows.length,
        matchedUsers : rows.map((r) => ({ id: r.id, username: r.username })),
        message      : rows.length > 0
          ? "✅ Login successful — parameterized query correctly authenticated the user."
          : "❌ Login failed — invalid credentials (injection payloads are treated as literal strings).",
        vulnerability: getVulnerabilityInfo("normal"),
      };
    }

    // Log the simulation
    await logSimulation(pool, "sql", JSON.stringify({ username, mode }), result.message);

    res.json(result);
  } catch (err) {
    console.error("SQL sim error:", err);
    res.status(500).json({ error: "Simulation failed" });
  }
});

/**
 * GET /api/simulate/sql/demo-users
 * Returns the demo user list (for the UI to show who exists)
 */
router.get("/sql/demo-users", async (req, res) => {
  const [rows] = await pool.query("SELECT id, username FROM demo_login_users");
  res.json(rows);
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function getVulnerabilityInfo(mode) {
  if (mode === "injection") {
    return {
      title      : "SQL Injection",
      severity   : "Critical",
      description: "SQL Injection occurs when user input is directly concatenated into an SQL query. An attacker can craft input like `' OR '1'='1` to manipulate the query logic and bypass authentication or exfiltrate data.",
      example    : "' OR '1'='1",
      prevention : [
        "Always use parameterized queries / prepared statements",
        "Never concatenate user input directly into SQL strings",
        "Use an ORM (e.g., Sequelize, Prisma) which handles escaping by default",
        "Apply principle of least privilege to DB users",
        "Validate and sanitize all user inputs",
      ],
      cvss: "9.8 (Critical)",
      cwe : "CWE-89",
    };
  }
  return {
    title      : "Parameterized Query (Safe)",
    description: "Parameterized queries separate SQL code from data. Even if the user types `' OR '1'='1`, the database treats it as a literal string — not as SQL code. The query structure is fixed; only the bound values change.",
    prevention : ["Use ? placeholders (mysql2)", "Use named params ($1, $2 in PostgreSQL)", "Use ORM methods that auto-escape inputs"],
  };
}

async function logSimulation(pool, type, input, result) {
  try {
    await pool.query(
      "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
      [type, input, result.substring(0, 255)]
    );
  } catch (_) { /* non-critical */ }
}

module.exports = router;
