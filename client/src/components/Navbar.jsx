import { useAuth } from '../context/AuthContext';

export default function Navbar({ onAddClick }) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-name">Job Tracker</span>
        </div>

        <div className="navbar-actions">
          {user && (
            <span className="user-greeting" title={user.email}>
              Hi, {user.name}
            </span>
          )}
          {onAddClick && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddClick}>
              + Add Application
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            Log Out
          </button>
        </div>
      </div>
    </header>
  );
}
