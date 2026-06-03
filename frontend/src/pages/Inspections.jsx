/** FEMS - Inspection requests, assignment, and inspector workflow */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { inspectionApi, extinguisherApi, userApi, ApiError } from '../api/client';
import Pagination from '../components/Pagination';

export default function Inspections() {
  const { token, isAdmin, isInspector, isUser } = useAuth();
  const [result, setResult] = useState({ data: [], pagination: {} });
  const [extinguishers, setExtinguishers] = useState([]);
  const [inspectors, setInspectors] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [tab, setTab] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    extinguisherId: '',
    scheduledDate: '',
    scheduledTime: '10:00',
    notes: '',
    issueReport: '',
    inspectorId: '',
  });
  const [assignInspector, setAssignInspector] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const params = { page, limit };
    if (tab) params.status = tab;
    const [insp, ext] = await Promise.all([
      inspectionApi.list(token, params),
      extinguisherApi.list(token, { page: 1, limit: 100 }),
    ]);
    setResult(insp);
    setExtinguishers(ext.data || []);
    if (isAdmin) {
      const users = await userApi.listUsers(token, { page: 1, limit: 100 });
      setInspectors((users.data || []).filter((u) => u.role === 'INSPECTOR'));
    }
  };

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [token, page, limit, tab]);

  const extMap = Object.fromEntries(extinguishers.map((e) => [e.id, e]));

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body = {
        extinguisherId: form.extinguisherId,
        scheduledDate: form.scheduledDate,
        scheduledTime: form.scheduledTime,
        notes: form.notes,
        issueReport: form.issueReport,
      };
      if (isAdmin && form.inspectorId) body.inspectorId = form.inspectorId;
      await inspectionApi.create(body, token);
      setMsg(isUser ? 'Inspection requested' : 'Inspection created');
      setShowForm(false);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed');
    }
  };

  const handleAssign = async (inspectionId) => {
    if (!assignInspector) return;
    try {
      await inspectionApi.assign(inspectionId, assignInspector, token);
      setMsg('Inspector assigned');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStart = async (id) => {
    await inspectionApi.start(id, token);
    setMsg('Inspection in progress');
    load();
  };

  const handleComplete = async (id) => {
    await inspectionApi.complete(id, { notes: 'Field inspection completed' }, token);
    setMsg('Inspection completed');
    load();
  };

  const tabs =
    isInspector || isAdmin
      ? ['REQUESTED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', '']
      : ['REQUESTED', 'ASSIGNED', 'COMPLETED', ''];

  return (
    <>
      <div className="page-header">
        <h2>{isInspector ? 'My assigned inspections' : isUser ? 'Request inspection' : 'Inspections'}</h2>
        {(isUser || isAdmin) && (
          <button type="button" className="btn btn-secondary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : isUser ? '+ Request inspection' : '+ New / assign'}
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {showForm && (
        <div className="card">
          <h3>{isUser ? 'Request inspection' : 'Schedule inspection'}</h3>
          <form onSubmit={handleRequest}>
            <div className="form-group">
              <label>Extinguisher</label>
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
            {isUser && (
              <div className="form-group">
                <label>Report issue (optional)</label>
                <textarea
                  rows={2}
                  value={form.issueReport}
                  onChange={(e) => setForm({ ...form, issueReport: e.target.value })}
                />
              </div>
            )}
            <div className="grid-2">
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={form.scheduledDate}
                  onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Time</label>
                <input
                  type="time"
                  value={form.scheduledTime}
                  onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
                  required
                />
              </div>
            </div>
            {isAdmin && (
              <div className="form-group">
                <label>Assign inspector (optional)</label>
                <select
                  value={form.inspectorId}
                  onChange={(e) => setForm({ ...form, inspectorId: e.target.value })}
                >
                  <option value="">— Request only —</option>
                  {inspectors.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.firstName} {i.lastName}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
              Submit
            </button>
          </form>
        </div>
      )}

      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t || 'all'}
            type="button"
            className={`tab ${tab === t ? 'active' : ''}`}
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
          >
            {t || 'ALL'}
          </button>
        ))}
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Extinguisher</th>
              <th>Date</th>
              <th>Status</th>
              <th>Issue</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(result.data || []).map((row) => {
              const ext = extMap[row.extinguisherId];
              return (
                <tr key={row.id}>
                  <td>{ext ? `${ext.serialNumber}` : row.extinguisherId}</td>
                  <td>
                    {row.scheduledDate?.slice?.(0, 10)} {row.scheduledTime}
                  </td>
                  <td>
                    <span className={`status-badge status-${row.status?.toLowerCase()}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>{row.issueReport || row.notes || '—'}</td>
                  <td>
                    {isAdmin && row.status === 'REQUESTED' && (
                      <>
                        <select
                          value={assignInspector}
                          onChange={(e) => setAssignInspector(e.target.value)}
                        >
                          <option value="">Inspector…</option>
                          {inspectors.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.firstName}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleAssign(row.id)}
                        >
                          Assign
                        </button>
                      </>
                    )}
                    {isInspector && row.status === 'ASSIGNED' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleStart(row.id)}
                      >
                        Start
                      </button>
                    )}
                    {isInspector && ['IN_PROGRESS', 'ASSIGNED', 'OVERDUE'].includes(row.status) && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleComplete(row.id)}
                      >
                        Complete
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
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
