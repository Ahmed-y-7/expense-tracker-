import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./db";
import authRouter from "./routes/auth";
import categoriesRouter from "./routes/categories";
import transactionsRouter from "./routes/transactions";
import summaryRouter from "./routes/summary";
import budgetsRouter from "./routes/budgets";
import recurringRouter from "./routes/recurring";
import { requireAuth, AuthRequest } from "./middleware/auth";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "Server is running" });
});

app.get("/api/db-check", async (_req, res) => {
  try {
    const result = await pool.query("SELECT now()");
    res.json({ status: "ok", dbTime: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error", message: "DB connection failed" });
  }
});

// Authentication routes: /api/auth/signup and /api/auth/login
app.use("/api/auth", authRouter);

// Core data routes (each requires a valid token, enforced inside the router)
app.use("/api/categories", categoriesRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/summary", summaryRouter);
app.use("/api/budgets", budgetsRouter);
app.use("/api/recurring", recurringRouter);

// A protected route to prove the token works — returns the current user.
app.get("/api/me", requireAuth, async (req: AuthRequest, res) => {
  const result = await pool.query(
    "SELECT id, email, created_at FROM users WHERE id = $1",
    [req.userId]
  );
  res.json(result.rows[0]);
});

// Anything not matched above → clean 404 JSON.
app.use((_req, res) => {
  res.status(404).json({ message: "Not found" });
});

// Central error handler. Express recognizes it by its 4 arguments.
// Any error thrown in a route lands here as JSON instead of an HTML stack trace.
app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
