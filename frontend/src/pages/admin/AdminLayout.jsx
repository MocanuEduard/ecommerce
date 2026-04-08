import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart,
  LogOut, ExternalLink, Store,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './AdminLayout.css';

const NAV = [
  { to: '/admin',          label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
  { to: '/admin/products', label: 'Products',  icon: <Package size={18} /> },
  { to: '/admin/orders',   label: 'Orders',    icon: <ShoppingCart size={18} /> },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-logo">
          <span className="admin-logo-mark">L</span>
          <span className="admin-logo-text">LUXE<br /><small>Admin Panel</small></span>
        </div>

        <nav className="admin-nav">
          {NAV.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              {n.icon}
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <a href="/" target="_blank" rel="noreferrer" className="admin-nav-link">
            <ExternalLink size={16} /> <span>View Store</span>
          </a>
          <div className="admin-user">
            <div className="admin-avatar">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="admin-user-info">
              <p>{user?.name}</p>
              <p style={{ color: 'var(--muted)', fontSize: '11px' }}>Administrator</p>
            </div>
          </div>
          <button onClick={handleLogout} className="admin-nav-link" style={{ width: '100%', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}>
            <LogOut size={16} /> <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
