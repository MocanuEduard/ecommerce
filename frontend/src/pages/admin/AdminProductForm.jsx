import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Upload, X, Star, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const EMPTY = {
  name: '', description: '', price: '', compare_price: '',
  stock: '', category_id: '', tags: '', is_featured: false, is_active: true,
};

export default function AdminProductForm() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const isEdit     = Boolean(id);
  const fileRef    = useRef();

  const [form,       setForm]       = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [newImages,  setNewImages]  = useState([]);       // File objects
  const [previews,   setPreviews]   = useState([]);       // preview URLs
  const [existing,   setExisting]   = useState([]);       // already-saved image URLs
  const [loading,    setLoading]    = useState(isEdit);
  const [saving,     setSaving]     = useState(false);

  useEffect(() => {
    api.get('/products/categories').then(r => setCategories(r.data));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/products/admin/all?search=`).then(async () => {
      // fetch by id via the all endpoint — simpler: just use slug-less admin route
    });
    // Actually fetch by id from admin endpoint
    api.get(`/products/admin/all`).then(r => {
      const found = r.data.products.find(p => p.id === id);
      if (found) {
        setForm({
          name:          found.name,
          description:   found.description || '',
          price:         found.price,
          compare_price: found.compare_price || '',
          stock:         found.stock,
          category_id:   found.category_id || '',
          tags:          (found.tags || []).join(', '),
          is_featured:   found.is_featured,
          is_active:     found.is_active,
        });
        setExisting(found.images || []);
      } else {
        toast.error('Product not found');
        navigate('/admin/products');
      }
    }).finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  const handleFiles = (files) => {
    const arr = Array.from(files).slice(0, 8 - existing.length - newImages.length);
    setNewImages(prev => [...prev, ...arr]);
    arr.forEach(f => {
      const reader = new FileReader();
      reader.onload = e => setPreviews(prev => [...prev, e.target.result]);
      reader.readAsDataURL(f);
    });
  };

  const removeNew = (i) => {
    setNewImages(prev => prev.filter((_, idx) => idx !== i));
    setPreviews(prev  => prev.filter((_, idx) => idx !== i));
  };

  const removeExisting = (url) => {
    setExisting(prev => prev.filter(u => u !== url));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      existing.forEach(url => fd.append('existingImages', url));
      newImages.forEach(f  => fd.append('images', f));

      if (isEdit) {
        await api.put(`/products/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Product updated!');
      } else {
        await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Product created!');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving product');
    } finally { setSaving(false); }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  return (
    <div style={{ maxWidth: '860px' }}>
      <Link to="/admin/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--muted)', fontSize: '13px', marginBottom: '28px' }}>
        <ArrowLeft size={14} /> Back to Products
      </Link>

      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', marginBottom: '32px' }}>
        {isEdit ? 'Edit Product' : 'New Product'}
      </h1>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px', alignItems: 'start' }}>
          {/* Left */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Basic info */}
            <div className="card">
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', marginBottom: '20px' }}>Basic Information</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Product Name *</label>
                  <input className="input" value={form.name}
                    onChange={e => set('name', e.target.value)} required placeholder="e.g. Silk Evening Dress" />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea className="input" value={form.description}
                    onChange={e => set('description', e.target.value)}
                    placeholder="Describe the product..." style={{ minHeight: '140px' }} />
                </div>
                <div className="form-group">
                  <label>Tags <span style={{ color: 'var(--muted)' }}>(comma-separated)</span></label>
                  <input className="input" value={form.tags}
                    onChange={e => set('tags', e.target.value)} placeholder="silk, evening, formal" />
                </div>
              </div>
            </div>

            {/* Images */}
            <div className="card">
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', marginBottom: '20px' }}>Images</h2>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                {/* Existing images */}
                {existing.map((url, i) => (
                  <div key={i} style={{ position: 'relative', width: '88px', height: '110px' }}>
                    <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }} />
                    <button type="button" onClick={() => removeExisting(url)}
                      style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--danger)', border: 'none', borderRadius: '50%', width: '22px', height: '22px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {/* New previews */}
                {previews.map((url, i) => (
                  <div key={`new-${i}`} style={{ position: 'relative', width: '88px', height: '110px' }}>
                    <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius)', border: '1px solid var(--gold-dark)' }} />
                    <button type="button" onClick={() => removeNew(i)}
                      style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--danger)', border: 'none', borderRadius: '50%', width: '22px', height: '22px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {/* Upload button */}
                {existing.length + newImages.length < 8 && (
                  <button type="button" onClick={() => fileRef.current?.click()}
                    style={{ width: '88px', height: '110px', border: '2px dashed var(--border)', borderRadius: 'var(--radius)', background: 'var(--bg-soft)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', color: 'var(--muted)', transition: 'var(--transition)' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.color = 'var(--gold)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted)'; }}
                  >
                    <Upload size={20} />
                    <span style={{ fontSize: '10px', textAlign: 'center' }}>Add Image</span>
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }}
                onChange={e => { handleFiles(e.target.files); e.target.value = ''; }} />
              <p style={{ fontSize: '12px', color: 'var(--muted)' }}>
                Max 8 images, 5 MB each. JPG, PNG, WebP.
              </p>
            </div>
          </div>

          {/* Right */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Pricing */}
            <div className="card">
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', marginBottom: '20px' }}>Pricing</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label>Price (RON) *</label>
                  <input type="number" className="input" value={form.price}
                    onChange={e => set('price', e.target.value)} required min="0" step="0.01" placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label>Compare Price <span style={{ color: 'var(--muted)' }}>(original / strikethrough)</span></label>
                  <input type="number" className="input" value={form.compare_price}
                    onChange={e => set('compare_price', e.target.value)} min="0" step="0.01" placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label>Stock Quantity *</label>
                  <input type="number" className="input" value={form.stock}
                    onChange={e => set('stock', e.target.value)} required min="0" placeholder="0" />
                </div>
              </div>
            </div>

            {/* Organization */}
            <div className="card">
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', marginBottom: '20px' }}>Organization</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label>Category</label>
                  <select className="input" value={form.category_id} onChange={e => set('category_id', e.target.value)}>
                    <option value="">— None —</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Toggles */}
                {[
                  { key: 'is_featured', label: 'Featured Product', icon: <Star size={14} color="var(--gold)" /> },
                  { key: 'is_active',   label: 'Active (visible in store)', icon: null },
                ].map(({ key, label, icon }) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none' }}>
                    <div
                      onClick={() => set(key, !form[key])}
                      style={{
                        width: '42px', height: '24px', borderRadius: '12px',
                        background: form[key] ? 'var(--gold)' : 'var(--border)',
                        position: 'relative', transition: 'var(--transition)', cursor: 'pointer', flexShrink: 0,
                      }}
                    >
                      <div style={{
                        width: '18px', height: '18px', borderRadius: '50%',
                        background: '#fff',
                        position: 'absolute', top: '3px',
                        left: form[key] ? '21px' : '3px',
                        transition: 'var(--transition)',
                      }} />
                    </div>
                    {icon}
                    <span style={{ fontSize: '13px', color: 'var(--muted)' }}>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Save */}
            <button type="submit" disabled={saving} className="btn btn-primary" style={{ justifyContent: 'center' }}>
              <Save size={16} />
              {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
            </button>

            <Link to="/admin/products" className="btn btn-ghost" style={{ justifyContent: 'center' }}>
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
