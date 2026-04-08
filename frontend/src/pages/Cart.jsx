import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Cart() {
  const { cart, updateItem, removeItem, clearCart } = useCart();
  const { user }    = useAuth();
  const navigate    = useNavigate();

  const handleUpdate = async (id, qty) => {
    try { await updateItem(id, qty); }
    catch { toast.error('Error updating cart'); }
  };

  const handleRemove = async (id) => {
    try { await removeItem(id); toast.success('Item removed'); }
    catch { toast.error('Error removing item'); }
  };

  if (!user) {
    return (
      <div className="page container empty-state">
        <ShoppingBag size={48} style={{ margin: '0 auto 16px', color: 'var(--muted)' }} />
        <h3>Sign in to view your cart</h3>
        <p>Your cart items are saved when you're logged in.</p>
        <Link to="/login" className="btn btn-primary" style={{ marginTop: '24px' }}>Sign In</Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="page container empty-state">
        <ShoppingBag size={48} style={{ margin: '0 auto 16px', color: 'var(--muted)' }} />
        <h3>Your cart is empty</h3>
        <p>Discover our curated collection of premium products.</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: '24px' }}>Start Shopping</Link>
      </div>
    );
  }

  const shipping = cart.total >= 100 ? 0 : 9.99;
  const tax      = Number((cart.total * 0.19).toFixed(2));
  const total    = Number((cart.total + shipping + tax).toFixed(2));

  return (
    <div className="page container">
      <div className="section-header">
        <h1 className="section-title">Your Cart</h1>
        <button onClick={clearCart} className="btn btn-ghost btn-sm">
          <Trash2 size={14} /> Clear All
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '40px', alignItems: 'start' }}>
        {/* Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {cart.items.map(item => {
            const img = Array.isArray(item.images) ? item.images[0] : item.images?.[0];
            return (
              <div key={item.id} className="card" style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: '20px', alignItems: 'center', padding: '20px' }}>
                {/* Image */}
                <div style={{ width: '80px', height: '100px', background: 'var(--bg-soft)', borderRadius: 'var(--radius)', overflow: 'hidden', flexShrink: 0 }}>
                  {img ? (
                    <img src={img} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ShoppingBag size={24} color="var(--border)" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div>
                  <Link to={`/shop/${item.slug}`} style={{ fontFamily: 'var(--font-display)', fontSize: '18px', display: 'block', marginBottom: '6px' }}>
                    {item.name}
                  </Link>
                  <p style={{ color: 'var(--gold)', fontSize: '15px' }}>{Number(item.price).toFixed(2)} RON</p>
                  {item.stock < 5 && (
                    <p style={{ color: 'var(--danger)', fontSize: '12px', marginTop: '4px' }}>Only {item.stock} left!</p>
                  )}
                </div>

                {/* Qty + Remove */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--cream)' }}>
                    {(Number(item.price) * item.quantity).toFixed(2)} RON
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
                    <button onClick={() => handleUpdate(item.id, item.quantity - 1)}
                      style={{ width: '32px', height: '36px', background: 'none', border: 'none', color: 'var(--cream)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Minus size={12} />
                    </button>
                    <span style={{ width: '40px', textAlign: 'center', fontSize: '14px' }}>{item.quantity}</span>
                    <button onClick={() => handleUpdate(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      style={{ width: '32px', height: '36px', background: 'none', border: 'none', color: 'var(--cream)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Plus size={12} />
                    </button>
                  </div>
                  <button onClick={() => handleRemove(item.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                    <Trash2 size={12} /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="card" style={{ position: 'sticky', top: '24px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', marginBottom: '24px' }}>Order Summary</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
              <span>Subtotal ({cart.count} items)</span>
              <span style={{ color: 'var(--cream)' }}>{cart.total.toFixed(2)} RON</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
              <span>Shipping</span>
              <span style={{ color: shipping === 0 ? 'var(--success)' : 'var(--cream)' }}>
                {shipping === 0 ? 'FREE' : `${shipping.toFixed(2)} RON`}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
              <span>VAT (19%)</span>
              <span style={{ color: 'var(--cream)' }}>{tax.toFixed(2)} RON</span>
            </div>
          </div>

          <hr className="divider" />

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '22px' }}>Total</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--gold)' }}>
              {total.toFixed(2)} RON
            </span>
          </div>

          {shipping > 0 && (
            <p style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '16px', textAlign: 'center' }}>
              Add {(100 - cart.total).toFixed(2)} RON more for free shipping
            </p>
          )}

          <button onClick={() => navigate('/checkout')} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            Proceed to Checkout <ArrowRight size={16} />
          </button>

          <Link to="/shop" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: '12px' }}>
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
