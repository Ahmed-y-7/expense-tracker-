import { Router } from "express";
import { pool } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

// GET /api/summary/totals?month=YYYY-MM
// Headline numbers: total income, total expense, and balance.
// FILTER (WHERE ...) lets one query compute both sums at once.
router.get("/totals", async (req: AuthRequest, res) => {
  const { month } = req.query;
  const params: any[] = [req.userId];
  let where = "user_id = $1";

  if (month) {
    params.push(month);
    where += ` AND to_char(occurred_on, 'YYYY-MM') = $${params.length}`;
  }

  const result = await pool.query(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::float  AS income,
       COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::float AS expense
     FROM transactions
     WHERE ${where}`,
    params
  );

  const row = result.rows[0];
  res.json({
    income: row.income,
    expense: row.expense,
    balance: row.income - row.expense,
  });
});

// GET /api/summary/by-category?type=expense&month=YYYY-MM
// Totals grouped by category — feeds a pie or bar chart.
router.get("/by-category", async (req: AuthRequest, res) => {
  const { type, month } = req.query;
  const params: any[] = [req.userId];
  let where = "t.user_id = $1";

  if (type === "income" || type === "expense") {
    params.push(type);
    where += ` AND t.type = $${params.length}`;
  }
  if (month) {
    params.push(month);
    where += ` AND to_char(t.occurred_on, 'YYYY-MM') = $${params.length}`;
  }

  const result = await pool.query(
    `SELECT COALESCE(c.name, 'Uncategorized') AS category_name,
            SUM(t.amount)::float AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE ${where}
     GROUP BY c.name
     ORDER BY total DESC`,
    params
  );
  res.json(result.rows);
});

// GET /api/summary/monthly
// Income vs expense per month — feeds the trend chart.
// date_trunc groups all entries in the same month together.
router.get("/monthly", async (req: AuthRequest, res) => {
  const result = await pool.query(
    `SELECT to_char(date_trunc('month', occurred_on), 'YYYY-MM') AS month,
            COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::float  AS income,
            COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::float AS expense
     FROM transactions
     WHERE user_id = $1
     GROUP BY date_trunc('month', occurred_on)
     ORDER BY month`,
    [req.userId]
  );
  res.json(result.rows);
});

export default router;
