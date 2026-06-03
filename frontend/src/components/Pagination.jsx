/** FEMS - Reusable table pagination controls */

export default function Pagination({ pagination, onPageChange, onLimitChange }) {
  if (!pagination) return null;
  const { page, totalPages, hasPrev, hasNext, total, limit } = pagination;

  return (
    <div className="pagination-bar">
      <span className="muted">
        {total} record{total !== 1 ? 's' : ''} · page {page} of {totalPages}
      </span>
      <div className="pagination-controls">
        <label>
          Per page
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!hasPrev} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
          const p = i + 1;
          return (
            <button
              key={p}
              type="button"
              className={`btn btn-sm ${p === page ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          );
        })}
        <button type="button" className="btn btn-ghost btn-sm" disabled={!hasNext} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
