import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Icon } from "@/lib/icons.jsx";
import { apiAuthPost } from "@/lib/api.js";
import { formatDateTimeDMY } from "@/lib/dateFormat.js";
import { api, getRequestArgs, useApiQuery } from "@/store/api.js";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const summaryQuery = useApiQuery(
    "/api/supervisors/me/summary",
    {},
    { auth: true, pollingInterval: 60000 }
  );
  const alertsQuery = useApiQuery(
    "/api/supervisors/me/alerts",
    {},
    { auth: true, skip: !open, refetchOnMountOrArgChange: true }
  );

  const unseenCount = summaryQuery.data?.unseen_received_alerts || 0;

  const receivedAlerts = useMemo(() => {
    const list = alertsQuery.currentData || alertsQuery.data || [];
    return list.filter((a) => a.origin_scope === "RECEIVED").slice(0, 6);
  }, [alertsQuery.currentData, alertsQuery.data]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const markSeen = async () => {
    if (marking) return;
    setMarking(true);
    try {
      await apiAuthPost("/api/supervisors/me/alerts/mark-seen", {});
      dispatch(
        api.util.updateQueryData(
          "getRequest",
          getRequestArgs("/api/supervisors/me/summary", {}, true),
          (draft) => {
            if (draft) draft.unseen_received_alerts = 0;
          }
        )
      );
    } catch {
      // Keep UI responsive even if mark-seen fails transiently.
    } finally {
      setMarking(false);
    }
  };

  const handleOpenReceived = async () => {
    setOpen(false);
    if (unseenCount > 0) await markSeen();
    navigate(
      receivedAlerts.length > 0
        ? "/supervisor-approvals?seg=alerts&filter=received"
        : "/supervisor-approvals?seg=alerts"
    );
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unseenCount > 0
            ? `Notifications (${unseenCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="menu"
        title="Notifications"
        className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full border-0 cursor-pointer transition-colors ${
          open ? "bg-[#8a3f57] text-white" : "bg-transparent text-white hover:bg-black/15"
        }`}
      >
        <Icon name="bell" className="w-5 h-5" />
        {unseenCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#1e293b] text-[10px] font-extrabold leading-none inline-flex items-center justify-center shadow-sm ring-2 ring-[#b85c78]"
          >
            {unseenCount > 99 ? "99+" : unseenCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Alert notifications"
          className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-24px)] rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-bold text-slate-900">Notifications</span>
              {unseenCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#802b48] text-white text-[10px] font-bold">
                  {unseenCount} new
                </span>
              )}
            </div>
            {unseenCount > 0 && (
              <button
                type="button"
                disabled={marking}
                onClick={markSeen}
                className="text-xs font-semibold text-[#802b48] hover:underline bg-transparent border-0 p-0 cursor-pointer disabled:opacity-50"
              >
                {marking ? "Marking…" : "Mark all read"}
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {alertsQuery.isLoading ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                Loading notifications…
              </div>
            ) : alertsQuery.isError ? (
              <div className="px-4 py-6 text-center text-xs text-rose-600">
                Unable to load notifications.
              </div>
            ) : receivedAlerts.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <div className="text-xs font-semibold text-slate-700">No escalated alerts</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Alerts escalated from other departments will appear here.
                </div>
              </div>
            ) : (
              receivedAlerts.map((al) => (
                <button
                  key={al.alert_id || al.alert_code}
                  type="button"
                  role="menuitem"
                  onClick={handleOpenReceived}
                  className="w-full text-left px-4 py-3 bg-white hover:bg-slate-50 border-0 cursor-pointer transition-colors block"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 leading-snug">
                      {al.alert_name || "Health alert"}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                      {al.alert_code}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 leading-snug">
                    {al.escalated_from_department
                      ? `Escalated from ${al.escalated_from_department}`
                      : "Escalated from another department"}
                    {al.village_name ? ` · ${al.village_name}` : ""}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Raised {formatDateTimeDMY(al.captured_at || al.created_at)}
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex justify-end">
            <button
              type="button"
              onClick={handleOpenReceived}
              className="text-xs font-bold text-[#802b48] hover:underline bg-transparent border-0 p-0 cursor-pointer"
            >
              View received alerts →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
