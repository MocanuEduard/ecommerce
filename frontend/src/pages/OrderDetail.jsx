import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Package } from 'lucide-react';
import api from '../api/axios';

const STATUS_COLOR = {
  pending: 'badge-muted', confirmed: 'badge-gold', processing: 'badge-gold',
  shipped: 'badge-success', delivered: 'badge-success',
  cancelled: 'badge-danger', refunded: 'badge-danger',
};

const STATUS_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const [order,   setOrder]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(r => setOrder(r.data))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!order)  return (
    <div className="page container empty-state">
      <h3>Order not found</h3>
      <Link to="/orders" className="btn btn-outline" style={{ marginTop: '20px' }}>Back to Orders</Link>
    </div>
  );

  const addr     = order.shipping_address;
  const stepIdx  = STATUS_STEPS.indexOf(order.status);
  const isCancelled = ['cancelled','refunded'].includes(order.status);

  return (
    <div className="page container" style={{ maxWidth: '800px' }}>
      <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--muted)', fontSize: '13px', marginBottom: '32px' }}>
        <ArrowLeft size={14} /> Back to Orders
      </Link>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '40px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px,4vw,36px)', marginBottom: '8px' }}>
            Order #{order.id.slice(-8).toUpperCase()}
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '14px' }}>
            Placed on {new Date(order.created_at).toLocaleDateString('ro-RO', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <span className={`badge ${STATUS_COLOR[order.status] || 'badge-muted'}`} style={{ fontSize: '13px', padding: '6px 14px' }}>
          {order.status.toUpperCase()}
        </span>
      </div>

      {/* Progress tracker */}
      {!isCancelled && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 0, position: 'relative' }}>
            {STATUS_STEPS.map((step, i) => (
              <div key={step} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                {i < STATUS_STEPS.length - 1 && (
                  <div style={{
                    position: 'absolute', top: '14px', left: '50%', width: '100%', height: '2px',
                    background: i < stepIdx ? 'var(--gold)' : 'var(--border)',
                    zIndex: 0,
                  }} />
                )}
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  background: i <= stepIdx ? 'var(--gold)' : 'var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '12px', fontWeight: '600',
                  color: i <= stepIdx ? '#0c0b09' : 'var(--muted)',
                  marginBottom: '8px', position: 'relative', zIndex: 1,
                }}>
                  {i < stepIdx ? '✓' : i + 1}
                </div>
                <span style={{ fontSize: '11px', textTransform: 'capitalize', color: i <= stepIdx ? 'var(--cream)' : 'var(--muted)', textAlign: 'center' }}>
                  {step}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Shipping address */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', marginBottom: '16px', color: 'var(--gold)' }}>
            Shipping Address
          </h3>
          <div style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.8' }}>
            <p style={{ color: 'var(--cream)', fontWeight: '500' }}>{addr.full_name}</p>
            <p>{addr.line1}</p>
            {addr.line2 && <p>{addr.line2}</p>}
            <p>{addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.postal_code}</p>
            <p>{addr.country}</p>
            {addr.phone && <p style={{ marginTop: '8px' }}>{addr.phone}</p>}
          </div>
        </div>

        {/* Payment summary */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', marginBottom: '16px', color: 'var(--gold)' }}>
            Payment Summary
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>Subtotal</span>
              <span style={{ color: 'var(--cream)' }}>{Number(order.subtotal).toFixed(2)} RON</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>Shipping</span>
              <span style={{ color: Number(order.shipping_cost) === 0 ? 'var(--success)' : 'var(--cream)' }}>
                {Number(order.shipping_cost) === 0 ? 'FREE' : `${Number(order.shipping_cost).toFixed(2)} RON`}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>VAT (19%)</span>
              <span style={{ color: 'var(--cream)' }}>{Number(order.tax).toFixed(2)} RON</span>
            </div>
            <hr className="divider" style={{ margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px' }}>Total</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--gold)' }}>
                {Number(order.total).toFixed(2)} RON
              </span>
            </div>
            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className={`badge ${order.payment_status === 'paid' ? 'badge-success' : 'badge-muted'}`}>
                {order.payment_status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="card">
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', marginBottom: '20px' }}>
          Items ({order.items?.length || 0})
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {order.items?.map(item => (
            <div key={item.id} style={{ display: 'flex', gap: '16px', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border-soft)' }}>
              <div style={{ width: '64px', height: '80px', background: 'var(--bg-soft)', borderRadius: 'var(--radius)', overflow: 'hidden', flexShrink: 0 }}>
                {item.image_url
                  ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Package size={20} color="var(--border)" /></div>
                }
              </div>
              <div style={{ flex: 1 }}>
                {item.product_id
                  ? <Link to={`/shop/${item.product_id}`} style={{ fontFamily: 'var(--font-display)', fontSize: '17px', display: 'block', marginBottom: '4px' }}>{item.name}</Link>
                  : <p style={{ fontFamily: 'var(--font-display)', fontSize: '17px', marginBottom: '4px' }}>{item.name}</p>
                }
                <p style={{ fontSize: '13px', color: 'var(--muted)' }}>Qty: {item.quantity} × {Number(item.price).toFixed(2)} RON</p>
              </div>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--gold)', flexShrink: 0 }}>
                {(Number(item.price) * item.quantity).toFixed(2)} RON
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
