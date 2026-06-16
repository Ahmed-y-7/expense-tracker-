import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Category, Transaction, TxType } from "../types";

export interface TransactionInput {
  type: TxType;
  amount: number;
  category_id: number | null;
  description: string;
  occurred_on: string;
}

interface Props {
  categories: Category[];
  editing: Transaction | null;
  onSubmit: (data: TransactionInput) => Promise<void>;
  onCancel: () => void;
}

function today() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

export default function TransactionForm({ categories, editing, onSubmit, onCancel }: Props) {
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // When "editing" changes, fill the form with that transaction (or reset).
  useEffect(() => {
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategoryId(editing.category_id ? String(editing.category_id) : "");
      setDescription(editing.description ?? "");
      setDate(editing.occurred_on);
    } else {
      setType("expense");
      setAmount("");
      setCategoryId("");
      setDescription("");
      setDate(today());
    }
  }, [editing]);

  // Only show categories matching the selected income/expense type.
  const visibleCategories = categories.filter((c) => c.type === type);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setError("Enter an amount greater than 0");
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        type,
        amount: amt,
        category_id: categoryId ? Number(categoryId) : null,
        description,
        occurred_on: date,
      });
      if (!editing) {
        setAmount("");
        setDescription("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card tx-form" onSubmit={handleSubmit}>
      <h2>{editing ? "Edit transaction" : "Add transaction"}</h2>
      {error && <div className="error">{error}</div>}

      <div className="row">
        <label>
          Type
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value as TxType);
              setCategoryId(""); // reset category when switching type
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
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
      </div>

      <label>
        Description
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional"
        />
      </label>

      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : editing ? "Update" : "Add"}
        </button>
        {editing && (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
