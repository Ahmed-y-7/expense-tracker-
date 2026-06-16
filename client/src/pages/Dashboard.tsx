import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

interface Totals {
  income: number;
  expense: number;
  balance: number;
}
interface CategoryTotal {
  category_name: string;
  total: number;
}
interface MonthlyRow {
  month: string;
  income: number;
  expense: number;
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7); // "YYYY-MM"
}

function money(n: number) {
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const COLORS = [
  "#4f46e5", "#16a34a", "#dc2626", "#f59e0b",
  "#0ea5e9", "#a855f7", "#ec4899", "#14b8a6",
];

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonth());
  const [totals, setTotals] = useState<Totals | null>(null);
  const [byCategory, setByCategory] = useState<CategoryTotal[]>([]);
  const [monthly, setMonthly] = useState<MonthlyRow[]>([]);

  // Month-specific data: refetch whenever the selected month changes.
  useEffect(() => {
    api<Totals>(`/api/summary/totals?month=${month}`).then(setTotals);
    api<CategoryTotal[]>(`/api/summary/by-category?type=expense&month=${month}`).then(
      setByCategory
    );
  }, [month]);

  // Monthly trend: load once.
  useEffect(() => {
    api<MonthlyRow[]>("/api/summary/monthly").then(setMonthly);
  }, []);

  return (
    <div className="dashboard">
      <div className="dash-head">
        <h1>Dashboard</h1>
        <label className="month-pick">
          Month
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
      </div>

      <div className="cards">
        <div className="card stat">
          <span className="muted">Income</span>
          <strong className="income">{totals ? money(totals.income) : "—"}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Expense</span>
          <strong className="expense">{totals ? money(totals.expense) : "—"}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Balance</span>
          <strong>{totals ? money(totals.balance) : "—"}</strong>
        </div>
      </div>

      <div className="charts">
        <div className="card">
          <h2>Spending by category ({month})</h2>
          {byCategory.length === 0 ? (
            <p className="muted">No expenses this month.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="total"
                  nameKey="category_name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {byCategory.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => money(Number(value))} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2>Income vs expense by month</h2>
          {monthly.length === 0 ? (
            <p className="muted">No data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthly}>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => money(Number(value))} />
                <Legend />
                <Bar dataKey="income" fill="#16a34a" />
                <Bar dataKey="expense" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
