/** FEMS - Admin page: register inspectors and list inspector accounts */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi, ApiError } from '../api/client';
import Pagination from '../components/Pagination';
import CredentialsBanner from '../components/CredentialsBanner';

export default function AdminInspectors() {
  const { token } = useAuth();
  const [result, setResult] = useState({ data: [], pagination: {} });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [newCredentials, setNewCredentials] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () =>
    userApi
      .listUsers(token, { page, limit, role: 'INSPECTOR' })
      .then(setResult)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [token, page, limit]);

  const handleCreateInspector = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const res = await userApi.registerInspector(form, token);
      setNewCredentials({
        firstName: res.firstName || form.firstName,
        lastName: res.lastName || form.lastName,
        email: res.email || form.email,
        password: res.initialPassword || form.password,
      });
      setMsg('Inspector account created.');
      setForm({ firstName: '', lastName: '', email: '', password: '' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed');
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Inspectors</h2>
        <p className="subtitle">Create accounts and manage field inspectors</p>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}
      <CredentialsBanner
        creds={newCredentials}
        onDismiss={() => setNewCredentials(null)}
        title="Inspector created — save these credentials now"
      />

      <div className="card">
        <h3>Create inspector</h3>
        <p className="muted" style={{ marginBottom: 12, fontSize: '0.9rem' }}>
          Inspectors complete assigned inspections and log maintenance.
        </p>
        <form onSubmit={handleCreateInspector} className="grid-2">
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
          <div className="form-group">
            <label>Initial password</label>
            <input
              type="text"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
              placeholder="e.g. Inspect@123"
            />
            <small className="muted">Upper, lower, and a number — min 8 characters</small>
          </div>
          <div>
            <button type="submit" className="btn btn-secondary" style={{ marginTop: 24 }}>
              Create inspector
            </button>
          </div>
        </form>
      </div>

      <div className="card table-wrap">
        <h3>All inspectors</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {result.data.length === 0 ? (
              <tr>
                <td colSpan={4} className="empty-state">
                  No inspectors yet — create one above
                </td>
              </tr>
            ) : (
              result.data.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.firstName} {u.lastName}
                  </td>
                  <td>{u.email}</td>
                  <td>{u.accountStatus}</td>
                  <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination
          pagination={result.pagination}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>
    </>
  );
}
