import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

// The shell shown on every logged-in page: top bar + the active page via <Outlet/>.
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Expense Tracker</div>
        <nav className="nav">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/transactions">Transactions</NavLink>
          <NavLink to="/budgets">Budgets</NavLink>
          <NavLink to="/recurring">Recurring</NavLink>
        </nav>
        <div className="user">
          <span className="muted">{user?.email}</span>
          <button className="ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
