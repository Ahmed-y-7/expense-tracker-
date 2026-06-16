import { useState } from "react";
import type { FormEvent } from "react";
import type { Category, TxType } from "../types";

interface Props {
  categories: Category[];
  onAdd: (name: string, type: TxType) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function CategoryManager({ categories, onAdd, onDelete }: Props) {
  const [name, setName] = useState("");
  const [type, setType] = useState<TxType>("expense");

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await onAdd(name.trim(), type);
    setName("");
  }

  return (
    <div className="card">
      <h2>Categories</h2>
      <form className="cat-form" onSubmit={handleAdd}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category"
        />
        <select value={type} onChange={(e) => setType(e.target.value as TxType)}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <button type="submit">Add</button>
      </form>

      <ul className="cat-list">
        {categories.length === 0 && <li className="muted">No categories yet.</li>}
        {categories.map((c) => (
          <li key={c.id}>
            <span>
              <span className={`pill ${c.type}`}>{c.type}</span> {c.name}
            </span>
            <button className="ghost small" onClick={() => onDelete(c.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
