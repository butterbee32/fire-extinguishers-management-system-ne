/** FEMS - Role-aware dashboard summary and KPI cards */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { reportingApi } from '../api/client';

export default function Dashboard() {
  const { token, isUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loader = isUser ? reportingApi.mySummary(token) : reportingApi.dashboard(token);
    loader.then(setData).catch((e) => setError(e.message));
  }, [token, isUser]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <p className="muted">Loading dashboard…</p>;

  const inv = data.inventory || {};
  const insp = (data.inspections || []).reduce((acc, row) => {
    acc[row.status] = row.count;
    return acc;
  }, {});

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <h3>Total Extinguishers</h3>
          <div className="value">{inv.total ?? 0}</div>
        </div>
        <div className="kpi-card">
          <h3>Pending Inspections</h3>
          <div className="value">{insp.PENDING ?? 0}</div>
        </div>
        <div className="kpi-card">
          <h3>Overdue Inspections</h3>
          <div className="value">{insp.OVERDUE ?? 0}</div>
        </div>
        <div className="kpi-card">
          <h3>Expired Units</h3>
          <div className="value">{data.expiredExtinguishers ?? 0}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Inventory by status</h3>
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {(inv.byStatus || []).map((r) => (
                <tr key={r.status}>
                  <td>{r.status}</td>
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Inventory by type</h3>
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {(inv.byType || []).map((r) => (
                <tr key={r.type}>
                  <td>{r.type}</td>
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <p className="muted" style={{ margin: 0 }}>
          Last updated: {new Date(data.generatedAt).toLocaleString()}
        </p>
      </div>
    </>
  );
}
