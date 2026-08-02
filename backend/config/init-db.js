/**
 * Database initialisation script
 * Run once to create tables and seed data:
 *   node config/init-db.js
 */

const mysql = require("mysql2/promise");
const fs    = require("fs");
const path  = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

async function init() {
  console.log("\n🛡️  CyberSim — Database Initialisation\n");

  // Connect WITHOUT specifying a database first (so we can CREATE the DB)
  const conn = await mysql.createConnection({
    host          : process.env.DB_HOST     || "localhost",
    port          : process.env.DB_PORT     || 3306,
    user          : process.env.DB_USER     || "root",
    password      : process.env.DB_PASSWORD || "password",
    multipleStatements: true,   // required to run the whole .sql file at once
  });

  try {
    console.log("📡  Connected to MySQL server...");

    const sqlFile = path.join(__dirname, "setup.sql");
    const sql     = fs.readFileSync(sqlFile, "utf8");

    console.log("📄  Executing setup.sql...\n");
    const results = await conn.query(sql);

    // The last two statements are SELECT / SHOW — print their output
    const tables = results[results.length - 1][0];
    if (Array.isArray(tables)) {
      console.log("📋  Tables created:");
      tables.forEach(row => {
        const tableName = Object.values(row)[0];
        console.log(`    ✅  ${tableName}`);
      });
    }

    console.log("\n✅  Database setup complete!");
    console.log("    Database : cyber_simulator");
    console.log("    Host     :", process.env.DB_HOST || "localhost");
    console.log("    User     :", process.env.DB_USER || "root");
    console.log("\n🚀  You can now start the server with: npm run dev\n");
  } catch (err) {
    console.error("\n❌  Setup failed:", err.message);
    console.error("\n   Tip: Make sure MySQL is running and the credentials");
    console.error("   in backend/.env match your MySQL installation.\n");
    process.exit(1);
  } finally {
    await conn.end();
  }
}

init();
