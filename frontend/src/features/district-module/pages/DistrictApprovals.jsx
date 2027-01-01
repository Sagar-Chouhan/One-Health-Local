import { PortalFilter } from "@/components/common/Filter.jsx";
import { formatSubmissionTime } from "@/lib/dateFormat.js";
import VolunteerPhoto from "@/components/common/VolunteerPhoto.jsx";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApiQuery } from "@/store/api.js";
import DistrictPage from "@/features/district-module/components/DistrictPage.jsx";
import DistrictTable, { Status } from "@/features/district-module/components/DistrictTable.jsx";
import PersonDetails from "@/features/district-module/components/PersonDetails.jsx";
import { formatDateDMY, formatDateTimeDMY } from "@/lib/dateFormat.js";

const SECTIONS = [
  { key: "regs", label: "COHV registrations", resource: "registrations", count: "active_count" },
  { key: "alerts", label: "Alert escalations", resource: "alerts", count: "open_alerts" },
  { key: "verify", label: "Record verification", resource: "verifications", count: "awaiting_verification" },
];

export default function DistrictApprovals() {
  const [params, setParams] = useSearchParams();
  const [person, setPerson] = useState(null);
  const section = SECTIONS.find((tab) => tab.key === params.get("seg")) || SECTIONS[0];
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [filters, setFilters] = useState({});
  const summary = useApiQuery("/api/district/me/summary", {}, { auth: true });
  const query = useApiQuery(`/api/district/me/${section.resource}`, {
    ...filters, page, page_size: 25, ...(section.key === "regs" ? { status: "ACTIVE" } : {}),
  }, { auth: true });
  const identity = { key: "volunteer_name", label: "Volunteer", render: (row) => <span className="inline-flex items-center gap-2"><VolunteerPhoto url={row.photo_url} /><span><b>{row.volunteer_name}</b><small>{row.volunteer_code}</small></span></span> };
  const columns = section.key === "regs" ? [identity, { key: "department_name", label: "Department" }, { key: "supervisor_name", label: "Supervisor" }, { key: "village_name", label: "Village" }, { key: "status", label: "Status", render: (row) => <Status value={row.status} /> }, { key: "details", label: "Details", render: (row) => <button className="fbtn" onClick={() => setPerson(row)}>View details</button> }] : section.key === "alerts" ? [
    { key: "alert_name", label: "Alert", render: (row) => <><b>{row.alert_name}</b><small>{row.alert_code}</small></> }, identity,
    { key: "raised_at", label: "Raised at", render: (row) => <span style={{ whiteSpace: "nowrap" }}>{formatDateTimeDMY(row.captured_at || row.created_at)}</span> },
    { key: "current_stage", label: "Stage", render: (row) => <div style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "flex-start" }}><span>{String(row.current_stage || "—").replaceAll("_", " ")}</span>{row.escalated_to_nodal && <span className="district-status" style={{ background: "#fff1f2", color: "#be123c", borderColor: "#fecdd3" }}>Escalated</span>}</div> }, { key: "current_owner", label: "Current owner" },
    { key: "closure_status", label: "Status", render: (row) => <Status value={row.closure_status} /> }, { key: "description", label: "Description" },
  ] : [
    { key: "record_code", label: "Record ID" }, identity, { key: "record_type", label: "Type", render: (row) => row.record_type.replaceAll("_", " ") }, { key: "captured_at", label: "Submitted on", render: (row) => formatSubmissionTime(row.captured_at || row.created_at) },
    { key: "verification_status", label: "Status", render: (row) => <div style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "flex-start" }}><Status value={row.verification_status} />{row.escalated_to_nodal && <span className="district-status" style={{ background: "#fff1f2", color: "#be123c", borderColor: "#fecdd3" }}>Escalated</span>}</div> },
  ];
  return <DistrictPage title="Approvals" active="district-approvals">
    <nav className="district-tabs" aria-label="Approval sections">{SECTIONS.map((tab) => <button key={tab.key} className={tab.key === section.key ? "active" : ""} aria-current={tab.key === section.key ? "page" : undefined} onClick={() => { setPerson(null); setParams({ seg: tab.key }); }}>{tab.label}<span>{summary.data?.[tab.count] ?? "—"}</span></button>)}</nav>
    <div className="district-toolbar"><p className="district-muted">District oversight of registration, escalation and verification status.</p>{section.key === "regs" && <span className="district-muted">Active volunteers only</span>}</div>
    <PortalFilter mode="district" onApply={values => { setFilters(values); setParams({ seg: section.key }); }} />
    <DistrictTable columns={columns} rows={query.currentData?.data || []} rowKey={(row) => row.volunteer_id && section.key === "regs" ? row.volunteer_id : row.alert_id || `${row.record_type}-${row.record_id}`}
      loading={query.isFetching} error={query.error} onRetry={query.refetch} page={page} total={query.currentData?.total || 0} onPage={(value) => setParams({ ...Object.fromEntries(params), page: String(value) })} />
    {person && <PersonDetails person={person} onClose={() => setPerson(null)} />}
  </DistrictPage>;
}
