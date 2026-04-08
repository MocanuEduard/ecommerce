import { useState } from 'react';
import { User, Lock, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, fetchMe } = useAuth();
  const [name,    setName]    = useState(user?.name || '');
  const [saving,  setSaving]  = useState(false);
  const [pwForm,  setPwForm]  = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwSaving,setPwSaving]= useState(false);

  const handleProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', { name });
      await fetchMe();
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating profile');
    } finally { setSaving(false); }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) return toast.error('Passwords do not match');
    setPwSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword:     pwForm.newPassword,
      });
      toast.success('Password changed! Please log in again.');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error changing password');
    } finally { setPwSaving(false); }
  };

  return (
    <div className="page container" style={{ maxWidth: '640px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,4vw,44px)', marginBottom: '40px' }}>
        My Profile
      </h1>

      {/* Info banner */}
      <div className="card" style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '20px', padding: '20px 24px' }}>
        <div style={{
          width: '56px', height: '56px', borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--gold-dark), var(--gold))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#0c0b09' }}>
            {user?.name?.[0]?.toUpperCase()}
          </span>
        </div>
        <div>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '20px' }}>{user?.name}</p>
          <p style={{ color: 'var(--muted)', fontSize: '13px' }}>{user?.email}</p>
          {user?.role === 'admin' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
              <Shield size={12} color="var(--gold)" />
              <span style={{ fontSize: '12px', color: 'var(--gold)', letterSpacing: '0.08em' }}>Administrator</span>
            </div>
          )}
        </div>
      </div>

      {/* Edit profile */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
          <User size={18} color="var(--gold)" />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px' }}>Personal Information</h2>
        </div>
        <form onSubmit={handleProfile} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="form-group">
            <label>Full Name</label>
            <input className="input" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="input" value={user?.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change password */}
      {user?.password !== undefined && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <Lock size={18} color="var(--gold)" />
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px' }}>Change Password</h2>
          </div>
          <form onSubmit={handlePassword} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="form-group">
              <label>Current Password</label>
              <input type="password" className="input" value={pwForm.currentPassword}
                onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input type="password" className="input" value={pwForm.newPassword}
                onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                required minLength={8} placeholder="Min. 8 characters" />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input type="password" className="input" value={pwForm.confirm}
                onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required />
            </div>
            <button type="submit" disabled={pwSaving} className="btn btn-outline" style={{ alignSelf: 'flex-start' }}>
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
