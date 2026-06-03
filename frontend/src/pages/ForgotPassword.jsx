/** FEMS - Password reset request and OTP flow */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { userApi, ApiError } from '../api/client';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const sendOtp = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const result = await userApi.forgotPassword(email);
      setMsg(
        result?.message ||
          'If the email exists, an OTP was sent. Check your inbox and spam folder.'
      );
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await userApi.resetPassword({ email, otp, newPassword });
      setMsg('Password reset. Redirecting to login…');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reset failed');
    }
  };

  return (
    <div className="center-page">
      <div className="auth-card">
        <h1>Recover password</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {msg && <div className="alert alert-success">{msg}</div>}
        {step === 1 ? (
          <form onSubmit={sendOtp}>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">
              Send OTP
            </button>
          </form>
        ) : (
          <form onSubmit={reset}>
            <div className="form-group">
              <label>OTP</label>
              <input value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={6} required />
            </div>
            <div className="form-group">
              <label>New password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Reset password
            </button>
          </form>
        )}
        <p style={{ marginTop: 20, textAlign: 'center' }}>
          <Link to="/login">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
