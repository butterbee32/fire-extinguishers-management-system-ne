/** FEMS - Fire extinguisher inventory list and CRUD UI */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { extinguisherApi, ApiError } from '../api/client';
import Pagination from '../components/Pagination';

const TYPES = ['WATER', 'CO2', 'FOAM', 'DRY_CHEMICAL'];
const SIZES = ['2.5_LB', '5_LB', '9_LB', '12_LB'];

const SIZE_LABELS = {
  '2.5_LB': '2.5 lb',
  '5_LB': '5 lb',
  '9_LB': '9 lb',
  '12_LB': '12 lb',
};

function formatSize(size) {
  if (size === '1.5_LB') return '2.5 lb';
  return SIZE_LABELS[size] || size?.replace('_', ' ') || size;
}
const STATUSES = ['ACTIVE', 'EXPIRED', 'MAINTENANCE', 'DECOMMISSIONED'];

const emptyForm = {
  serialNumber: '',
  location: '',
  type: 'CO2',
  size: '5_LB',
  installationDate: '',
  expiryDate: '',
  status: 'ACTIVE',
};

function StatusBadge({ status }) {
  const cls = status?.toLowerCase().replace('_', '-') || 'active';
  return <span className={`status-badge status-${cls}`}>{status}</span>;
}

export default function Extinguishers() {
  const { token, isAdmin } = useAuth();
  const [result, setResult] = useState({ data: [], pagination: {} });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filter, setFilter] = useState({ search: '', status: '', type: '' });
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const load = () =>
    extinguisherApi
      .list(token, { page, limit })
      .then(setResult)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [token, page, limit]);

  const items = result.data || [];
  const filtered = items.filter((x) => {
    if (filter.status && x.status !== filter.status) return false;
    if (filter.type && x.type !== filter.type) return false;
    if (filter.search) {
      const s = filter.search.toLowerCase();
      if (
        !x.serialNumber.toLowerCase().includes(s) &&
        !x.location.toLowerCase().includes(s)
      )
        return false;
    }
    return true;
  });

  const openCreate = () => {
    setForm(emptyForm);
    setModal('create');
  };

  const openEdit = (row) => {
    setForm({
      serialNumber: row.serialNumber,
      location: row.location,
      type: row.type,
      size: row.size,
      installationDate: row.installationDate?.slice(0, 10),
      expiryDate: row.expiryDate?.slice(0, 10),
      status: row.status,
    });
    setModal({ edit: row.id });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal === 'create') {
        await extinguisherApi.create(form, token);
      } else {
        await extinguisherApi.update(modal.edit, form, token);
      }
      setModal(null);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this extinguisher?')) return;
    try {
      await extinguisherApi.remove(id, token);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Fire Extinguishers</h2>
        {isAdmin && (
          <button type="button" className="btn btn-secondary" onClick={openCreate}>
            + Add Extinguisher
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid-2">
          <div className="form-group" style={{ margin: 0 }}>
            <label>Search location / serial</label>
            <input
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
              placeholder="Search…"
            />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1, margin: 0 }}>
              <label>Status</label>
              <select
                value={filter.status}
                onChange={(e) => setFilter({ ...filter, status: e.target.value })}
              >
                <option value="">All</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ flex: 1, margin: 0 }}>
              <label>Type</label>
              <select
                value={filter.type}
                onChange={(e) => setFilter({ ...filter, type: e.target.value })}
              >
                <option value="">All</option>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Serial</th>
              <th>Location</th>
              <th>Type</th>
              <th>Size</th>
              <th>Status</th>
              <th>Expiry</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-state">
                  No extinguishers found
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id}>
                  <td>{row.serialNumber}</td>
                  <td>{row.location}</td>
                  <td>{row.type}</td>
                  <td>{formatSize(row.size)}</td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                  <td>{row.expiryDate?.slice(0, 10)}</td>
                  {isAdmin && (
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ marginLeft: 8 }}
                        onClick={() => handleDelete(row.id)}
                      >
                        Delete
                      </button>
                    </td>
                  )}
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

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modal === 'create' ? 'Add Extinguisher' : 'Edit Extinguisher'}</h3>
            <form onSubmit={handleSave}>
              {['serialNumber', 'location'].map((f) => (
                <div className="form-group" key={f}>
                  <label>{f === 'serialNumber' ? 'Serial Number' : 'Location'}</label>
                  <input
                    value={form[f]}
                    onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                    required
                  />
                </div>
              ))}
              <div className="grid-2">
                <div className="form-group">
                  <label>Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    {TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Size</label>
                  <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {SIZE_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label>Installation Date</label>
                  <input
                    type="date"
                    value={form.installationDate}
                    onChange={(e) => setForm({ ...form, installationDate: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Expiry Date</label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
