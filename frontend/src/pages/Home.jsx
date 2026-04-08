import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import './Home.css';

export default function Home() {
  const [featured,    setFeatured]    = useState([]);
  const [categories,  setCategories]  = useState([]);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/products?featured=true&limit=8'),
      api.get('/products/categories'),
    ]).then(([p, c]) => {
      setFeatured(p.data.products);
      setCategories(c.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-content">
          <p className="hero-sub fade-up">New Collection 2025</p>
          <h1 className="hero-title fade-up">
            Crafted for Those<br />
            <em>Who Seek More</em>
          </h1>
          <p className="hero-desc fade-up">
            Curated luxury — where artisanship meets modern elegance.
          </p>
          <div className="hero-actions fade-up">
            <Link to="/shop" className="btn btn-primary btn-lg">
              Shop Now <ArrowRight size={16} />
            </Link>
            <Link to="/shop?category=clothing" className="btn btn-outline btn-lg">
              View Lookbook
            </Link>
          </div>
        </div>
        <div className="hero-scroll">
          <span className="hero-scroll-line" />
          <span className="hero-scroll-text">Scroll</span>
        </div>
      </section>

      {/* Trust badges */}
      <section className="trust-bar">
        <div className="container trust-grid">
          {[
            { icon: <Truck size={20} />,       label: 'Free Shipping', sub: 'Orders over 100 RON' },
            { icon: <RefreshCw size={20} />,   label: 'Easy Returns',  sub: '30-day policy' },
            { icon: <ShieldCheck size={20} />, label: 'Secure Payment',sub: 'SSL encrypted' },
            { icon: <Star size={20} />,        label: 'Premium Quality',sub: 'Curated selection' },
          ].map((b) => (
            <div key={b.label} className="trust-item">
              <span className="trust-icon">{b.icon}</span>
              <div>
                <p className="trust-label">{b.label}</p>
                <p className="trust-sub">{b.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="section container">
          <div className="section-header">
            <h2 className="section-title">Shop by Category</h2>
            <Link to="/shop" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="categories-grid">
            {categories.slice(0, 5).map((cat) => (
              <Link key={cat.id} to={`/shop?category=${cat.slug}`} className="category-card">
                <div className="category-card-inner">
                  <p className="category-name">{cat.name}</p>
                  <span className="category-arrow"><ArrowRight size={16} /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured products */}
      <section className="section container">
        <div className="section-header">
          <h2 className="section-title">Featured Pieces</h2>
          <Link to="/shop" className="btn btn-ghost btn-sm">
            All Products <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : featured.length > 0 ? (
          <div className="grid-products">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No featured products yet</h3>
            <p>Check back soon for our curated selection.</p>
          </div>
        )}
      </section>

      {/* CTA Banner */}
      <section className="cta-banner">
        <div className="container cta-content">
          <h2>Timeless pieces.<br /><em>Exceptional value.</em></h2>
          <p>Join thousands of discerning customers who trust LUXE.</p>
          <Link to="/register" className="btn btn-primary btn-lg">
            Create Account
          </Link>
        </div>
      </section>
    </div>
  );
}
