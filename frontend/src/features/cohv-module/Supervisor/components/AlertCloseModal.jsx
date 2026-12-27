import { useEffect, useState } from "react";
import { apiAuthPost } from "@/lib/api.js";
import { formatDateTimeDMY } from "@/lib/dateFormat.js";

export default function AlertCloseModal({ alert, onClose, onClosed, onUnauthorized }) {
  const [actionTaken, setActionTaken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!alert) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [alert, onClose]);

  if (!alert) return null;

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (busy) return;
    const clean = actionTaken.trim();
    if (!clean) {
      setError("Please describe the action taken before closing this alert.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await apiAuthPost(`/api/supervisors/me/alerts/${alert.alert_id}/action`, {
        action: "close",
        remarks: clean,
      });
      setActionTaken("");
      onClosed?.(res);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized?.();
        return;
      }
      setError(err.message || "Failed to close alert.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Close alert"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl w-full max-w-lg max-h-[88vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 bg-white border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-600 tracking-wider">{alert.alert_code}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                Resolve &amp; Close
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mt-1 m-0">Close alert</h3>
            <p className="text-xs text-slate-500 m-0 mt-0.5">
              {alert.alert_name}
              {alert.village_name && alert.village_name !== "—" ? ` · ${alert.village_name}` : ""}
              {(alert.captured_at || alert.created_at) ? ` · Raised ${formatDateTimeDMY(alert.captured_at || alert.created_at)}` : ""}
            </p>
          </div>
          <button
            type="button"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-xl leading-none cursor-pointer border-0 bg-transparent transition-colors"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs text-emerald-900 leading-relaxed">
            Closing this alert marks it <b>Closed</b> across all departments that viewed or escalated it, and sends a notification with your action taken to the volunteer.
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="alert-close-action-taken"
              className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block"
            >
              Action Taken <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="alert-close-action-taken"
              rows={4}
              maxLength={1000}
              required
              autoFocus
              value={actionTaken}
              onChange={(e) => {
                setActionTaken(e.target.value);
                if (error) setError("");
              }}
              placeholder="Describe the field verification, treatment, containment, or follow-up action completed to close this alert…"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 resize-y"
            />
            <div className="text-[11px] text-slate-400 text-right">{actionTaken.length}/1000</div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700" role="alert">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !actionTaken.trim()}
            className="px-5 py-2 rounded-lg border-0 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {busy ? "Closing…" : "Confirm & Close Alert"}
          </button>
        </div>
      </form>
    </div>
  );
}
