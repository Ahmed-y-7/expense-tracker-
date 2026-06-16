import { Router } from "express";
import { pool } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

function currentMonth() {
  return new Date().toISOString().slice(0, 7); // "YYYY-MM"
}

// GET /api/budgets?month=YYYY-MM
// Returns each budget plus how much has been spent in that category this month.
// The correlated subquery computes "spent" per budget row.
router.get("/", async (req: AuthRequest, res) => {
  const month = (req.query.month as string) || currentMonth();

  const result = await pool.query(
    `SELECT b.id,
            b.category_id,
            c.name AS category_name,
            b.amount::float AS amount,
            COALESCE((
              SELECT SUM(t.amount)
              FROM transactions t
              WHERE t.user_id = b.user_id
                AND t.category_id = b.category_id
                AND t.type = 'expense'
                AND to_char(t.occurred_on, 'YYYY-MM') = $2
            ), 0)::float AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     WHERE b.user_id = $1
     ORDER BY c.name`,
    [req.userId, month]
  );
  res.json(result.rows);
});

// POST /api/budgets  — set (or update) the budget for a category.
// ON CONFLICT turns this into an upsert thanks to the UNIQUE(user_id, category_id).
router.post("/", async (req: AuthRequest, res) => {
  const { category_id, amount } = req.body;

  if (!category_id || !amount || Number(amount) <= 0) {
    return res.status(400).json({ message: "category_id and a positive amount are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO budgets (user_id, category_id, amount)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, category_id)
       DO UPDATE SET amount = EXCLUDED.amount
       RETURNING id, category_id, amount::float AS amount`,
      [req.userId, category_id, amount]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// DELETE /api/budgets/:id
router.delete("/:id", async (req: AuthRequest, res) => {
  const result = await pool.query(
    "DELETE FROM budgets WHERE id = $1 AND user_id = $2 RETURNING id",
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ message: "Budget not found" });
  }
  res.json({ message: "Deleted", id: result.rows[0].id });
});

export default router;
