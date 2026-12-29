import Pagination from "@/components/common/Pagination.jsx";
import { Icon } from "@/lib/icons.jsx";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ShellTop, ShellBottom } from "@/shell/Shell.jsx";
import NotificationList, { notificationPath } from "@/components/layout/NotificationList.jsx";
import { useApiQuery } from "@/store/api.js";

export default function NotificationsPage({ mode }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const panel = useRef(null);
  const query = useApiQuery(notificationPath(mode), {}, {
    auth: true, refetchOnMountOrArgChange: true, refetchOnFocus: true, pollingInterval: 15000,
  });
  const notifications = query.currentData || [];
  const volunteers = notifications.filter(item => item.source === "volunteer").length;
  const submissions = notifications.filter(item => item.source === "submission").length;
  const counts = {
    All: notifications.length,
    ...(mode === "supervisor" && { Submissions: submissions }),
    Escalations: notifications.length - volunteers - submissions,
    Volunteers: volunteers,
  };
  const term = search.trim().toLowerCase();
  const rows = notifications.filter(item => {
    const volunteer = item.source === "volunteer";
    if (filter === "Volunteers" && !volunteer) return false;
    if (filter === "Submissions" && item.source !== "submission") return false;
    if (filter === "Escalations" && !["alert", "report"].includes(item.source)) return false;
    return !term || [item.volunteer_name, item.volunteer_id, item.district_name, item.supervisor_name,
      item.title, item.remarks, item.record_code].join(" ").toLowerCase().includes(term);
  });

  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  const visible = rows.slice((current - 1) * size, current * size);
  function changePage(next) {
    setPage(next);
    if (panel.current?.getBoundingClientRect().top < 0) panel.current.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <ShellTop mode={mode} active="notifications" />
      <main id="main" className="mx-auto w-full max-w-screen-2xl px-4 py-6 text-slate-900 md:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to={`/${mode}-dashboard`} className="text-xs font-medium capitalize text-slate-600 hover:underline">{mode} dashboard</Link>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Notifications</h1>
          </div>
          {mode === "supervisor" && <Link className="rounded-lg border border-[#dbc2ca] bg-white px-4 py-2 text-sm font-semibold text-[#802b48] hover:bg-rose-50" to="/supervisor-approvals?seg=alerts&filter=received">View received alerts &rarr;</Link>}
        </div>
        <section ref={panel} className="scroll-mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-4">
            <div className="flex flex-wrap gap-2">
              {Object.entries(counts).map(([tab, count]) => (
                <button type="button" key={tab} aria-pressed={filter === tab} onClick={() => { setFilter(tab); setPage(1); }}
                  className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold ${filter === tab ? "border-[#802b48] bg-[#802b48] text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}>
                  {tab}<span className={`rounded-full px-2 text-xs ${filter === tab ? "bg-white/20" : "bg-slate-100"}`}>{count}</span>
                </button>
              ))}
            </div>
            <label className="relative w-full sm:max-w-sm">
              <Icon name="search" className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} aria-label="Search notifications"
                placeholder="Search name, ID, district or message" className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-[#802b48]" />
            </label>
          </div>
          <NotificationList mode={mode} query={query} rows={visible} />
          {!query.isError && <Pagination total={rows.length} page={current} pageSize={size} onChange={changePage}
            onPageSizeChange={value => { setSize(value); changePage(1); }} />}
        </section>
      </main>
      <ShellBottom />
    </>
  );
}
