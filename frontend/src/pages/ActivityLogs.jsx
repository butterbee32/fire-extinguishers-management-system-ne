/** FEMS - Admin audit trail of system activity logs */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../api/client';
import Pagination from '../components/Pagination';

export default function ActivityLogs() {
  const { token } = useAuth();
  const [result, setResult] = useState({ data: [], pagination: {} });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    userApi.activityLogs(token, { page, limit }).then(setResult);
  }, [token, page, limit]);

  return (
    <>
      <div className="page-header">
        <h2>Activity logs</h2>
      </div>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {result.data.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.createdAt).toLocaleString()}</td>
                <td>{log.user?.email || '—'}</td>
                <td>{log.action}</td>
                <td>
                  <code style={{ fontSize: '0.75rem' }}>
                    {log.details ? JSON.stringify(log.details) : '—'}
                  </code>
                </td>
              </tr>
            ))}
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
