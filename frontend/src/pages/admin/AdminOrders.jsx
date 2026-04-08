import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const STATUSES = ['all','pending','confirmed','processing','shipped','delivered','cancelled','refunded'];

const STATUS_COLOR = {
  pending: 'badge-muted', confirmed: 'badge-gold', processing: 'badge-gold',
  shipped: 'badge-success', delivered: 'badge-success',
  cancelled: 'badge-danger', refunded: 'badge-danger',
};

export default function AdminOrders() {
  const [orders,  setOrders]  = useState([]);
  const [total,   setTotal]   = useState(0);
  const [loading, setLoading] = useState(true);
  const [status,  setStatus]  = useState('all');
  const [page,    setPage]    = useState(1);
  const LIMIT = 25;

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (status !== 'all') params.set('status', status);
      const { data } = await api.get(`/orders/admin/all?${params}`);
      setOrders(data.orders);
      setTotal(data.total);
    } finally { setLoading(false); }
  }, [page, status]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await api.put(`/orders/admin/${orderId}/status`, { status: newStatus });
      toast.success(`Order updated to "${newStatus}"`);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating order');
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', marginBottom: '6px' }}>Orders</h1>
        <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{total} total orders</p>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '24px', alignItems: 'center' }}>
        <Filter size={14} style={{ color: 'var(--muted)', marginRight: '4px' }} />
        {STATUSES.map(s => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={status === s ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
            style={{ textTransform: 'capitalize' }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '48px' }}><div className="spinner" /></td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '48px', color: 'var(--muted)' }}>No orders found.</td></tr>
              ) : orders.map(o => (
                <tr key={o.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '15px' }}>
                        #{o.id.slice(-8).toUpperCase()}
                      </span>
                      <Link to={`/orders/${o.id}`} target="_blank" style={{ color: 'var(--muted)' }}>
                        <ExternalLink size={12} />
                      </Link>
                    </div>
                  </td>
                  <td>
                    <p style={{ fontSize: '13px', color: 'var(--cream)' }}>{o.customer_name || 'Guest'}</p>
                    <p style={{ fontSize: '11px', color: 'var(--muted)' }}>{o.customer_email}</p>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                    {new Date(o.created_at).toLocaleDateString('ro-RO', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td style={{ color: 'var(--muted)', fontSize: '13px' }}>{o.item_count}</td>
                  <td>
                    <span style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '16px' }}>
                      {Number(o.total).toFixed(2)} RON
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${o.payment_status === 'paid' ? 'badge-success' : 'badge-muted'}`}>
                      {o.payment_status}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${STATUS_COLOR[o.status] || 'badge-muted'}`} style={{ textTransform: 'capitalize' }}>
                      {o.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <select
                      className="input"
                      style={{ width: 'auto', padding: '6px 10px', fontSize: '12px' }}
                      value={o.status}
                      onChange={e => handleStatusUpdate(o.id, e.target.value)}
                    >
                      {['pending','confirmed','processing','shipped','delivered','cancelled','refunded'].map(s => (
                        <option key={s} value={s} style={{ textTransform: 'capitalize' }}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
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
