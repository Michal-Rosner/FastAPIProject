import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ROLE_NAMES } from '../auth/permissions';
import Can from '../auth/Can';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="navbar">
        <nav>
          <NavLink to="/" end>משימות</NavLink>
          <NavLink to="/projects">פרויקטים</NavLink>
          <Can permission="users:view">
            <NavLink to="/users">משתמשים</NavLink>
          </Can>
        </nav>
        <div className="navbar-user">
          <span>
            שלום, {user.username} <span className="badge">{ROLE_NAMES[user.role] ?? user.role}</span>
          </span>
          <button className="btn btn-secondary" onClick={() => logout()}>
            התנתקות
          </button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
