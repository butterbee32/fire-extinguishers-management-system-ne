/** FEMS - New user self-registration page */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const passwordOk = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!passwordOk) {
      setError('Password must be at least 8 characters with uppercase, lowercase, and a number (e.g. Ange@123).');
      return;
    }

    setLoading(true);
    try {
      const result = await register(form);
      navigate('/verify-otp', {
        state: {
          email: form.email,
          message: result?.message,
        },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="center-page">
      <div className="auth-card">
        <h1>TZW LTD</h1>
        <p className="subtitle">Create your account</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>First Name</label>
            <input name="firstName" value={form.firstName} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Last Name</label>
            <input name="lastName" value={form.lastName} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={8}
            />
            <small
              className="muted"
              style={!passwordOk && form.password ? { color: 'var(--error)' } : undefined}
            >
              Min 8 characters, with uppercase, lowercase, and a number (e.g. Ange@123)
            </small>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating…' : 'Register'}
          </button>
        </form>
        <p className="muted" style={{ marginTop: 16, fontSize: '0.85rem' }}>
          After registering you must verify your email with a 6-digit OTP (shown in the server
          console during development).
        </p>
        <p style={{ marginTop: 12, textAlign: 'center', fontSize: '0.9rem' }}>
          <Link to="/login">Already have an account? Sign in</Link>
        </p>
      </div>
    </div>
  );
}
