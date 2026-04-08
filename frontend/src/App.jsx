import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar        from './components/Navbar';
import Footer        from './components/Footer';
import Home          from './pages/Home';
import Shop          from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart          from './pages/Cart';
import Checkout      from './pages/Checkout';
import OrderSuccess  from './pages/OrderSuccess';
import Orders        from './pages/Orders';
import OrderDetail   from './pages/OrderDetail';
import Login         from './pages/Login';
import Register      from './pages/Register';
import Profile       from './pages/Profile';
// Admin
import AdminLayout   from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts  from './pages/admin/AdminProducts';
import AdminProductForm from './pages/admin/AdminProductForm';
import AdminOrders    from './pages/admin/AdminOrders';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  return user ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!user)               return <Navigate to="/login"  replace />;
  if (user.role !== 'admin') return <Navigate to="/"    replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Admin routes (no public navbar/footer) */}
      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index           element={<AdminDashboard />} />
        <Route path="products"        element={<AdminProducts />} />
        <Route path="products/new"    element={<AdminProductForm />} />
        <Route path="products/:id"    element={<AdminProductForm />} />
        <Route path="orders"          element={<AdminOrders />} />
      </Route>

      {/* Public routes */}
      <Route path="/*" element={
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/"              element={<Home />} />
              <Route path="/shop"          element={<Shop />} />
              <Route path="/shop/:slug"    element={<ProductDetail />} />
              <Route path="/login"         element={<Login />} />
              <Route path="/register"      element={<Register />} />
              <Route path="/cart"          element={<Cart />} />
              <Route path="/order-success" element={<PrivateRoute><OrderSuccess /></PrivateRoute>} />
              <Route path="/orders"        element={<PrivateRoute><Orders /></PrivateRoute>} />
              <Route path="/orders/:id"    element={<PrivateRoute><OrderDetail /></PrivateRoute>} />
              <Route path="/profile"       element={<PrivateRoute><Profile /></PrivateRoute>} />
              <Route path="/checkout"      element={<PrivateRoute><Checkout /></PrivateRoute>} />
            </Routes>
          </main>
          <Footer />
        </div>
      } />
    </Routes>
  );
}
