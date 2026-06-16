import { useEffect, useState } from "react";
import { api } from "../api";
import type { Category, Transaction, TxType } from "../types";
import TransactionForm from "../components/TransactionForm";
import type { TransactionInput } from "../components/TransactionForm";
import CategoryManager from "../components/CategoryManager";

function formatMoney(value: number | string) {
  return Number(value).toFixed(2);
}

interface Filters {
  type: "" | TxType;
  category_id: string;
  from: string;
  to: string;
}

const emptyFilters: Filters = { type: "", category_id: "", from: "", to: "" };

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Filters>(emptyFilters);

  // Turn the filters object into a query string, skipping empty values.
  function buildQuery(f: Filters) {
    const params = new URLSearchParams();
    if (f.type) params.set("type", f.type);
    if (f.category_id) params.set("category_id", f.category_id);
    if (f.from) params.set("from", f.from);
    if (f.to) params.set("to", f.to);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  async function load() {
    const [tx, cats] = await Promise.all([
      api<Transaction[]>(`/api/transactions${buildQuery(filters)}`),
      api<Category[]>("/api/categories"),
    ]);
    setTransactions(tx);
    setCategories(cats);
    setLoading(false);
  }

  // Reload whenever filters change.
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  async function handleSubmit(data: TransactionInput) {
    if (editing) {
      await api(`/api/transactions/${editing.id}`, { method: "PUT", body: data });
    } else {
      await api("/api/transactions", { method: "POST", body: data });
    }
    setEditing(null);
    await load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this transaction?")) return;
    await api(`/api/transactions/${id}`, { method: "DELETE" });
    await load();
  }

  async function addCategory(name: string, type: TxType) {
    await api("/api/categories", { method: "POST", body: { name, type } });
    await load();
  }

  async function deleteCategory(id: number) {
    if (!confirm("Delete this category? Its transactions will become uncategorized.")) return;
    await api(`/api/categories/${id}`, { method: "DELETE" });
    await load();
  }

  const hasFilters =
    filters.type || filters.category_id || filters.from || filters.to;

  return (
    <div className="tx-layout">
      <div className="tx-main">
        <TransactionForm
          categories={categories}
          editing={editing}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(null)}
        />

        <div className="card">
          <h2>Transactions</h2>

          <div className="filters">
            <select
              value={filters.type}
              onChange={(e) =>
                setFilters({ ...filters, type: e.target.value as Filters["type"] })
              }
            >
              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select
              value={filters.category_id}
              onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
              title="From date"
            />
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              title="To date"
            />
            {hasFilters && (
              <button className="ghost small" onClick={() => setFilters(emptyFilters)}>
                Clear
              </button>
            )}
          </div>

          {loading ? (
            <p className="muted">Loading…</p>
          ) : transactions.length === 0 ? (
            <p className="muted">
              {hasFilters ? "No transactions match these filters." : "No transactions yet. Add your first one above."}
            </p>
          ) : (
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th className="num">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td>{t.occurred_on}</td>
                    <td>{t.description || <span className="muted">—</span>}</td>
                    <td>{t.category_name || <span className="muted">Uncategorized</span>}</td>
                    <td className={`num ${t.type}`}>
                      {t.type === "expense" ? "−" : "+"}
                      {formatMoney(t.amount)}
                    </td>
                    <td className="row-actions">
                      <button className="ghost small" onClick={() => setEditing(t)}>
                        Edit
                      </button>
                      <button className="ghost small" onClick={() => handleDelete(t.id)}>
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

      <aside className="tx-side">
        <CategoryManager categories={categories} onAdd={addCategory} onDelete={deleteCategory} />
      </aside>
    </div>
  );
}
