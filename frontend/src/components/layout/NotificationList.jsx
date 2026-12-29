import { useToast } from "@/shell/ToastContext.jsx";
import VolunteerPhoto from "@/components/common/VolunteerPhoto.jsx";
import { useState } from "react";
import { apiAuthPost } from "@/lib/api.js";
import { formatDateTimeDMY } from "@/lib/dateFormat.js";
import { Icon } from "@/lib/icons.jsx";

const columns = "lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)_9rem_10rem] lg:items-center lg:gap-5";

export function notificationPath(mode) {
  return `/api/${mode === "supervisor" ? "supervisors" : mode}/me/alert-notifications`;
}

export default function NotificationList({ mode, query, rows, compact = false }) {
  const toast = useToast();
  const path = notificationPath(mode);
  const [marking, setMarking] = useState(false);
  const [failed, setFailed] = useState(false);
  const total = query.currentData?.length || 0;

  async function clearNotification(id, source) {
    setMarking(true);
    setFailed(false);
    try {
      const flag = source === "submission" ? "submission=true" : `report=${source === "report"}`;
      await apiAuthPost(`${path}/${id}/clear?${flag}`, {});
      toast("Notification cleared successfully.", "success");
    } catch {
      setFailed(true);
    } finally {
      setMarking(false);
    }
  }

  return (
    <div className="divide-y divide-slate-200 text-left text-slate-900">
      {!compact && rows.length > 0 && (
        <div className={`hidden ${columns} bg-[#f8f0eb] px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-600`}>
          <span>Volunteer / Sender</span><span>Notification</span><span>Date &amp; time</span><span className="text-right">Status / Action</span>
        </div>
      )}
      {failed && <p role="alert" className="p-3 text-sm text-red-700">Could not clear notification. Please try again.</p>}
      {query.isError ? (
        <p className="p-5 text-sm">Unable to load notifications. <button className="underline" onClick={() => query.refetch()}>Retry</button></p>
      ) : !query.currentData && query.isFetching ? (
        <p className="p-5 text-sm">Loading notifications...</p>
      ) : !rows.length ? (
        <p className="p-5 text-sm text-slate-500">{total ? "No matching notifications." : "No notifications yet."}</p>
      ) : rows.map(item => {
        const volunteer = item.source === "volunteer";
        const submission = item.source === "submission";
        const label = submission ? "Form submission" : volunteer ? "Volunteer" : item.source === "report" ? "Report escalation" : "Alert escalation";
        if (!compact) {
          const name = volunteer || submission ? item.volunteer_name : item.supervisor_name;
          const title = item.title?.replaceAll("_", " ");
          return (
            <article key={`${item.source}-${item.escalation_id}`}
              className={`grid gap-3 px-5 py-4 text-sm hover:bg-slate-50 [overflow-wrap:anywhere] ${columns}`}>
              <div className="flex items-center gap-3">
                <VolunteerPhoto url={item.photo_url} fallback={<span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${volunteer ? "bg-teal-50 text-teal-800" : "bg-rose-50 text-[#802b48]"}`}>
                  <Icon name={volunteer ? "user" : "bell"} />
                </span>} />
                <div>
                  <div className="font-semibold">{name || (volunteer ? "Volunteer" : "Supervisor")}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {volunteer ? [item.record_code || `#${item.volunteer_id}`, item.district_name].filter(Boolean).join(" / ") : label}
                  </div>
                </div>
              </div>
              <div>
                <div className="font-semibold">{volunteer ? title : [item.record_code, title].filter(Boolean).join(" · ")}</div>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-600">{item.remarks}</p>
              </div>
              <time className="text-xs font-medium text-slate-600">{formatDateTimeDMY(item.action_at)}</time>
              <div className="lg:text-right">
                {volunteer ? (
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.volunteer_read ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                    {item.volunteer_read ? "Read by volunteer" : "Unread by volunteer"}
                  </span>
                ) : (
                  <button type="button" disabled={marking} onClick={() => clearNotification(item.escalation_id, item.source)}
                    className="rounded-lg border border-[#dbc2ca] px-3 py-1.5 font-semibold text-[#802b48] hover:bg-rose-50 disabled:opacity-50">Clear</button>
                )}
              </div>
            </article>
          );
        }
        return (
          <article key={`${item.source}-${item.escalation_id}`} className="space-y-1.5 px-4 py-3 text-sm [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className={volunteer ? "font-bold text-teal-800" : "font-bold text-[#802b48]"}>{label}</span>
              <time className="text-slate-500">{formatDateTimeDMY(item.action_at)}</time>
            </div>
            <div className="font-semibold">
              <VolunteerPhoto url={item.photo_url} className="mr-2" />{volunteer ? `${item.volunteer_name} (#${item.volunteer_id})` : item.record_code}
              {item.title && <span> &middot; {item.title.replaceAll("_", " ")}</span>}
            </div>
            <p className="line-clamp-2 text-xs text-slate-700">{item.remarks}</p>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              {volunteer ? <>
                <span>{[item.record_code, item.district_name].filter(Boolean).join(" / ")}</span>
                <span className="shrink-0">{item.volunteer_read ? "Read by volunteer" : "Unread by volunteer"}</span>
              </> : <>
                <span>{submission ? item.volunteer_name : item.supervisor_name || "Supervisor"}</span>
                <button type="button" disabled={marking} onClick={() => clearNotification(item.escalation_id, item.source)}
                  className="font-bold text-[#802b48] hover:underline disabled:opacity-50">Clear</button>
              </>}
            </div>
          </article>
        );
      })}
    </div>
  );

}
