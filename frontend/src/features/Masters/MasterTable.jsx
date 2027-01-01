import Filter from "@/components/common/Filter.jsx";
import { useToast } from "@/shell/ToastContext.jsx";
import VolunteerPhoto from "@/components/common/VolunteerPhoto.jsx";
import { useEffect, useState } from "react";
import { masterRequest, mutateMaster } from "./api.js";
import { buttonStyle, dangerStyle, inputStyle, label, primaryStyle } from "./fields.js";
import MasterRecordDialog from "./MasterRecordDialog.jsx";

function displayValue(value) {
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (Array.isArray(value)) return value.join(", ");
  return value ?? "—";
}

function StatusValue({ active }) {
  const color = active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {displayValue(active)}
    </span>
  );
}

function VolunteerStatus({ status }) {
  const active = status === "ACTIVE";
  const color = active ? "bg-emerald-50 text-emerald-800" : status === "REJECTED" || status === "SUSPENDED" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{status}</span>;
}

function choicePair(choice) {
  return typeof choice === "object" ? [String(choice.value), choice.label] : [choice, choice];
}

const volunteerWidths = {
  volunteer_id: "w-14",
  volunteer_code: "w-32 whitespace-nowrap tabular-nums",
  photo_path: "w-16",
  volunteer_name: "min-w-32",
  mobile_no: "w-28 whitespace-nowrap tabular-nums",
  email: "min-w-40 [overflow-wrap:anywhere]",
  department_name: "min-w-36",
  status: "w-24",
};

function recordValue(record, column) {
  if (record.display_values && Object.hasOwn(record.display_values, column)) {
    return displayValue(record.display_values[column]);
  }
  return displayValue(record[column]);
}

