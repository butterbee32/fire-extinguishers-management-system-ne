/** FEMS - App shell with role-based sidebar navigation and outlet */

import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const navByRole = {
  ADMIN: [
    { to: '/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/extinguishers', label: 'Extinguishers', icon: '🧯' },
    { to: '/users', label: 'Users', icon: '👤' },
    { to: '/inspectors', label: 'Inspectors', icon: '🛡️' },
    { to: '/inspections', label: 'Inspections', icon: '📋' },
    { to: '/maintenance', label: 'Maintenance', icon: '🔧' },
    { to: '/reports', label: 'Reports', icon: '📊' },
    { to: '/activity-logs', label: 'Activity logs', icon: '📜' },
    { to: '/notifications', label: 'Notifications', icon: '🔔' },
    { to: '/profile', label: 'Profile', icon: '👤' },
  ],
  INSPECTOR: [
    { to: '/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/inspections', label: 'My inspections', icon: '📋' },
    { to: '/maintenance', label: 'Maintenance', icon: '🔧' },
    { to: '/notifications', label: 'Notifications', icon: '🔔' },
    { to: '/profile', label: 'Profile', icon: '👤' },
  ],
  USER: [
    { to: '/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/extinguishers', label: 'View extinguishers', icon: '🧯' },
    { to: '/inspections', label: 'Request inspection', icon: '📋' },
    { to: '/reports', label: 'My summary', icon: '📊' },
    { to: '/notifications', label: 'Notifications', icon: '🔔' },
    { to: '/profile', label: 'Profile', icon: '👤' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    const ok = window.confirm('Are you sure you want to logout?');
    if (!ok) return;
    logout().then(() => navigate('/login'));
  };

  const links = navByRole[user?.role] || [];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">🛡️</span>
          <div>
            <strong>TZW LTD</strong>
            <small>FEMS</small>
          </div>
        </div>
        <nav className="sidebar-nav">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <span>{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <h1 className="topbar-title">Fire Extinguisher Management</h1>
          <div className="topbar-user">
            <button type="button" className="btn btn-ghost btn-sm" onClick={toggleTheme}>
              {isDark ? '☀️ Light' : '🌙 Dark'}
            </button>
            <span className={`role-badge role-${user?.role?.toLowerCase()}`}>{user?.role}</span>
            <span className="user-name">
              {user?.firstName} {user?.lastName}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
