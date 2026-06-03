/** FEMS - Maintenance records for extinguishers */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { maintenanceApi, extinguisherApi, ApiError } from '../api/client';

export default function Maintenance() {
  const { token, isInspector } = useAuth();
  const [logs, setLogs] = useState([]);
  const [extinguishers, setExtinguishers] = useState([]);
  const [form, setForm] = useState({
    extinguisherId: '',
    actionTaken: '',
    maintenanceDate: new Date().toISOString().slice(0, 10),
    issuesIdentified: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [mRes, eRes] = await Promise.all([
      maintenanceApi.list(token, { page: 1, limit: 100 }),
      extinguisherApi.list(token, { page: 1, limit: 100 }),
    ]);
    // APIs return { data, pagination } — not a raw array
    setLogs(mRes?.data ?? []);
    setExtinguishers(eRes?.data ?? []);
  };

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [token]);

  const extMap = Object.fromEntries(extinguishers.map((x) => [x.id, x]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isInspector) return;
    setError('');
    try {
      await maintenanceApi.create(form, token);
      setMsg('Maintenance logged');
      setForm({
        extinguisherId: '',
        actionTaken: '',
        maintenanceDate: new Date().toISOString().slice(0, 10),
        issuesIdentified: '',
        notes: '',
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed');
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Maintenance</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {isInspector && (
        <div className="card">
          <h3>Log maintenance activity</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Fire extinguisher</label>
              <select
                value={form.extinguisherId}
                onChange={(e) => setForm({ ...form, extinguisherId: e.target.value })}
                required
              >
                <option value="">Select…</option>
                {extinguishers.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.serialNumber} — {e.location}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Action taken</label>
              <input
                value={form.actionTaken}
                onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Maintenance date</label>
              <input
                type="date"
                value={form.maintenanceDate}
                onChange={(e) => setForm({ ...form, maintenanceDate: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Issues identified</label>
              <textarea
                rows={2}
                value={form.issuesIdentified}
                onChange={(e) => setForm({ ...form, issuesIdentified: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Notes & recommendations</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
              Save log
            </button>
          </form>
        </div>
      )}

      <div className="card table-wrap">
        <h3>Maintenance history</h3>
        <table>
          <thead>
            <tr>
              <th>Extinguisher</th>
              <th>Action</th>
              <th>Date</th>
              <th>Issues</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-state">
                  No maintenance logs
                </td>
              </tr>
            ) : (
              logs.map((row) => {
                const ext = extMap[row.extinguisherId];
                return (
                  <tr key={row.id}>
                    <td>{ext?.serialNumber || row.extinguisherId}</td>
                    <td>{row.actionTaken}</td>
                    <td>{row.maintenanceDate?.slice?.(0, 10) || row.maintenanceDate}</td>
                    <td>{row.issuesIdentified || '—'}</td>
                    <td>{row.notes || '—'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
