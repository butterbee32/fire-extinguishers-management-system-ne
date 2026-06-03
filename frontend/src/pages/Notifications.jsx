/** FEMS - In-app notifications list and read actions */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../api/client';

export default function Notifications() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const load = () =>
    notificationApi
      .list(token)
      .then(setItems)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [token]);

  const markRead = async (id) => {
    await notificationApi.markRead(id, token);
    load();
  };

  return (
    <>
      <div className="page-header">
        <h2>Notifications</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {items.length === 0 ? (
          <p className="empty-state">No notifications</p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items.map((n) => (
              <li
                key={n.id}
                style={{
                  padding: '14px 0',
                  borderBottom: '1px solid var(--border)',
                  opacity: n.read ? 0.7 : 1,
                }}
              >
                <strong>{n.title}</strong>
                {!n.read && (
                  <span className="status-badge status-pending" style={{ marginLeft: 8 }}>
                    New
                  </span>
                )}
                <p style={{ margin: '6px 0', fontSize: '0.9rem' }}>{n.message}</p>
                <small className="muted">{new Date(n.createdAt).toLocaleString()}</small>
                {!n.read && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ marginLeft: 12 }}
                    onClick={() => markRead(n.id)}
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
