// ──────────────────────────────────────────────────────────
//  OrderSuccess.jsx
// ──────────────────────────────────────────────────────────
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';

export function OrderSuccess() {
  const { fetchCart } = useCart();
  useEffect(() => { fetchCart(); }, [fetchCart]);

  return (
    <div className="page container" style={{ textAlign: 'center', maxWidth: '560px' }}>
      <CheckCircle size={64} color="var(--success)" style={{ margin: '0 auto 24px' }} />
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '44px', marginBottom: '16px' }}>
        Order Confirmed!
      </h1>
      <p style={{ color: 'var(--muted)', fontSize: '16px', marginBottom: '40px' }}>
        Thank you for your purchase. You'll receive a confirmation email shortly,
        and your order will be processed within 1–2 business days.
      </p>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/orders" className="btn btn-outline">View My Orders</Link>
        <Link to="/shop"   className="btn btn-primary">Continue Shopping</Link>
      </div>
    </div>
  );
}

export default OrderSuccess;
