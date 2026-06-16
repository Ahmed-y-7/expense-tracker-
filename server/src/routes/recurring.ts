import { Router } from "express";
import { pool } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

function today() {
  return new Date().toISOString().slice(0, 10);
}

// Move a "YYYY-MM-DD" date forward by one period. We use UTC math to avoid
// timezone drift shifting the day.
function advance(dateStr: string, frequency: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  if (frequency === "weekly") {
    d.setUTCDate(d.getUTCDate() + 7);
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1); // monthly
  }
  return d.toISOString().slice(0, 10);
}

// GET /api/recurring  — list the user's recurring rules
router.get("/", async (req: AuthRequest, res) => {
  const result = await pool.query(
    `SELECT r.id, r.type, r.amount::float AS amount, r.description,
            r.frequency, r.next_run, r.active,
            r.category_id, c.name AS category_name
     FROM recurring r
     LEFT JOIN categories c ON c.id = r.category_id
     WHERE r.user_id = $1
     ORDER BY r.next_run`,
    [req.userId]
  );
  res.json(result.rows);
});

// POST /api/recurring  — create a rule
router.post("/", async (req: AuthRequest, res) => {
  const { type, amount, category_id, description, frequency, next_run } = req.body;

  if (!type || !amount || !frequency || !next_run) {
    return res
      .status(400)
      .json({ message: "type, amount, frequency and next_run are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO recurring (user_id, category_id, type, amount, description, frequency, next_run)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, type, amount::float AS amount, description, frequency, next_run, category_id`,
      [req.userId, category_id || null, type, amount, description || null, frequency, next_run]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// DELETE /api/recurring/:id
router.delete("/:id", async (req: AuthRequest, res) => {
  const result = await pool.query(
    "DELETE FROM recurring WHERE id = $1 AND user_id = $2 RETURNING id",
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ message: "Recurring rule not found" });
  }
  res.json({ message: "Deleted", id: result.rows[0].id });
});

// POST /api/recurring/run  — generate any transactions that are now due.
// For each active rule, create a transaction for every period up to today,
// advancing next_run each time.
router.post("/run", async (req: AuthRequest, res) => {
  const now = today();

  const rules = await pool.query(
    `SELECT * FROM recurring
     WHERE user_id = $1 AND active = true AND next_run <= $2`,
    [req.userId, now]
  );

  let created = 0;

  for (const rule of rules.rows) {
    let next: string = rule.next_run; // "YYYY-MM-DD" string thanks to our date parser

    while (next <= now) {
      await pool.query(
        `INSERT INTO transactions (user_id, category_id, type, amount, description, occurred_on)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [req.userId, rule.category_id, rule.type, rule.amount, rule.description, next]
      );
      created++;
      next = advance(next, rule.frequency);
    }

    await pool.query("UPDATE recurring SET next_run = $1 WHERE id = $2", [next, rule.id]);
  }

  res.json({ created });
});

export default router;
