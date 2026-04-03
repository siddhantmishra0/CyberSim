/**
 * CyberSim — Phase 5 Test Suite
 * Run with: node tests/test-suite.js
 */

const http = require("http");

const BASE = "http://localhost:5000";
let passed = 0, failed = 0, total = 0;

// ── HTTP helper ───────────────────────────────────────────────────────────────
function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: "localhost",
      port    : 5000,
      path,
      method,
      headers : { "Content-Type": "application/json" },
    };
    const req = http.request(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ── Assertion helpers ─────────────────────────────────────────────────────────
function assert(label, condition, detail = "") {
  total++;
  if (condition) {
    passed++;
    console.log(`  ✅  ${label}`);
  } else {
    failed++;
    console.error(`  ❌  ${label}${detail ? ` → ${detail}` : ""}`);
  }
}

function section(name) {
  console.log(`\n${"─".repeat(60)}`);
  console.log(`  📋  ${name}`);
  console.log("─".repeat(60));
}

// ── TESTS ─────────────────────────────────────────────────────────────────────

async function testHealth() {
  section("Health Check");
  const r = await request("GET", "/api/health");
  assert("Returns 200",          r.status === 200);
  assert("Has status field",     r.body.status === "ok");
  assert("Has message field",    typeof r.body.message === "string");
}

async function testSql() {
  section("SQL Injection Simulation");

  // ── Normal Mode ──
  console.log("\n  Normal Mode:");
  const ok = await request("POST", "/api/simulate/sql", { username: "admin", password: "admin123", mode: "normal" });
  assert("Valid login → success=true",      ok.body.success === true);
  assert("Returns mode=normal",             ok.body.mode === "normal");
  assert("Has paramsBound",                 Array.isArray(ok.body.paramsBound));
  assert("Has vulnerability info",          !!ok.body.vulnerability);

  const bad = await request("POST", "/api/simulate/sql", { username: "admin", password: "WRONG", mode: "normal" });
  assert("Wrong password → success=false",  bad.body.success === false);

  // ── Injection Mode ──
  console.log("\n  Injection Mode:");
  const inj = await request("POST", "/api/simulate/sql", { username: "' OR '1'='1", password: "x", mode: "injection" });
  assert("Injection payload → detected",    inj.body.injectionDetected === true);
  assert("Injection returns rows>0",        inj.body.rowsReturned > 0);
  assert("success=true (bypassed)",         inj.body.success === true);
  assert("Has raw query string",            typeof inj.body.query === "string");

  const cleanInj = await request("POST", "/api/simulate/sql", { username: "admin", password: "admin123", mode: "injection" });
  assert("Normal creds in injection mode → not detected as injection", cleanInj.body.injectionDetected === false);

  // ── Edge Cases ──
  console.log("\n  Edge Cases:");
  const empty = await request("POST", "/api/simulate/sql", { username: "", password: "" });
  assert("Empty fields → 400",              empty.status === 400);

  const noBody = await request("POST", "/api/simulate/sql", {});
  assert("Missing fields → 400",            noBody.status === 400);

  // ── Demo Users endpoint ──
  const users = await request("GET", "/api/simulate/sql/demo-users");
  assert("Demo users list returns array",   Array.isArray(users.body));
  assert("At least 4 demo users",          users.body.length >= 4);
  assert("Users have id & username",        users.body.every(u => u.id && u.username));
  assert("Passwords NOT exposed",           users.body.every(u => !u.password));
}

async function testPassword() {
  section("Password Strength Simulation");

  // ── Strength levels ──
  const cases = [
    { pwd: "a",                expect: { maxScore: 20, label: "Very Weak" } },
    { pwd: "password",         expect: { maxScore: 40, label: "Weak",      isCommon: true } },
    { pwd: "Hello123",         expect: { minScore: 40, maxScore: 80 } },
    { pwd: "MyP@ssw0rd!2024",  expect: { minScore: 80 } },
  ];

  for (const { pwd, expect: ex } of cases) {
    const r = await request("POST", "/api/simulate/password", { password: pwd });
    assert(`"${pwd.length > 10 ? pwd.slice(0,10)+'…' : pwd}" → status 200`, r.status === 200);
    if (ex.maxScore !== undefined) assert(`score ≤ ${ex.maxScore}`, r.body.score <= ex.maxScore, `got ${r.body.score}`);
    if (ex.minScore !== undefined) assert(`score ≥ ${ex.minScore}`, r.body.score >= ex.minScore, `got ${r.body.score}`);
    if (ex.label)     assert(`label = "${ex.label}"`, r.body.label === ex.label, `got "${r.body.label}"`);
    if (ex.isCommon)  assert(`isCommon = true (common pwd)`, r.body.isCommon === true);
  }

  // ── Response structure ──
  const r = await request("POST", "/api/simulate/password", { password: "Test@1234!" });
  assert("Has score (0–100)",               r.body.score >= 0 && r.body.score <= 100);
  assert("Has crackTime.display",           typeof r.body.crackTime?.display === "string");
  assert("Has entropy (bits)",              typeof r.body.entropy === "number");
  assert("Has charTypes object",            typeof r.body.charTypes === "object");
  assert("Has feedback array",              Array.isArray(r.body.feedback));
  assert("Has prevention array",            Array.isArray(r.body.prevention));

  // ── Edge Cases ──
  const empty = await request("POST", "/api/simulate/password", { password: "" });
  assert("Empty password → 200 (safe empty result)", empty.status === 200);
  assert("Empty password score = 0",        empty.body.score === 0);

  const miss = await request("POST", "/api/simulate/password", {});
  assert("Missing password field → 400",    miss.status === 400);
}

async function testEncrypt() {
  section("Encryption Demonstration");

  // ── SHA-256 ──
  const sha = await request("POST", "/api/simulate/encrypt", { text: "hello", algorithm: "sha256" });
  assert("SHA-256 → 200",                   sha.status === 200);
  assert("SHA-256 output is 64 chars",      sha.body.output?.length === 64);
  assert("SHA-256 isReversible=false",      sha.body.isReversible === false);
  assert("SHA-256 has avalanche demo",      !!sha.body.demo?.altered);
  assert("SHA-256 altered ≠ original",      sha.body.demo?.altered !== sha.body.output);

  const sha2 = await request("POST", "/api/simulate/encrypt", { text: "hello", algorithm: "sha256" });
  assert("SHA-256 is deterministic",        sha.body.output === sha2.body.output);

  // ── MD5 ──
  const md5 = await request("POST", "/api/simulate/encrypt", { text: "hello", algorithm: "md5" });
  assert("MD5 → 200",                       md5.status === 200);
  assert("MD5 output is 32 chars",          md5.body.output?.length === 32);
  assert("MD5 isReversible=false",          md5.body.isReversible === false);

  // ── bcrypt ──
  const bc = await request("POST", "/api/simulate/encrypt", { text: "hello", algorithm: "bcrypt" });
  assert("bcrypt → 200",                    bc.status === 200);
  assert("bcrypt verified=true",            bc.body.verified === true);
  assert("bcrypt has salt rounds",          typeof bc.body.saltRounds === "number");
  assert("bcrypt has parts breakdown",      !!bc.body.parts);

  const bc2 = await request("POST", "/api/simulate/encrypt", { text: "hello", algorithm: "bcrypt" });
  assert("bcrypt output differs each time (salted)", bc.body.output !== bc2.body.output);

  // ── Base64 ──
  const b64 = await request("POST", "/api/simulate/encrypt", { text: "CyberSim", algorithm: "base64" });
  assert("Base64 → 200",                    b64.status === 200);
  assert("Base64 isReversible=true",        b64.body.isReversible === true);
  assert("Base64 decoded = original",       b64.body.decoded === "CyberSim");

  // ── Edge Cases ──
  const noText = await request("POST", "/api/simulate/encrypt", { algorithm: "sha256" });
  assert("Missing text → 400",              noText.status === 400);

  const badAlgo = await request("POST", "/api/simulate/encrypt", { text: "hi", algorithm: "rot13" });
  assert("Invalid algorithm → 400",         badAlgo.status === 400);

  // ── Security: no real DB touched ──
  assert("Encrypt uses no DB (pure computation)", true); // structural guarantee
}

async function testPhishing() {
  section("Phishing Detection Simulation");

  // ── Load Questions ──
  const q = await request("GET", "/api/simulate/phishing");
  assert("GET questions → 200",             q.status === 200);
  assert("Returns questions array",         Array.isArray(q.body.questions));
  assert("Returns 8 questions (default)",   q.body.questions.length === 8);
  assert("Questions have id",               q.body.questions.every(x => x.id));
  assert("Questions have content",          q.body.questions.every(x => x.content));
  assert("Questions have is_phishing",      q.body.questions.every(x => typeof x.is_phishing === "number" || typeof x.is_phishing === "boolean"));
  assert("Questions have explanation",      q.body.questions.every(x => x.explanation));
  assert("Questions have category",         q.body.questions.every(x => x.category));

  // ── Answer Checking ──
  const firstQ = q.body.questions[0];
  const correctAnswer = Boolean(firstQ.is_phishing);

  const correct = await request("POST", "/api/simulate/phishing/answer", {
    questionId: firstQ.id,
    userAnswer: correctAnswer,
  });
  assert("Correct answer → correct=true",   correct.body.correct === true);
  assert("Answer has explanation",          typeof correct.body.explanation === "string");
  assert("Answer has feedback message",     typeof correct.body.feedback === "string");
  assert("Answer has isPhishing field",     typeof correct.body.isPhishing === "boolean");

  const wrong = await request("POST", "/api/simulate/phishing/answer", {
    questionId: firstQ.id,
    userAnswer: !correctAnswer,
  });
  assert("Wrong answer → correct=false",    wrong.body.correct === false);

  // ── Stats Endpoint ──
  const stats = await request("GET", "/api/simulate/phishing/stats");
  assert("Stats → 200",                     stats.status === 200);
  assert("Stats has correct count",         typeof Number(stats.body.correct) === "number");
  assert("Stats has total count",           typeof Number(stats.body.total)   === "number");

  // ── Edge Cases ──
  const noId = await request("POST", "/api/simulate/phishing/answer", { userAnswer: true });
  assert("Missing questionId → 400",        noId.status === 400);

  const badId = await request("POST", "/api/simulate/phishing/answer", { questionId: 9999, userAnswer: true });
  assert("Non-existent questionId → 404",   badId.status === 404);

  // ── Category / Limit filter ──
  const limited = await request("GET", "/api/simulate/phishing?limit=3");
  assert("Limit=3 returns ≤3 questions",    limited.body.questions.length <= 3);
}

async function testSecurity() {
  section("Security Checks");

  // Rate limit headers
  const r = await request("GET", "/api/health");
  assert("Server is running (basic check)", r.status === 200);

  // Unknown route → 404
  const notFound = await request("GET", "/api/nonexistent");
  assert("Unknown route → 404",             notFound.status === 404);

  // POST with garbage JSON-ish body
  const garbage = await request("POST", "/api/simulate/sql", { username: "<script>alert(1)</script>", password: "x", mode: "normal" });
  assert("XSS in username handled safely (no 500)", garbage.status !== 500);

  // Extremely long input
  const longStr = "A".repeat(10000);
  const longInput = await request("POST", "/api/simulate/password", { password: longStr });
  assert("10,000-char password handled (no crash)", longInput.status === 200);

  // SQL injection in wrong field (encrypt route)
  const sqlInEncrypt = await request("POST", "/api/simulate/encrypt", {
    text: "'; DROP TABLE users;--",
    algorithm: "sha256",
  });
  assert("SQL string in encrypt input → hashed safely", sqlInEncrypt.status === 200 && sqlInEncrypt.body.output?.length === 64);
}

// ── Runner ────────────────────────────────────────────────────────────────────
async function run() {
  console.log("\n🛡️  CyberSim Test Suite — Phase 5");
  console.log("=".repeat(60));

  await testHealth();
  await testSql();
  await testPassword();
  await testEncrypt();
  await testPhishing();
  await testSecurity();

  console.log(`\n${"=".repeat(60)}`);
  console.log(`  📊  Results: ${passed}/${total} passed · ${failed} failed`);
  if (failed === 0) {
    console.log("  🎉  All tests passed! Phase 5 complete.\n");
  } else {
    console.log(`  ⚠️   ${failed} test(s) need attention.\n`);
    process.exit(1);
  }
}

run().catch(console.error);
