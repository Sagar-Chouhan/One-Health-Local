import { useEffect } from "react";
import { useApiQuery } from "@/store/api.js";
import VolunteerPhoto from "@/components/common/VolunteerPhoto.jsx";
import { formatDateTimeDMY } from "@/lib/dateFormat.js";
import AttachmentViewer from "@/components/common/AttachmentViewer.jsx";
import { SubmittedDetails } from "@/components/common/RecordDetailsModal.jsx";

function Field({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="whitespace-pre-wrap text-sm text-slate-900">{children || "—"}</dd>
    </div>
  );
}

export default function AlertDetailsModal({ alert, onClose }) {
  const query = useApiQuery(`/api/supervisors/me/alerts/${alert.alert_id}/details`, {}, {
    auth: true, refetchOnMountOrArgChange: true,
  });
  const { event, volunteer_photo_url: photo, history } = query.currentData || {};
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="alert-heading"
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white text-left text-slate-900 shadow-xl [overflow-wrap:anywhere]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="font-mono text-[#802b48]">{alert.alert_code}</span>
              <span className="rounded-full bg-slate-100 px-2 py-1">{alert.closure_status}</span>
              {alert.severity !== "—" && <span>Risk · {alert.severity}</span>}
            </div>
            <h2 id="alert-heading" className="mt-1 text-xl font-bold">{alert.alert_name}</h2>
          </div>
          <button type="button" aria-label="Close alert details" className="p-2 text-2xl" onClick={onClose}>&times;</button>
        </div>
        <div className="space-y-5 overflow-y-auto p-5">
          <dl className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <Field label="Reported by">
              <span className="flex items-center gap-3">
                <VolunteerPhoto url={photo || alert.photo_url} />
                <span><strong>{alert.volunteer_name}</strong><span className="block text-xs text-slate-600">{alert.volunteer_code}</span></span>
              </span>
            </Field>
            <Field label="Location">{[alert.village_name, alert.block_name, alert.district_name, alert.state_name].filter(Boolean).join(" · ")}</Field>
            <Field label="Raised at">{formatDateTimeDMY(alert.captured_at || alert.created_at || alert.alert_date)}</Field>
            <Field label="Workflow stage">{[alert.stage, alert.owner_label || alert.current_owner].filter(Boolean).join(" · ")}</Field>
          </dl>
          {query.isError ? (
            <p role="alert" className="text-sm text-red-700">Could not load event details. <button className="underline" onClick={() => query.refetch()}>Retry</button></p>
          ) : !query.currentData ? <p role="status">Loading event details…</p> : event ? (
            <>
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-[#802b48]">Source event · {event.record_code}</div>
                <h3 className="mt-1 font-bold">{event.event_type_other || event.event_type || "Event report"}</h3>
                <p className="mt-1 text-xs text-slate-600">{[event.sector_code, event.verification_status].filter(Boolean).join(" · ")}</p>
              </div>
              {!!event.attachments?.length && (
                <AttachmentViewer attachments={event.attachments} title="Event photos and attachments" requireTeamAccess />
              )}
              <SubmittedDetails detail={event} />
            </>
          ) : <p className="text-sm text-slate-500">No event report is linked to this alert.</p>}
          <dl className="space-y-3">
            {alert.description && ![event?.description, event?.observations].includes(alert.description) &&
              <Field label="Alert observation">{alert.description}</Field>}
            {alert.action_taken && alert.action_taken !== event?.action_taken &&
              <Field label="Action taken on ground">{alert.action_taken}</Field>}
            {alert.closure_status === "CLOSED" && (
              <Field label="Closure details">{[alert.closed_by_name, alert.closed_by_department,
                alert.closed_at && formatDateTimeDMY(alert.closed_at), alert.closure_remarks].filter(Boolean).join(" · ")}</Field>
            )}
          </dl>
          {!!history?.length && (
            <section className="border-t border-slate-200 pt-4">
              <h3 className="font-bold">Alert history</h3>
              {history.map(row => (
                <div key={row.escalation_id} className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="text-xs text-slate-500">{formatDateTimeDMY(row.action_at)} · {row.stage}</div>
                  <strong>{[row.from_supervisor_name, row.from_department_name].filter(Boolean).join(" · ")}</strong>
                  {row.escalation_type && <> → {[row.target_supervisor_name || row.target_admin_name, row.target_department_name].filter(Boolean).join(" · ") || row.escalation_type}</>}
                  {row.remarks && <p className="mt-1 whitespace-pre-wrap">{row.remarks}</p>}
                </div>
              ))}
            </section>
          )}
        </div>
        <div className="flex justify-end border-t border-slate-200 px-5 py-3">
          <button type="button" className="rounded-lg bg-[#802b48] px-5 py-2 text-sm font-bold text-white" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}
