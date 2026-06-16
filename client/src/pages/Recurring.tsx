import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import type { Category, TxType } from "../types";

type Frequency = "weekly" | "monthly";

interface RecurringRule {
  id: number;
  type: TxType;
  amount: number;
  description: string | null;
  frequency: Frequency;
  next_run: string;
  category_id: number | null;
  category_name: string | null;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function money(n: number) {
  return Number(n).toFixed(2);
}

export default function Recurring() {
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [nextRun, setNextRun] = useState(today());
  const [message, setMessage] = useState("");

  async function load() {
    const [r, cats] = await Promise.all([
      api<RecurringRule[]>("/api/recurring"),
      api<Category[]>("/api/categories"),
    ]);
    setRules(r);
    setCategories(cats);
  }

  useEffect(() => {
    load();
  }, []);

  const visibleCategories = categories.filter((c) => c.type === type);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await api("/api/recurring", {
      method: "POST",
      body: {
        type,
        amount: Number(amount),
        category_id: categoryId ? Number(categoryId) : null,
        description,
        frequency,
        next_run: nextRun,
      },
    });
    setAmount("");
    setDescription("");
    await load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this recurring rule?")) return;
    await api(`/api/recurring/${id}`, { method: "DELETE" });
    await load();
  }

  async function runDue() {
    const res = await api<{ created: number }>("/api/recurring/run", { method: "POST" });
    setMessage(
      res.created === 0
        ? "Nothing was due — no transactions created."
        : `Created ${res.created} transaction(s) from your recurring rules.`
    );
    await load();
  }

  return (
    <div className="dashboard">
      <div className="dash-head">
        <h1>Recurring</h1>
        <button onClick={runDue}>Run due now</button>
      </div>

      {message && <div className="card muted">{message}</div>}

      <form className="card tx-form" onSubmit={handleSubmit}>
        <h2>New recurring rule</h2>
        <div className="row">
          <label>
            Type
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as TxType);
                setCategoryId("");
              }}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label>
            Amount
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="row">
          <label>
            Category
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Uncategorized</option>
              {visibleCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Frequency
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
            </select>
          </label>
        </div>
        <div className="row">
          <label>
            Starts on
            <input
              type="date"
              value={nextRun}
              onChange={(e) => setNextRun(e.target.value)}
              required
            />
          </label>
          <label>
            Description
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
            />
          </label>
        </div>
        <div className="actions">
          <button type="submit">Add rule</button>
        </div>
      </form>

      <div className="card">
        <h2>Your rules</h2>
        {rules.length === 0 ? (
          <p className="muted">No recurring rules yet.</p>
        ) : (
          <table className="tx-table">
            <thead>
              <tr>
                <th>Next run</th>
                <th>Description</th>
                <th>Category</th>
                <th>Frequency</th>
                <th className="num">Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id}>
                  <td>{r.next_run}</td>
                  <td>{r.description || <span className="muted">—</span>}</td>
                  <td>{r.category_name || <span className="muted">Uncategorized</span>}</td>
                  <td>{r.frequency}</td>
                  <td className={`num ${r.type}`}>
                    {r.type === "expense" ? "−" : "+"}
                    {money(r.amount)}
                  </td>
                  <td className="row-actions">
                    <button className="ghost small" onClick={() => handleDelete(r.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
