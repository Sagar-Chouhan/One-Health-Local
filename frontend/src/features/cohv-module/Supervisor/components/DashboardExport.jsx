import { useState } from "react";
import { downloadWorkbook } from "@/lib/workbook.js";
import { useToast } from "@/shell/ToastContext.jsx";

export default function DashboardExport({ label, value, columns, rows, disabled = false, caption }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const title = `Download ${label} as Excel`;
  async function download() {
    setBusy(true);
    try {
      const file = label.replace(/[^a-z0-9]+/gi, "_");
      await downloadWorkbook(`${file}_${new Date().toISOString().slice(0, 10)}.xlsx`, [{
        name: "Dashboard", columns: columns || ["Indicator", "Count"],
        rows: rows || [[label, value]],
      }]);
    } catch (error) {
      toast(error.message || "Download failed", "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" title={title} aria-label={title} onClick={download}
      disabled={busy || disabled || (rows ? !rows.length : value == null)}
      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-md p-1.5 text-xs font-semibold text-slate-600 hover:bg-white/80 disabled:opacity-40">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
      </svg>
      {busy ? "?" : caption}
    </button>
  );
}
