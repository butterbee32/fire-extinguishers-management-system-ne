/** FEMS - Report summaries and CSV/PDF download UI */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { reportingApi, downloadReport } from '../api/client';

const REPORT_TYPES = [
  { id: 'inventory', label: 'Inventory', load: (t, p) => reportingApi.inventory(t, p) },
  { id: 'inspections', label: 'Inspections', load: (t) => reportingApi.inspections(t) },
  { id: 'compliance', label: 'Compliance', load: (t) => reportingApi.compliance(t) },
  { id: 'maintenance', label: 'Maintenance', load: (t) => reportingApi.maintenance(t) },
];

export default function Reports() {
  const { token, isUser, isAdmin, isInspector } = useAuth();
  if (isUser) {
    return <UserReports token={token} />;
  }
  if (!isAdmin && !isInspector) {
    return <p className="muted">Reports not available for your role.</p>;
  }
  return <AdminReports token={token} />;
}

function UserReports({ token }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    reportingApi.mySummary(token).then(setData);
  }, [token]);
  if (!data) return <p className="muted">Loading…</p>;
  return (
    <>
      <div className="page-header">
        <h2>My summary</h2>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <h3>Total extinguishers (site)</h3>
          <div className="value">{data.totalExtinguishers}</div>
        </div>
      </div>
      <div className="card">
        <h3>My inspections</h3>
        <pre style={{ fontSize: '0.85rem' }}>{JSON.stringify(data.myInspections, null, 2)}</pre>
      </div>
    </>
  );
}

function AdminReports({ token }) {
  const [selected, setSelected] = useState('inventory');
  const [period, setPeriod] = useState('monthly');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const runReport = async () => {
    setLoading(true);
    setError('');
    try {
      const def = REPORT_TYPES.find((r) => r.id === selected);
      const result = await def.load(token, selected === 'inventory' ? period : undefined);
      setData(result);
    } catch (e) {
      setError(e.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    try {
      await downloadReport(selected, format, token, selected === 'inventory' ? period : undefined);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Reports</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="report-cards">
        {REPORT_TYPES.map((r) => (
          <div
            key={r.id}
            className={`report-card ${selected === r.id ? 'selected' : ''}`}
            onClick={() => setSelected(r.id)}
            onKeyDown={(e) => e.key === 'Enter' && setSelected(r.id)}
            role="button"
            tabIndex={0}
          >
            <h4>{r.label}</h4>
            <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Click to select
            </p>
          </div>
        ))}
      </div>

      {selected === 'inventory' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <label>Period: </label>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary" onClick={runReport} disabled={loading}>
          {loading ? 'Loading…' : 'Run report'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => handleExport('csv')}>
          Export CSV
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => handleExport('pdf')}>
          Export PDF
        </button>
      </div>

      {data && (
        <div className="card">
          <h3>Report preview</h3>
          <pre style={{ overflow: 'auto', fontSize: '0.8rem', maxHeight: 400 }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </>
  );
}
