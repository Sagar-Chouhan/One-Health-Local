import { matchesFilter, PortalFilter, portalParams } from "@/components/common/Filter.jsx";
import VolunteerPhoto from "@/components/common/VolunteerPhoto.jsx";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApiQuery } from "@/store/api.js";
import DistrictPage from "@/features/district-module/components/DistrictPage.jsx";
import DistrictTable, { Status } from "@/features/district-module/components/DistrictTable.jsx";
import PersonDetails from "@/features/district-module/components/PersonDetails.jsx";
import { usePortal } from "@/features/state-module/api.js";

export default function StateTeam() {
  const { mode, prefix, apiBase, scope, area } = usePortal();
  const [params, setParams] = useSearchParams();
  const [person, setPerson] = useState(null);
  const [filters, setFilters] = useState(() => ({
    filter_state: String(scope.state_lgd_code || ""),
    filter_district: String(scope.district_lgd_code || ""),
  }));
  const volunteersView = params.get("view") === "volunteers";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const supervisorId = params.get("supervisor_id") || "";
  const supervisors = useApiQuery(`${apiBase}/supervisor-performance`, mode === "nohm" ? { state_lgd_code: filters.filter_state, district_lgd_code: filters.filter_district } : scope, { auth: true });
  const volunteers = useApiQuery(`${apiBase}/volunteers`, {
    ...portalParams(mode, filters), page, page_size: 25, supervisor_id: supervisorId,
  }, { auth: true, skip: !volunteersView });
  const filtered = useMemo(() => (supervisors.currentData || []).filter(row => matchesFilter(row, filters)), [supervisors.currentData, filters]);
  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries(changes)) { if (value) next.set(key, value); else next.delete(key); }
    setParams(next);
  };
  const showVolunteers = (row) => { setParams({ view: "volunteers", supervisor_id: String(row.supervisor_id) }); };
  const columns = volunteersView ? [
    { key: "volunteer_name", label: "Volunteer", render: (row) => <span className="inline-flex items-center gap-2"><VolunteerPhoto url={row.photo_url} /><span><b>{row.volunteer_name}</b><small>{row.volunteer_code}</small></span></span> },
    { key: "district_name", label: "District" }, { key: "department_name", label: "Department" }, { key: "designation", label: "Designation" },
    { key: "supervisor_name", label: "Supervisor", render: (row) => row.supervisor_name || "Unassigned" },
    { key: "village_name", label: "Village" }, { key: "block_name", label: "Block" },
    { key: "status", label: "Status", render: (row) => <Status value={row.status} /> },
    { key: "details", label: "Details", render: (row) => <button className="fbtn" onClick={() => setPerson(row)}>View details</button> },
  ] : [
    { key: "supervisor_name", label: "Supervisor", render: (row) => <><b>{row.supervisor_name}</b><small>{row.supervisor_code}</small></> },
    { key: "district_name", label: "District" }, { key: "designation", label: "Designation" }, { key: "department_name", label: "Department" },
    { key: "block_name", label: "Block" }, { key: "team_total", label: "COHVs", render: (row) => <button className="district-link" onClick={() => showVolunteers(row)}>{row.team_total || 0} volunteers</button> },
    { key: "total_records", label: "Activity records", render: (row) => row.total_records || 0 },
    { key: "is_active", label: "Status", render: (row) => <Status value={row.is_active} /> },
    { key: "details", label: "Details", render: (row) => <button className="fbtn" onClick={() => setPerson(row)}>View details</button> },
  ];
  const query = volunteersView ? volunteers : supervisors;
  if (mode === "nohm") columns.splice(1, 0, { key: "state_name", label: "State / UT" });
  return <DistrictPage listFilter mode={mode} title="Supervisors & COHVs" active={`${prefix}-team`}>
    <nav className="district-tabs" aria-label="Team views"><button className={!volunteersView ? "active" : ""} aria-current={!volunteersView ? "page" : undefined} onClick={() => { setPerson(null); setParams({}); }}>Supervisors</button><button className={volunteersView ? "active" : ""} aria-current={volunteersView ? "page" : undefined} onClick={() => { setPerson(null); setParams({ view: "volunteers" }); }}>Volunteers</button></nav>
    <PortalFilter initial={filters} mode={mode} onApply={values => { setFilters(values); update(filters.filter_state !== values.filter_state || filters.filter_district !== values.filter_district ? { supervisor_id: "" } : {}); }}>
      {volunteersView && <label className="grid min-w-0 flex-[1_1_14rem] gap-1 text-xs font-semibold text-slate-700">Reporting supervisor<select className="h-10 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 focus:border-[#802b48]" value={supervisorId} onChange={(event) => update({ supervisor_id: event.target.value })}><option value="">All supervisors</option>{(supervisors.data || []).map((row) => <option key={row.supervisor_id} value={row.supervisor_id}>{row.supervisor_name} · {row.department_name || row.supervisor_code}{mode === "nohm" ? ` · ${row.state_name || ""}` : ""}</option>)}</select></label>}
    </PortalFilter>
    <div className="district-toolbar">
      {volunteersView && <span className="district-muted">Active volunteers only</span>}
      <p className="district-muted">Supervisors and volunteers across {area}</p>
    </div>
    <DistrictTable columns={columns} rows={volunteersView ? volunteers.currentData?.data || [] : filtered.slice((page - 1) * 25, page * 25)}
      rowKey={(row) => volunteersView ? row.volunteer_id : row.supervisor_id} loading={query.isFetching} error={query.error} onRetry={query.refetch}
      page={page} total={volunteersView ? volunteers.currentData?.total || 0 : filtered.length} onPage={(value) => update({ page: String(value) })} />
    {person && <PersonDetails person={person} supervisor={!volunteersView} onClose={() => setPerson(null)} />}
  </DistrictPage>;
}
