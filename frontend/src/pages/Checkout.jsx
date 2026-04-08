import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { CreditCard, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useCart } from '../context/CartContext';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || 'pk_test_placeholder');

const INITIAL_ADDRESS = {
  full_name: '', line1: '', line2: '', city: '',
  state: '', postal_code: '', country: 'Romania', phone: '',
};

export default function Checkout() {
  const { cart }   = useCart();
  const navigate   = useNavigate();
  const [addr, setAddr]       = useState(INITIAL_ADDRESS);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.items.length === 0) {
      toast.error('Your cart is empty');
      return navigate('/cart');
    }
    setLoading(true);
    try {
      const { data } = await api.post('/orders/checkout', { shippingAddress: addr });
      // redirect to Stripe Checkout
      if (data.sessionUrl) {
        window.location.href = data.sessionUrl;
      } else {
        const stripe = await stripePromise;
        const { error } = await stripe.redirectToCheckout({ sessionId: data.sessionId });
        if (error) toast.error(error.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed');
      setLoading(false);
    }
  };

  const set = (key, val) => setAddr(a => ({ ...a, [key]: val }));

  const shipping = cart.total >= 100 ? 0 : 9.99;
  const tax      = Number((cart.total * 0.19).toFixed(2));
  const total    = Number((cart.total + shipping + tax).toFixed(2));

  return (
    <div className="page container">
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,4vw,44px)', marginBottom: '40px' }}>
        Checkout
      </h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '48px', alignItems: 'start' }}>
        {/* Address form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '24px' }}>
              Shipping Address
            </h2>
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="form-group">
                <label>Full Name</label>
                <input className="input" value={addr.full_name} onChange={e => set('full_name', e.target.value)} required placeholder="John Doe" />
              </div>
              <div className="form-group">
                <label>Address Line 1</label>
                <input className="input" value={addr.line1} onChange={e => set('line1', e.target.value)} required placeholder="Street and number" />
              </div>
              <div className="form-group">
                <label>Address Line 2 <span style={{ color: 'var(--muted)' }}>(optional)</span></label>
                <input className="input" value={addr.line2} onChange={e => set('line2', e.target.value)} placeholder="Apartment, floor..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>City</label>
                  <input className="input" value={addr.city} onChange={e => set('city', e.target.value)} required placeholder="București" />
                </div>
                <div className="form-group">
                  <label>Postal Code</label>
                  <input className="input" value={addr.postal_code} onChange={e => set('postal_code', e.target.value)} required placeholder="010001" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>County / State</label>
                  <input className="input" value={addr.state} onChange={e => set('state', e.target.value)} placeholder="Ilfov" />
                </div>
                <div className="form-group">
                  <label>Country</label>
                  <input className="input" value={addr.country} onChange={e => set('country', e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label>Phone <span style={{ color: 'var(--muted)' }}>(optional)</span></label>
                <input className="input" value={addr.phone} onChange={e => set('phone', e.target.value)} placeholder="+40 700 000 000" />
              </div>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <CreditCard size={20} color="var(--gold)" />
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px' }}>Payment</h2>
            </div>
            <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Lock size={13} /> You'll be redirected to Stripe's secure checkout page.
            </p>
            <div style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '20px',
              display: 'flex',
              gap: '16px',
              flexWrap: 'wrap',
              alignItems: 'center',
              background: 'var(--bg-soft)',
            }}>
              {['Visa', 'Mastercard', 'American Express', 'Apple Pay', 'Google Pay'].map(m => (
                <span key={m} style={{ fontSize: '12px', padding: '4px 10px', border: '1px solid var(--border)', borderRadius: '2px', color: 'var(--muted)' }}>
                  {m}
                </span>
              ))}
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ justifyContent: 'center' }}>
            <Lock size={16} />
            {loading ? 'Redirecting to Stripe...' : `Pay ${total.toFixed(2)} RON`}
          </button>
        </form>

        {/* Order summary */}
        <div className="card" style={{ position: 'sticky', top: '24px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '20px' }}>Order Summary</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
            {cart.items.map(item => {
              const img = Array.isArray(item.images) ? item.images[0] : null;
              return (
                <div key={item.id} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div style={{ width: '48px', height: '60px', background: 'var(--bg-soft)', borderRadius: '2px', flexShrink: 0, overflow: 'hidden' }}>
                    {img && <img src={img} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</p>
                    <p style={{ fontSize: '12px', color: 'var(--muted)' }}>Qty: {item.quantity}</p>
                  </div>
                  <p style={{ fontSize: '14px', flexShrink: 0 }}>{(item.price * item.quantity).toFixed(2)} RON</p>
                </div>
              );
            })}
          </div>

          <hr className="divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
              <span>Subtotal</span><span style={{ color: 'var(--cream)' }}>{cart.total.toFixed(2)} RON</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
              <span>Shipping</span>
              <span style={{ color: shipping === 0 ? 'var(--success)' : 'var(--cream)' }}>
                {shipping === 0 ? 'FREE' : `${shipping.toFixed(2)} RON`}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
              <span>VAT (19%)</span><span style={{ color: 'var(--cream)' }}>{tax.toFixed(2)} RON</span>
            </div>
          </div>

          <hr className="divider" />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '20px' }}>Total</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--gold)' }}>
              {total.toFixed(2)} RON
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
