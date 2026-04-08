import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import api from '../api/axios';

const STATUS_COLOR = {
  pending:    'badge-muted',
  confirmed:  'badge-gold',
  processing: 'badge-gold',
  shipped:    'badge-success',
  delivered:  'badge-success',
  cancelled:  'badge-danger',
  refunded:   'badge-danger',
};

export default function Orders() {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders/my')
      .then(r => setOrders(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  return (
    <div className="page container" style={{ maxWidth: '800px' }}>
      <div className="section-header">
        <h1 className="section-title">My Orders</h1>
      </div>

      {orders.length === 0 ? (
        <div className="empty-state">
          <Package size={48} style={{ margin: '0 auto 16px', color: 'var(--muted)' }} />
          <h3>No orders yet</h3>
          <p>Your order history will appear here.</p>
          <Link to="/shop" className="btn btn-primary" style={{ marginTop: '24px' }}>Start Shopping</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {orders.map(order => (
            <Link key={order.id} to={`/orders/${order.id}`} style={{ textDecoration: 'none' }}>
              <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: '16px', transition: 'var(--transition)' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--gold-dark)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '18px' }}>
                      Order #{order.id.slice(-8).toUpperCase()}
                    </p>
                    <span className={`badge ${STATUS_COLOR[order.status] || 'badge-muted'}`}>
                      {order.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
                    {new Date(order.created_at).toLocaleDateString('ro-RO', { year: 'numeric', month: 'long', day: 'numeric' })}
                    {' · '}
                    {order.items?.length || 0} items
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--gold)' }}>
                    {Number(order.total).toFixed(2)} RON
                  </p>
                  <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
                    {order.payment_status}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