export default function MasterTable({ master, onAccessError, onCatalogChange }) {
  const toast = useToast();
  const [controls, setControls] = useState({ q: "", filters: [], page: 1, pageSize: 25 });
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [action, setAction] = useState(null);
  const [editError, setEditError] = useState("");
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: controls.q, page: controls.page, page_size: controls.pageSize });
    for (const value of controls.filters) params.append("filters", value);
    masterRequest(`/${master.name}`, { params, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(result.total / controls.pageSize));
        if (controls.page > lastPage) {
          setControls((previous) => ({ ...previous, page: lastPage }));
          return;
        }
        setData(result);
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted || onAccessError(error)) return;
        setLoadError(error.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [controls, master.name, onAccessError, refresh]);

  const parents = {
    district_lgd_code: "state_lgd_code",
    block_lgd_code: "district_lgd_code",
    gram_panchayat_lgd_code: "block_lgd_code",
    village_lgd_code: "gram_panchayat_lgd_code",
  };
  const filterFields = master.filters.map(field => {
    const parent = parents[field.name];
    const options = field.type === "boolean"
      ? [{ value: "true", label: "Yes" }, { value: "false", label: "No" }]
      : field.choices?.length ? field.choices.map(choice => {
          const [value, text] = choicePair(choice);
          return { value, label: text, parent: choice.parents?.[parent] };
        }) : undefined;
    return { name: field.name, label: field.label || label(field.name), parent, options,
      type: field.type === "integer" ? "number" : "text" };
  });

  function applyFilters({ q = "", ...values }) {
    const filters = Object.entries(values).map(([name, value]) => name + ":" + value);
    changePage({ q, filters, page: 1 });
  }

  function changePage(changes) {
    setLoadError("");
    setLoading(true);
    setControls((previous) => ({ ...previous, ...changes }));
  }

  function reload() {
    setLoadError("");
    setLoading(true);
    setRefresh((previous) => previous + 1);
  }

  function open(mode, record = null) {
    setNotice("");
    setEditError("");
    setAction({ mode, record });
  }

  async function save(values) {
    const { mode, record } = action;
    if (mode === "edit" && !Object.keys(values).length) {
      setAction(null);
      setNotice("No changes to save.");
      return;
    }
    setWorking(true);
    setEditError("");
    try {
      const key = record?.[master.key];
      const updatedAt = record?.updated_at;
      if (mode === "create") {
        await mutateMaster(master.name, { method: "POST", body: { values } });
      } else if (mode === "delete") {
        await mutateMaster(master.name, { method: "DELETE", key, params: new URLSearchParams({ expected_updated_at: updatedAt }) });
      } else {
        await mutateMaster(master.name, { method: "PATCH", key, body: { changes: values, expected_updated_at: updatedAt } });
      }
      setAction(null);
      toast({ create: "Record created successfully.", delete: "Record deleted successfully.", edit: "Record saved successfully." }[mode], "success");
      if (master.name === "role_master" || (master.name === "sector_master" && mode !== "edit")) await onCatalogChange();
      reload();
    } catch (error) {
      if (!onAccessError(error)) setEditError(error.message);
    } finally {
      setWorking(false);
    }
  }

  const volunteers = master.name === "volunteer_registration";
  const columns = volunteers
    ? master.columns.flatMap((column) => column === "volunteer_name" ? ["photo_path", column] : [column])
    : master.columns;
  const cellStyle = (column) => volunteers
    ? "px-2 text-[13px] leading-5 " + (volunteerWidths[column] || "")
    : "min-w-24 px-3";
  const pageCount = Math.max(1, Math.ceil((data?.total || 0) / controls.pageSize));
  const atFirstPage = loading || controls.page <= 1;
  const atLastPage = loading || controls.page >= pageCount;
  return (
    <section aria-labelledby="master-table-title" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <h2 id="master-table-title" className="text-lg font-bold text-slate-900 sm:text-xl">{master.label}</h2>
        <button type="button" className={`${primaryStyle} shrink-0`} onClick={() => open("create")}>Add record</button>
      </header>
      <Filter fields={filterFields} onApply={applyFilters} />
      {notice && <p role="status" className="m-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {loadError ? (
        <div className="p-4 text-sm text-red-800" role="alert">
          <p className="mb-2">{loadError}</p>
          <button type="button" onClick={reload} className={buttonStyle}>Retry</button>
        </div>
      ) : loading ? (
        <p role="status" className="p-4 text-sm text-slate-600">Loading records…</p>
      ) : (
        <div className="overflow-x-auto focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-[#802b48]" role="region" aria-label="Records table" tabIndex={0}>
          <table className="w-full min-w-[30rem] border-collapse text-center text-sm">
            <thead className="border-b border-slate-200 bg-slate-100/75 text-xs font-semibold text-slate-700">
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col" className={cellStyle(column) + " py-3 text-center align-middle"}>
                    {volunteers && column === "photo_path" ? "Photo" : volunteers && column === "volunteer_id" ? "ID" : master.column_labels?.[column] || label(column)}
                  </th>
                ))}
                <th scope="col" className="sticky right-0 w-px bg-slate-100 px-3 py-3 text-center shadow-[-1px_0_0_#e2e8f0]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.records.map((item) => (
                <tr key={item[master.key]} className="border-t border-slate-100 bg-white text-slate-800 even:bg-slate-50 hover:bg-[#fbf4f7]">
                  {columns.map((column) => (
                    <td key={column} className={`${cellStyle(column)} py-2.5 text-center align-middle break-words ${column === master.key ? "whitespace-nowrap tabular-nums text-slate-600" : ""}`}>
                      {volunteers && column === "photo_path" ? (
                        <VolunteerPhoto
                          url={item.photo_path ? `/api/uploads/${item.photo_path}` : null}
                          className="!rounded-full"
                          fallback={<span className="text-slate-400">&mdash;</span>}
                        />
                      ) : volunteers && column === "volunteer_name" ? (
                        <span className="text-balance font-medium [overflow-wrap:anywhere]">{recordValue(item, column)}</span>
                      ) : column === "volunteer_name" ? (
                        <div className="flex items-center justify-center gap-2">
                          {item.photo_path && <VolunteerPhoto url={`/api/uploads/${item.photo_path}`} className="!rounded-full" />}
                          <span className="min-w-0 text-balance font-medium [overflow-wrap:anywhere]">{recordValue(item, column)}</span>
                        </div>
                      ) : column === "is_active" ? <StatusValue active={item[column]} /> : column === "status" ? <VolunteerStatus status={item[column]} /> : recordValue(item, column)}
                    </td>
                  ))}
                  <td className="sticky right-0 bg-inherit px-2 py-2 shadow-[-1px_0_0_#e2e8f0] sm:px-3">
                    <div className="flex justify-center gap-1.5 whitespace-nowrap sm:gap-2">
                      <button type="button" aria-label={`Edit record ${item[master.key]}`} className={`${buttonStyle} !px-2 !py-1.5 !text-xs sm:!px-3`} onClick={() => open("edit", item)}>Edit</button>
                      <button type="button" aria-label={`Delete record ${item[master.key]}`} className={`${dangerStyle} !px-2 !py-1.5 !text-xs sm:!px-3`} onClick={() => open("delete", item)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!data.records.length && (
                <tr><td colSpan={columns.length + 1} className="p-5 text-center text-slate-600">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-slate-200 bg-slate-50/75 px-4 py-3 text-sm text-slate-600 sm:px-5">
        <span className="tabular-nums">{data?.total ?? 0} records</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex items-center gap-2">
            Rows per page
            <select value={controls.pageSize} className={inputStyle} onChange={(event) => changePage({ pageSize: Number(event.target.value), page: 1 })}>
              {[10, 25, 50, 100].map((size) => <option key={size}>{size}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button className={buttonStyle} type="button" disabled={atFirstPage} onClick={() => changePage({ page: 1 })}>First</button>
            <button className={buttonStyle} type="button" disabled={atFirstPage} onClick={() => changePage({ page: controls.page - 1 })}>Previous</button>
            <span className="whitespace-nowrap tabular-nums">Page {controls.page} of {pageCount}</span>
            <button className={buttonStyle} type="button" disabled={atLastPage} onClick={() => changePage({ page: controls.page + 1 })}>Next</button>
            <button className={buttonStyle} type="button" disabled={atLastPage} onClick={() => changePage({ page: pageCount })}>Last</button>
          </div>
        </div>
      </div>
      {action && <MasterRecordDialog master={master} action={action} working={working} error={editError} onSubmit={save} onClose={() => {
        setAction(null);
        if (editError) reload();
      }} />}
    </section>
  );
}
