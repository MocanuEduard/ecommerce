import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingBag, Star, ArrowLeft, Minus, Plus, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ProductDetail() {
  const { slug }   = useParams();
  const { addToCart } = useCart();
  const { user }   = useAuth();

  const [product,  setProduct]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [qty,      setQty]      = useState(1);
  const [imgIdx,   setImgIdx]   = useState(0);
  const [adding,   setAdding]   = useState(false);
  const [review,   setReview]   = useState({ rating: 5, title: '', body: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get(`/products/${slug}`)
      .then(r => setProduct(r.data))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleAdd = async () => {
    if (!product) return;
    setAdding(true);
    try {
      await addToCart(product.id, qty);
      toast.success('Added to cart');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Error adding to cart');
    } finally { setAdding(false); }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/products/${slug}/reviews`, review);
      toast.success('Review submitted!');
      const { data } = await api.get(`/products/${slug}`);
      setProduct(data);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Error submitting review');
    } finally { setSubmitting(false); }
  };

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!product) return (
    <div className="page container empty-state">
      <h3>Product not found</h3>
      <Link to="/shop" className="btn btn-outline" style={{ marginTop: '20px' }}>Back to Shop</Link>
    </div>
  );

  const images = product.images || [];
  const discount = product.compare_price
    ? Math.round((1 - product.price / product.compare_price) * 100)
    : null;

  return (
    <div className="page container">
      <Link to="/shop" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--muted)', fontSize: '13px', marginBottom: '32px' }}>
        <ArrowLeft size={14} /> Back to Shop
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '64px', alignItems: 'start' }}>
        {/* Images */}
        <div>
          <div style={{
            aspectRatio: '4/5',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            overflow: 'hidden',
            marginBottom: '12px',
          }}>
            {images[imgIdx] ? (
              <img src={images[imgIdx]} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--border)' }}>
                <ShoppingBag size={64} />
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '8px' }}>
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setImgIdx(i)}
                  style={{
                    width: '72px', height: '90px',
                    border: `1px solid ${i === imgIdx ? 'var(--gold)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    background: 'var(--bg-card)',
                    padding: 0,
                  }}
                >
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ position: 'sticky', top: '24px' }}>
          {product.category_name && (
            <Link to={`/shop?category=${product.category_slug}`}
              style={{ fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '12px', display: 'block' }}>
              {product.category_name}
            </Link>
          )}

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,4vw,44px)', marginBottom: '16px' }}>
            {product.name}
          </h1>

          {/* Rating */}
          {product.review_count > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '2px' }}>
                {[1,2,3,4,5].map(s => (
                  <Star key={s} size={14} fill={s <= Math.round(product.avg_rating) ? 'var(--gold)' : 'transparent'} color="var(--gold)" />
                ))}
              </div>
              <span style={{ fontSize: '13px', color: 'var(--muted)' }}>
                {product.avg_rating} ({product.review_count} reviews)
              </span>
            </div>
          )}

          {/* Price */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '24px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '36px', color: 'var(--gold)' }}>
              {Number(product.price).toFixed(2)} RON
            </span>
            {product.compare_price && (
              <>
                <span style={{ fontSize: '18px', color: 'var(--muted)', textDecoration: 'line-through' }}>
                  {Number(product.compare_price).toFixed(2)} RON
                </span>
                <span className="badge badge-danger">-{discount}%</span>
              </>
            )}
          </div>

          {product.description && (
            <p style={{ color: 'var(--muted)', lineHeight: '1.7', marginBottom: '32px' }}>{product.description}</p>
          )}

          {/* Stock */}
          <div style={{ marginBottom: '28px' }}>
            {product.stock > 0 ? (
              <span style={{ fontSize: '13px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={14} /> In Stock ({product.stock} available)
              </span>
            ) : (
              <span style={{ fontSize: '13px', color: 'var(--danger)' }}>Out of Stock</span>
            )}
          </div>

          {/* Qty + Add */}
          {product.stock > 0 && (
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                <button
                  onClick={() => setQty(q => Math.max(1, q - 1))}
                  style={{ width: '40px', height: '48px', background: 'var(--bg-soft)', border: 'none', color: 'var(--cream)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Minus size={14} />
                </button>
                <span style={{ width: '48px', textAlign: 'center', fontSize: '15px' }}>{qty}</span>
                <button
                  onClick={() => setQty(q => Math.min(product.stock, q + 1))}
                  style={{ width: '40px', height: '48px', background: 'var(--bg-soft)', border: 'none', color: 'var(--cream)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Plus size={14} />
                </button>
              </div>
              <button
                onClick={handleAdd}
                disabled={adding}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                <ShoppingBag size={16} />
                {adding ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <div style={{ marginTop: '80px' }}>
        <hr className="divider" />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginBottom: '32px' }}>
          Customer Reviews
        </h2>

        {product.reviews?.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '48px' }}>
            {product.reviews.map(r => (
              <div key={r.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '14px' }}>{r.user_name}</strong>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} size={12} fill={s <= r.rating ? 'var(--gold)' : 'transparent'} color="var(--gold)" />
                    ))}
                  </div>
                </div>
                {r.title && <p style={{ fontWeight: '500', marginBottom: '6px' }}>{r.title}</p>}
                {r.body  && <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{r.body}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--muted)', marginBottom: '40px' }}>No reviews yet. Be the first!</p>
        )}

        {user ? (
          <div className="card" style={{ maxWidth: '560px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '20px' }}>Write a Review</h3>
            <form onSubmit={handleReview} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label>Rating</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[1,2,3,4,5].map(s => (
                    <button key={s} type="button" onClick={() => setReview(r => ({ ...r, rating: s }))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                      <Star size={24} fill={s <= review.rating ? 'var(--gold)' : 'transparent'} color="var(--gold)" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Title</label>
                <input className="input" value={review.title} onChange={e => setReview(r => ({ ...r, title: e.target.value }))} placeholder="Summary..." />
              </div>
              <div className="form-group">
                <label>Review</label>
                <textarea className="input" value={review.body} onChange={e => setReview(r => ({ ...r, body: e.target.value }))} placeholder="Share your experience..." />
              </div>
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        ) : (
          <p style={{ color: 'var(--muted)' }}>
            <Link to="/login" style={{ color: 'var(--gold)' }}>Log in</Link> to leave a review.
          </p>
        )}
      </div>
    </div>
  );
}
