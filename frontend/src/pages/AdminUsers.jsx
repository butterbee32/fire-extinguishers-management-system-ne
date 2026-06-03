/** FEMS - Admin page: view registered end-user accounts (self-signup USER role) */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../api/client';
import Pagination from '../components/Pagination';

export default function AdminUsers() {
  const { token } = useAuth();
  const [result, setResult] = useState({ data: [], pagination: {} });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [error, setError] = useState('');

  const load = () =>
    userApi
      .listUsers(token, { page, limit, role: 'USER' })
      .then(setResult)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [token, page, limit]);

  return (
    <>
      <div className="page-header">
        <h2>Users</h2>
        <p className="subtitle">Accounts that registered through the public sign-up page</p>
      </div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card table-wrap">
        <h3>Registered users</h3>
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
                  No registered users yet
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
