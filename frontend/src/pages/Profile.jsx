/** FEMS - User profile view and password update */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi, ApiError } from '../api/client';

export default function Profile() {
  const { token, user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
      });
    }
  }, [user]);

  const handleProfile = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await userApi.updateProfile(form, token);
      await refreshProfile();
      setMsg('Profile updated');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed');
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await userApi.changePassword(pw, token);
      setMsg('Password changed');
      setPw({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Password change failed');
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Profile</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="grid-2">
        <div className="card">
          <h3>Account details</h3>
          <p className="muted">
            Role: <strong>{user?.role}</strong>
          </p>
          <form onSubmit={handleProfile}>
            <div className="form-group">
              <label>First name</label>
              <input
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Last name</label>
              <input
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
              Save profile
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Change password</h3>
          <form onSubmit={handlePassword}>
            <div className="form-group">
              <label>Current password</label>
              <input
                type="password"
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>New password</label>
              <input
                type="password"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                required
                minLength={8}
              />
            </div>
            <button type="submit" className="btn btn-secondary">
              Update password
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
