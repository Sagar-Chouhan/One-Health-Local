import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/lib/icons.jsx";
import NotificationList, { notificationPath } from "./NotificationList.jsx";
import { useApiQuery } from "@/store/api.js";

export default function NotificationBell({ mode }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const path = notificationPath(mode);
  const preview = useApiQuery(path, { preview: true }, {
    auth: true, pollingInterval: open ? 5000 : 15000,
    refetchOnFocus: true, refetchOnMountOrArgChange: true,
  });
  const rows = preview.currentData || [];
  const total = rows[0]?.total_count ?? 0;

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

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => { if (!open) preview.refetch(); setOpen(!open); }}
        aria-label={
          total > 0
            ? `Notifications (${total} total)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Notifications"
        className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full border-0 cursor-pointer transition-colors ${
          open ? "bg-[#8a3f57] text-white" : "bg-transparent text-white hover:bg-black/15"
        }`}
      >
        <Icon name="bell" className="w-5 h-5" />
        {total > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#1e293b] text-[10px] font-extrabold leading-none inline-flex items-center justify-center shadow-sm ring-2 ring-[#b85c78]"
          >
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>

      {open && (
        <section role="dialog" aria-label="Latest notifications"
          className="absolute right-0 z-[1100] mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl">
          <div className="flex items-center justify-between bg-slate-50 px-4 py-2">
            <strong className="text-sm">Notifications ({total})</strong>
            <button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="px-2 text-xl">&times;</button>
          </div>
          <div className="max-h-[45vh] overflow-y-auto"><NotificationList mode={mode} query={preview} rows={rows} compact /></div>
          <Link to={`/${mode}-notifications`} onClick={() => setOpen(false)}
            className="block w-full border-t border-slate-200 bg-rose-50 py-3 text-center text-sm font-bold text-[#802b48] hover:underline">
            See all notifications &rarr;
          </Link>
        </section>
      )}
    </div>
  );
}
