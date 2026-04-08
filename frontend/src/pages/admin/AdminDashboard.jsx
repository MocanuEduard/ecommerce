import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp, ShoppingCart, Users, Package,
  ArrowRight, AlertTriangle,
} from 'lucide-react';
import api from '../../api/axios';

function StatCard({ label, value, sub, icon, color = 'var(--gold)' }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '8px' }}>
            {label}
          </p>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '32px', color }}>{value}</p>
        </div>
        <div style={{ width: '44px', height: '44px', borderRadius: 'var(--radius)', background: 'var(--bg-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
          {icon}
        </div>
      </div>
      {sub && <p style={{ fontSize: '12px', color: 'var(--muted)' }}>{sub}</p>}
    </div>
  );
}

function MiniBar({ data }) {
  if (!data?.length) return <p style={{ color: 'var(--muted)', fontSize: '13px' }}>No data yet.</p>;
  const max = Math.max(...data.map(d => Number(d.revenue)));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '80px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
          <div style={{
            width: '100%',
            height: max > 0 ? `${(Number(d.revenue) / max) * 70}px` : '4px',
            background: 'linear-gradient(to top, var(--gold-dark), var(--gold))',
            borderRadius: '2px 2px 0 0',
            minHeight: '4px',
            transition: 'height 0.5s ease',
          }} />
          <span style={{ fontSize: '9px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
            {new Date(d.day).toLocaleDateString('ro-RO', { weekday: 'short' })}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats,   setStats]   = useState(null);
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/orders/admin/stats'),
      api.get('/orders/admin/all?limit=5'),
    ]).then(([s, o]) => {
      setStats(s.data);
      setOrders(o.data.orders);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  const STATUS_COLOR = {
    pending: '#8a8070', confirmed: 'var(--gold)', processing: 'var(--gold)',
    shipped: 'var(--success)', delivered: 'var(--success)',
    cancelled: 'var(--danger)', refunded: 'var(--danger)',
  };

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', marginBottom: '6px' }}>Dashboard</h1>
        <p style={{ color: 'var(--muted)', fontSize: '14px' }}>
          Welcome back! Here's what's happening in your store.
        </p>
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}>
        <StatCard
          label="Total Revenue"
          value={`${Number(stats?.revenue?.total_revenue || 0).toLocaleString('ro-RO')} RON`}
          sub={`${Number(stats?.revenue?.revenue_30d || 0).toLocaleString('ro-RO')} RON last 30 days`}
          icon={<TrendingUp size={20} />}
        />
        <StatCard
          label="Total Orders"
          value={stats?.orders?.total || 0}
          sub={`${stats?.orders?.last_30d || 0} in last 30 days`}
          icon={<ShoppingCart size={20} />}
          color="var(--cream)"
        />
        <StatCard
          label="Customers"
          value={stats?.users?.total || 0}
          icon={<Users size={20} />}
          color="var(--cream)"
        />
        <StatCard
          label="Products"
          value={stats?.products?.total || 0}
          sub={
            stats?.products?.low_stock > 0
              ? <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertTriangle size={12} /> {stats.products.low_stock} low stock
                </span>
              : 'All stocked up'
          }
          icon={<Package size={20} />}
          color="var(--cream)"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Revenue chart */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px' }}>Revenue – Last 7 Days</h2>
          </div>
          <MiniBar data={stats?.revenueChart} />
        </div>

        {/* Recent orders */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px' }}>Recent Orders</h2>
            <Link to="/admin/orders" style={{ color: 'var(--gold)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              View All <ArrowRight size={12} />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: '14px' }}>No orders yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {orders.map(o => (
                <Link key={o.id} to={`/orders/${o.id}`} target="_blank" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 'var(--radius)', background: 'var(--bg-soft)', textDecoration: 'none', transition: 'var(--transition)' }}
                  onMouseEnter={e => e.currentTarget.style.borderLeft = '2px solid var(--gold)'}
                  onMouseLeave={e => e.currentTarget.style.borderLeft = ''}
                >
                  <div>
                    <p style={{ fontSize: '13px', color: 'var(--cream)' }}>#{o.id.slice(-8).toUpperCase()}</p>
                    <p style={{ fontSize: '11px', color: 'var(--muted)' }}>{o.customer_name || 'Guest'}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontSize: '13px', color: 'var(--gold)' }}>{Number(o.total).toFixed(2)} RON</p>
                    <p style={{ fontSize: '11px', color: STATUS_COLOR[o.status] || 'var(--muted)' }}>{o.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ marginTop: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Package size={16} /> Add New Product
        </Link>
        <Link to="/admin/orders" className="btn btn-outline">
          <ShoppingCart size={16} /> Manage Orders
        </Link>
      </div>
    </div>
  );
}
