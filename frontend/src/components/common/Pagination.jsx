export default function Pagination({ total, page, pageSize, onChange, onPageSizeChange, disabled = false }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(1, Math.min(page, pages));
  const start = Math.max(1, Math.min(current - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  const button = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-[#802b48] disabled:cursor-not-allowed disabled:opacity-40";
  if (!total && page === 1) return null;

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
      <div className="flex flex-wrap items-center gap-4">
        <span role="status">Showing <b>{total ? (current - 1) * pageSize + 1 : 0}&ndash;{Math.min(current * pageSize, total)}</b> of <b>{total}</b></span>
        {onPageSizeChange && (
          <label className="flex items-center gap-2">Rows per page
            <select className="rounded-md border border-slate-300 bg-white p-1.5" value={pageSize}
              disabled={disabled} onChange={event => onPageSizeChange(Number(event.target.value))}>
              {[10, 25, 50].map(size => <option key={size}>{size}</option>)}
            </select>
          </label>
        )}
      </div>
      {(pages > 1 || page > 1) && (
        <div className="flex items-center gap-1">
          <button type="button" className={button} disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>&lsaquo; Prev</button>
          <span className="px-2 sm:hidden">{current} / {pages}</span>
          {numbers.map(number => (
            <button key={number} type="button" disabled={disabled} aria-label={`Page ${number}`}
              className={`${button} !hidden sm:!inline-flex aria-[current=page]:!bg-[#802b48] aria-[current=page]:!text-white`}
              aria-current={number === current ? "page" : undefined} onClick={() => onChange(number)}>
              {number}
            </button>
          ))}
          <button type="button" className={button} disabled={disabled || page >= pages} onClick={() => onChange(page + 1)}>Next &rsaquo;</button>
        </div>
      )}
    </nav>
  );
}
