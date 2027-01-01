import { useId, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useApiQuery } from "@/store/api.js";

const control = "h-10 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 focus:border-[#802b48]";

function DownwardSelect({ label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div className="grid min-w-0 flex-[1_1_10rem] gap-1 text-xs font-semibold text-slate-700"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <button id={id} ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open}
          className={control + " flex items-center justify-between gap-2 text-left"}
          onClick={() => setOpen(!open)}
          onKeyDown={event => {
            if (["ArrowDown", "ArrowUp"].includes(event.key)) {
              event.preventDefault();
              setOpen(true);
            }
          }}>
          <span className="truncate">{options.find(option => option.value === value)?.label || "All"}</span>
          <svg aria-hidden="true" width="14" height="10" viewBox="0 0 14 10" fill="none">
            <path d="M2 2l5 5 5-5" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        {open && (
          <select autoFocus size={Math.min(6, options.length + 2)} aria-label={label} defaultValue={value}
            className="absolute inset-x-0 top-full z-50 mt-1 w-full overflow-y-auto rounded-lg border border-slate-300 bg-white p-1 text-sm font-normal text-slate-900 shadow-lg"
            onFocus={event => event.currentTarget.scrollIntoView({ block: "nearest" })}
            onClick={event => {
              if (event.target.tagName === "OPTION") {
                onChange(event.target.value);
                close();
              }
            }}
            onKeyDown={event => {
              if (event.key === "Enter" || event.key === "Escape") {
                event.preventDefault();
                if (event.key === "Enter") onChange(event.currentTarget.value);
                close();
              }
            }}>
            <option className="px-2 py-1" value="">All</option>
            {options.map(option => <option key={option.value} className="px-2 py-1" value={option.value}>{option.label}</option>)}
          </select>
        )}
      </div>
    </div>
  );
}

export default function Filter({ compact = false, initial = {}, fields = [], onApply, onDraftChange, children, placeholder = "Search records" }) {
  const [draft, setDraft] = useState(initial);
  function change(name, value) {
    const next = { ...draft, [name]: value };
    const changed = new Set([name]);
    for (const field of fields) {
      if (changed.has(field.parent)) {
        delete next[field.name];
        changed.add(field.name);
      }
    }
    setDraft(next);
    onDraftChange?.(next);
  }

  function submit(event) {
    event.preventDefault();
    const values = Object.entries(draft).map(([key, value]) => [key, value.trim()]);
    onApply(Object.fromEntries(values.filter(([, value]) => value)));
  }

  return (
    <form role="search" onSubmit={submit} className={compact
      ? "flex min-w-0 flex-[1_1_38rem] flex-wrap items-end gap-3"
      : "my-3 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"}>
      {fields.map(({ name, label, options, parent, type, disabled, downward }) => downward ? (
        <DownwardSelect key={name} label={label} options={options} value={draft[name] || ""} onChange={value => change(name, value)} />
      ) : (
        <label key={name} className="grid min-w-0 flex-[1_1_10rem] gap-1 text-xs font-semibold text-slate-700">
          {label}
          {options ? (
            <select className={control} disabled={disabled} value={draft[name] || ""} onChange={e => change(name, e.target.value)}>
              <option value="">All</option>
              {options.filter(o => !draft[parent] || (o.states ? o.states.has(draft[parent]) : o.parent == null || String(o.parent) === draft[parent])).map(o =>
                <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : <input className={control} type={type || "text"} value={draft[name] || ""} onChange={e => change(name, e.target.value)} />}
        </label>
      ))}
      {children}
      <label className="grid min-w-0 flex-[2_1_13rem] gap-1 text-xs font-semibold text-slate-700">
        Search
        <input className={control} type="search" maxLength={160} placeholder={placeholder} value={draft.q || ""} onChange={e => change("q", e.target.value)} />
      </label>
      <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:shrink-0">
        <button type="submit" className="h-10 rounded-lg bg-[#802b48] px-4 text-sm font-semibold text-white hover:bg-[#67213a]">Search</button>
        <button type="button" className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800" onClick={() => { setDraft({}); onDraftChange?.({}); onApply({}); }}>Clear</button>
      </div>
    </form>
  );
}

export function PortalFilter({ initial, mode, onApply, children }) {
  const account = useOutletContext();
  const national = mode === "nohm";
  const [draftState, setDraftState] = useState(initial?.filter_state || "");
  const state = national ? draftState : mode === "state" && account?.state_lgd_code;
  const districts = useApiQuery(national ? "/api/nohm/districts" : "/api/locations/districts",
    { state_lgd_code: state }, { auth: national, skip: !state });
  const departments = useApiQuery("/api/departments", {});
  const fields = [];
  if (national) fields.push({ name: "filter_state", label: "State", options: (account.stateFilter?.states || []).map(s => ({ value: s.state_lgd_code, label: s.state_name })) });
  if (state || national) fields.push({ name: "filter_district", parent: "filter_state", disabled: !state || districts.isFetching, label: "District", options: (districts.currentData || []).map(d => ({ value: d.district_lgd_code, label: d.district_name })) });
  fields.push({ name: "filter_department", label: "Department", options: (departments.data || []).map(d => ({ value: d.department_id, label: d.department_name })) });
  return <>
    <Filter initial={initial} onDraftChange={values => setDraftState(values.filter_state || "")} fields={fields} onApply={onApply}>{children}</Filter>
    {(account?.stateFilter?.error || districts.isError || departments.isError) && <p role="alert">Some filter options could not load.</p>}
  </>;
}

const localFields = [
  ["state_name", "State"], ["district_name", "District"], ["department_name", "Department"],
];

export function LocalFilter({ rows, ...props }) {
  const fields = localFields.flatMap(([name, label]) => {
    const values = [...new Set((rows || []).map(row => row[name]).filter(Boolean))].sort();
    if (!values.length) return [];
    const options = values.map(value => ({ value, label: value }));
    if (name !== "district_name") return [{ name, label, options }];
    const states = new Map();
    for (const row of rows) {
      if (!row.state_name || !row.district_name) continue;
      if (!states.has(row.district_name)) states.set(row.district_name, new Set());
      states.get(row.district_name).add(row.state_name);
    }
    return [{ name, label, parent: "state_name", options: options.map(o => ({ ...o, states: states.get(o.value) })) }];
  });
  return <Filter fields={fields} {...props} />;
}

export function portalParams(mode, filters) {
  if (mode !== "nohm") return filters;
  const { filter_state, filter_district, ...rest } = filters;
  return { ...rest, state_lgd_code: filter_state, district_lgd_code: filter_district };
}

export function matchesFilter(row, filters) {
  if (localFields.some(([key]) => filters[key] && row[key] !== filters[key])) return false;
  if (filters.filter_state && String(row.state_lgd_code) !== filters.filter_state) return false;
  if (filters.filter_district && String(row.district_lgd_code) !== filters.filter_district) return false;
  if (filters.filter_department && String(row.department_id) !== filters.filter_department) return false;
  if (!filters.q) return true;
  return Object.values(row).some(value => value != null && String(value).toLowerCase().includes(filters.q.toLowerCase()));
}
