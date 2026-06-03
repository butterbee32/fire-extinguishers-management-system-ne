/** FEMS - Email OTP verification after registration */

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { userApi, ApiError } from '../api/client';

export default function VerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';
  const regMessage = location.state?.message;
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await userApi.verifyOtp({ email, otp });
      setMsg('Email verified! You can sign in now.');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      await userApi.resendOtp(email);
      setMsg('A new OTP was sent. Check the backend console in dev mode.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not resend OTP');
    }
  };

  return (
    <div className="center-page">
      <div className="auth-card">
        <h1>Verify email</h1>
        <p className="subtitle">Enter the 6-digit code sent to {email || 'your email'}</p>
        <p className="muted" style={{ fontSize: '0.85rem', marginBottom: 12 }}>
          Development: the code is only in the user-service terminal, not on this page.
        </p>
        {regMessage && <div className="alert alert-success">{regMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {msg && <div className="alert alert-success">{msg}</div>}
        <form onSubmit={handleVerify}>
          <div className="form-group">
            <label>OTP code</label>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              required
              placeholder="123456"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Verifying…' : 'Verify'}
          </button>
        </form>
        <p style={{ marginTop: 16, textAlign: 'center' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleResend}>
            Resend OTP
          </button>
        </p>
        <p style={{ textAlign: 'center', fontSize: '0.9rem' }}>
          <Link to="/login">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
