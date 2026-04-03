const router = require("express").Router();
const { pool } = require("../config/db");

/**
 * GET /api/simulate/phishing
 * Returns all phishing questions (shuffled)
 * Query params: ?category=email|url&difficulty=1|2|3&limit=5
 */
router.get("/phishing", async (req, res) => {
  const { category, difficulty, limit = 8 } = req.query;

  let query = "SELECT * FROM phishing_questions";
  const params = [];
  const conditions = [];

  if (category)   { conditions.push("category = ?");   params.push(category); }
  if (difficulty) { conditions.push("difficulty = ?"); params.push(Number(difficulty)); }
  if (conditions.length) query += " WHERE " + conditions.join(" AND ");

  query += ` ORDER BY RAND() LIMIT ?`;
  params.push(Number(limit));

  try {
    const [rows] = await pool.query(query, params);
    // Shuffle explanation: don't reveal it until user answers
    const questions = rows.map(({ explanation, is_phishing, ...rest }) => ({
      ...rest,
      is_phishing,    // keep for client-side answer checking
      explanation,    // client hides this until after guess
    }));
    res.json({ questions, total: questions.length });
  } catch (err) {
    console.error("Phishing GET error:", err);
    res.status(500).json({ error: "Failed to load questions" });
  }
});

/**
 * POST /api/simulate/phishing/answer
 * Body: { questionId, userAnswer: true|false }
 * Returns: correct, explanation, is_phishing
 */
router.post("/phishing/answer", async (req, res) => {
  const { questionId, userAnswer } = req.body;

  if (questionId == null || userAnswer == null) {
    return res.status(400).json({ error: "questionId and userAnswer are required" });
  }

  try {
    const [rows] = await pool.query(
      "SELECT id, is_phishing, explanation, category, difficulty FROM phishing_questions WHERE id = ?",
      [questionId]
    );

    if (!rows.length) {
      return res.status(404).json({ error: "Question not found" });
    }

    const q = rows[0];
    const correct = Boolean(q.is_phishing) === Boolean(userAnswer);

    await pool.query(
      "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
      ["phishing", `q:${questionId},answer:${userAnswer}`, correct ? "correct" : "incorrect"]
    ).catch(() => {});

    res.json({
      correct,
      isPhishing  : Boolean(q.is_phishing),
      explanation : q.explanation,
      category    : q.category,
      difficulty  : q.difficulty,
      feedback    : correct
        ? "✅ Correct! Good eye for detail."
        : Boolean(q.is_phishing)
          ? "❌ This was a phishing attempt — you missed it!"
          : "❌ This was legitimate — don't be too cautious!",
    });
  } catch (err) {
    console.error("Phishing answer error:", err);
    res.status(500).json({ error: "Failed to check answer" });
  }
});

/**
 * GET /api/simulate/phishing/stats
 * Returns aggregate answer stats from simulation_logs
 */
router.get("/phishing/stats", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         SUM(result = 'correct')   AS correct,
         SUM(result = 'incorrect') AS incorrect,
         COUNT(*)                  AS total
       FROM simulation_logs
       WHERE simulation_type = 'phishing'`
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Stats unavailable" });
  }
});

module.exports = router;
