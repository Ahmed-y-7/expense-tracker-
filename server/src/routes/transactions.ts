import { Router } from "express";
import { pool } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

// GET /api/transactions  — list the user's transactions, newest first.
// Optional filters via query string: type, category_id, from, to.
// We build the WHERE clause dynamically so each filter is optional.
router.get("/", async (req: AuthRequest, res) => {
  const { type, category_id, from, to } = req.query;
  const params: any[] = [req.userId];
  let where = "t.user_id = $1";

  if (type === "income" || type === "expense") {
    params.push(type);
    where += ` AND t.type = $${params.length}`;
  }
  if (category_id) {
    params.push(category_id);
    where += ` AND t.category_id = $${params.length}`;
  }
  if (from) {
    params.push(from);
    where += ` AND t.occurred_on >= $${params.length}`;
  }
  if (to) {
    params.push(to);
    where += ` AND t.occurred_on <= $${params.length}`;
  }

  const result = await pool.query(
    `SELECT t.id, t.type, t.amount, t.description, t.occurred_on,
            t.category_id, c.name AS category_name
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE ${where}
     ORDER BY t.occurred_on DESC, t.id DESC`,
    params
  );
  res.json(result.rows);
});

// POST /api/transactions  — add an income or expense entry
router.post("/", async (req: AuthRequest, res) => {
  const { type, amount, category_id, description, occurred_on } = req.body;

  if (!type || !amount || !occurred_on) {
    return res.status(400).json({ message: "type, amount and occurred_on are required" });
  }
  if (type !== "income" && type !== "expense") {
    return res.status(400).json({ message: "type must be 'income' or 'expense'" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO transactions (user_id, category_id, type, amount, description, occurred_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, type, amount, description, occurred_on, category_id`,
      [req.userId, category_id || null, type, amount, description || null, occurred_on]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// PUT /api/transactions/:id  — edit an existing entry
router.put("/:id", async (req: AuthRequest, res) => {
  const { type, amount, category_id, description, occurred_on } = req.body;

  try {
    const result = await pool.query(
      `UPDATE transactions
       SET type = $1, amount = $2, category_id = $3, description = $4, occurred_on = $5
       WHERE id = $6 AND user_id = $7
       RETURNING id, type, amount, description, occurred_on, category_id`,
      [type, amount, category_id || null, description || null, occurred_on, req.params.id, req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// DELETE /api/transactions/:id  — remove an entry
router.delete("/:id", async (req: AuthRequest, res) => {
  const result = await pool.query(
    "DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id",
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ message: "Transaction not found" });
  }
  res.json({ message: "Deleted", id: result.rows[0].id });
});

export default router;
