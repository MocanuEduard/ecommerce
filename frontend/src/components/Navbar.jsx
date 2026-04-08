import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout }  = useAuth();
  const { cart }          = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [open,     setOpen]     = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); setUserMenu(false); }, [location]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-inner">
        {/* Logo */}
        <Link to="/" className="nav-logo">
          <span className="logo-text">LUXE</span>
        </Link>

        {/* Desktop links */}
        <ul className="nav-links">
          <li><Link to="/"     className={location.pathname === '/'     ? 'active' : ''}>Home</Link></li>
          <li><Link to="/shop" className={location.pathname.startsWith('/shop') ? 'active' : ''}>Shop</Link></li>
          {user?.role === 'admin' && (
            <li><Link to="/admin" style={{ color: 'var(--gold)' }}>Admin</Link></li>
          )}
        </ul>

        {/* Icons */}
        <div className="nav-icons">
          {/* Cart */}
          <Link to="/cart" className="nav-icon-btn">
            <ShoppingBag size={20} />
            {cart.count > 0 && <span className="cart-badge">{cart.count}</span>}
          </Link>

          {/* User */}
          {user ? (
            <div className="user-menu-wrap">
              <button className="nav-icon-btn" onClick={() => setUserMenu(!userMenu)}>
                <div className="nav-avatar">{user.name?.charAt(0).toUpperCase()}</div>
              </button>
              {userMenu && (
                <div className="user-dropdown fade-in">
                  <div className="dropdown-name">{user.name}</div>
                  <div className="dropdown-email">{user.email}</div>
                  <hr className="divider" style={{ margin: '8px 0' }} />
                  <Link to="/profile"   className="dropdown-item"><User    size={15} /> Profile</Link>
                  <Link to="/orders"    className="dropdown-item"><ShoppingBag size={15} /> My Orders</Link>
                  {user.role === 'admin' && (
                    <Link to="/admin"   className="dropdown-item"><Settings size={15} /> Admin Panel</Link>
                  )}
                  <button onClick={handleLogout} className="dropdown-item danger">
                    <LogOut size={15} /> Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="nav-icon-btn"><User size={20} /></Link>
          )}

          {/* Mobile hamburger */}
          <button className="hamburger" onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="mobile-menu fade-in">
          <Link to="/">Home</Link>
          <Link to="/shop">Shop</Link>
          <Link to="/cart">Cart ({cart.count})</Link>
          {user ? (
            <>
              <Link to="/profile">Profile</Link>
              <Link to="/orders">My Orders</Link>
              {user.role === 'admin' && <Link to="/admin">Admin Panel</Link>}
              <button onClick={handleLogout}>Log Out</button>
            </>
          ) : (
            <>
              <Link to="/login">Log In</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
