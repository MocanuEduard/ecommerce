import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit, Trash2, ImageOff, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [total,    setTotal]    = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [page,     setPage]     = useState(1);
  const LIMIT = 20;

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (search) params.set('search', search);
      const { data } = await api.get(`/products/admin/all?${params}`);
      setProducts(data.products);
      setTotal(data.total);
    } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleDelete = async (id, name) => {
    if (!confirm(`Deactivate "${name}"? It will be hidden from the store.`)) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deactivated');
      fetchProducts();
    } catch { toast.error('Error deactivating product'); }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', marginBottom: '6px' }}>Products</h1>
          <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{total} total products</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus size={16} /> Add Product
        </Link>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '24px', maxWidth: '360px' }}>
        <input
          className="input"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search products..."
          style={{ paddingLeft: '40px' }}
        />
        <Search size={14} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Featured</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px' }}>
                    <div className="spinner" />
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px', color: 'var(--muted)' }}>
                    No products found.
                  </td>
                </tr>
              ) : products.map(p => {
                const img = Array.isArray(p.images) ? p.images[0] : null;
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '44px', height: '54px', borderRadius: '2px', overflow: 'hidden', background: 'var(--bg-soft)', flexShrink: 0 }}>
                          {img
                            ? <img src={img} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ImageOff size={16} color="var(--border)" /></div>
                          }
                        </div>
                        <div>
                          <p style={{ fontWeight: '400', fontSize: '14px', color: 'var(--cream)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.name}
                          </p>
                          <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>
                            {p.id.slice(-8)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: '13px' }}>{p.category_name || '—'}</td>
                    <td>
                      <div>
                        <span style={{ color: 'var(--gold)', fontSize: '14px' }}>{Number(p.price).toFixed(2)} RON</span>
                        {p.compare_price && (
                          <p style={{ fontSize: '11px', color: 'var(--muted)', textDecoration: 'line-through' }}>
                            {Number(p.compare_price).toFixed(2)} RON
                          </p>
                        )}
                      </div>
                    </td>
                    <td>
                      <span style={{ color: p.stock < 5 ? 'var(--danger)' : p.stock < 15 ? '#f39c12' : 'var(--success)', fontSize: '14px' }}>
                        {p.stock}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${p.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {p.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      {p.is_featured && <Star size={14} fill="var(--gold)" color="var(--gold)" />}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <Link to={`/admin/products/${p.id}`} className="btn btn-ghost btn-sm">
                          <Edit size={13} /> Edit
                        </Link>
                        <button onClick={() => handleDelete(p.id, p.name)} className="btn btn-danger btn-sm">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={p === page ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
