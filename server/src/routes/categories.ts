import { Router } from "express";
import { pool } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

// Every route below requires a valid token.
router.use(requireAuth);

// GET /api/categories  — list the current user's categories
router.get("/", async (req: AuthRequest, res) => {
  const result = await pool.query(
    "SELECT id, name, type, created_at FROM categories WHERE user_id = $1 ORDER BY name",
    [req.userId]
  );
  res.json(result.rows);
});

// POST /api/categories  — create a category
router.post("/", async (req: AuthRequest, res) => {
  const { name, type } = req.body;

  if (!name || !type) {
    return res.status(400).json({ message: "name and type are required" });
  }
  if (type !== "income" && type !== "expense") {
    return res.status(400).json({ message: "type must be 'income' or 'expense'" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO categories (user_id, name, type)
       VALUES ($1, $2, $3)
       RETURNING id, name, type, created_at`,
      [req.userId, name, type]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// DELETE /api/categories/:id  — delete one of the user's categories
router.delete("/:id", async (req: AuthRequest, res) => {
  const result = await pool.query(
    "DELETE FROM categories WHERE id = $1 AND user_id = $2 RETURNING id",
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ message: "Category not found" });
  }
  res.json({ message: "Deleted", id: result.rows[0].id });
});

export default router;
