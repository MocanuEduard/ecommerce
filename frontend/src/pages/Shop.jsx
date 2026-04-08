import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products,   setProducts]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading,    setLoading]    = useState(true);
  const [showFilter, setShowFilter] = useState(false);

  const category = searchParams.get('category') || '';
  const search   = searchParams.get('search')   || '';
  const sort     = searchParams.get('sort')     || 'created_at';
  const order    = searchParams.get('order')    || 'desc';
  const page     = Number(searchParams.get('page') || 1);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20, sort, order });
      if (category) params.set('category', category);
      if (search)   params.set('search', search);

      const { data } = await api.get(`/products?${params}`);
      setProducts(data.products);
      setPagination(data.pagination);
    } finally { setLoading(false); }
  }, [category, search, sort, order, page]);

  useEffect(() => {
    api.get('/products/categories').then(r => setCategories(r.data));
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const set = (key, val) => {
    const p = new URLSearchParams(searchParams);
    if (val) p.set(key, val); else p.delete(key);
    p.delete('page');
    setSearchParams(p);
  };

  const clearFilters = () => setSearchParams({});

  const SORT_OPTIONS = [
    { label: 'Newest',       value: 'created_at:desc' },
    { label: 'Oldest',       value: 'created_at:asc' },
    { label: 'Price: Low',   value: 'price:asc' },
    { label: 'Price: High',  value: 'price:desc' },
    { label: 'Name A–Z',     value: 'name:asc' },
  ];

  const activeFilters = [category && `Category: ${category}`, search && `"${search}"`].filter(Boolean);

  return (
    <div className="page container" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '40px', alignItems: 'start' }}>
      {/* Sidebar */}
      <aside style={{ width: '220px', position: 'sticky', top: '24px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '24px' }}>
          Filters
        </h3>

        {/* Search */}
        <div style={{ marginBottom: '28px' }}>
          <label className="form-group" style={{ gap: '10px' }}>
            <span style={{ fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              Search
            </span>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                value={search}
                onChange={e => set('search', e.target.value)}
                placeholder="Search products..."
                style={{ paddingRight: '36px' }}
              />
              <Search size={14} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            </div>
          </label>
        </div>

        {/* Categories */}
        <div style={{ marginBottom: '28px' }}>
          <p style={{ fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '12px' }}>
            Category
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              onClick={() => set('category', '')}
              style={{
                background: !category ? 'var(--bg-soft)' : 'transparent',
                border: '1px solid ' + (!category ? 'var(--gold)' : 'transparent'),
                borderRadius: 'var(--radius)',
                padding: '8px 12px',
                textAlign: 'left',
                color: !category ? 'var(--gold)' : 'var(--muted)',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'var(--transition)',
              }}
            >
              All
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => set('category', c.slug)}
                style={{
                  background: category === c.slug ? 'var(--bg-soft)' : 'transparent',
                  border: '1px solid ' + (category === c.slug ? 'var(--gold)' : 'transparent'),
                  borderRadius: 'var(--radius)',
                  padding: '8px 12px',
                  textAlign: 'left',
                  color: category === c.slug ? 'var(--gold)' : 'var(--muted)',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'var(--transition)',
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {activeFilters.length > 0 && (
          <button onClick={clearFilters} className="btn btn-ghost btn-sm" style={{ width: '100%' }}>
            <X size={12} /> Clear Filters
          </button>
        )}
      </aside>

      {/* Main */}
      <main>
        {/* Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px,4vw,36px)', marginBottom: '4px' }}>
              {category ? categories.find(c => c.slug === category)?.name || category : 'All Products'}
            </h1>
            {pagination.total !== undefined && (
              <p style={{ color: 'var(--muted)', fontSize: '13px' }}>{pagination.total} products</p>
            )}
          </div>
          <select
            className="input"
            style={{ width: 'auto' }}
            value={`${sort}:${order}`}
            onChange={e => {
              const [s, o] = e.target.value.split(':');
              const p = new URLSearchParams(searchParams);
              p.set('sort', s); p.set('order', o); p.delete('page');
              setSearchParams(p);
            }}
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <h3>No products found</h3>
            <p>Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid-products">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '48px' }}>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => { const q = new URLSearchParams(searchParams); q.set('page', p); setSearchParams(q); }}
                className={p === page ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
