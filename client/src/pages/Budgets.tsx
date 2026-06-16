import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import type { Category } from "../types";

interface Budget {
  id: number;
  category_id: number;
  category_name: string;
  amount: number;
  spent: number;
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function money(n: number) {
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function Budgets() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [month, setMonth] = useState(currentMonth());
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");

  async function load() {
    const [b, cats] = await Promise.all([
      api<Budget[]>(`/api/budgets?month=${month}`),
      api<Category[]>("/api/categories"),
    ]);
    setBudgets(b);
    setCategories(cats);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  // Only expense categories can have a budget.
  const expenseCategories = categories.filter((c) => c.type === "expense");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!categoryId || !amount) return;
    await api("/api/budgets", {
      method: "POST",
      body: { category_id: Number(categoryId), amount: Number(amount) },
    });
    setCategoryId("");
    setAmount("");
    await load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Remove this budget?")) return;
    await api(`/api/budgets/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="dashboard">
      <div className="dash-head">
        <h1>Budgets</h1>
        <label className="month-pick">
          Month
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
      </div>

      <form className="card budget-form" onSubmit={handleSubmit}>
        <label>
          Category
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
            <option value="">Choose an expense category…</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Monthly limit
          <input
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>
        <button type="submit">Set budget</button>
      </form>

      <div className="card">
        <h2>This month ({month})</h2>
        {budgets.length === 0 ? (
          <p className="muted">
            No budgets yet. Add one above. (You need at least one expense category.)
          </p>
        ) : (
          <ul className="budget-list">
            {budgets.map((b) => {
              const pct = b.amount > 0 ? Math.min((b.spent / b.amount) * 100, 100) : 0;
              const over = b.spent > b.amount;
              return (
                <li key={b.id}>
                  <div className="budget-row">
                    <span>{b.category_name}</span>
                    <span className={over ? "expense" : "muted"}>
                      {money(b.spent)} / {money(b.amount)}
                    </span>
                  </div>
                  <div className="bar">
                    <div
                      className={`bar-fill ${over ? "over" : ""}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="budget-actions">
                    <button className="ghost small" onClick={() => handleDelete(b.id)}>
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
