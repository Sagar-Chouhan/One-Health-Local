import Pagination from "@/components/common/Pagination.jsx";
export function Status({ value }) {
  const label = value === true ? "ACTIVE" : value === false ? "INACTIVE" : value || "—";
  const positive = ["ACTIVE", "VERIFIED", "CLOSED", "FOLLOWED UP"].includes(label);
  return <span className={`district-status ${positive ? "positive" : ""}`}>{String(label).replaceAll("_", " ")}</span>;
}

export default function DistrictTable({ columns, rows = [], rowKey, loading, error, onRetry, page = 1, total = rows.length, pageSize = 25, onPage, empty = "No records found in your district." }) {
  return <div className="district-table-card">
    {loading ? <p className="district-empty" role="status">Loading records…</p> : error ? <div className="district-empty" role="alert"><p>{error.message || "Unable to load records."}</p>{onRetry && <button className="fbtn" onClick={onRetry}>Retry</button>}</div> :
      <div className="district-table-scroll" tabIndex={0} role="region" aria-label="District records">
        <table className="district-table"><thead><tr>{columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={rowKey(row)}>{columns.map((column) => <td key={column.key} data-column={column.key}>{column.render ? column.render(row) : row[column.key] ?? "—"}</td>)}</tr>)}
            {!rows.length && <tr><td colSpan={columns.length} className="district-empty">{empty}</td></tr>}
          </tbody></table>
      </div>}
    {onPage && <Pagination page={page} total={total} pageSize={pageSize} disabled={loading} onChange={onPage} />}
  </div>;
}
