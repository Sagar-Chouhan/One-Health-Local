import { useEffect, useRef } from "react";
import { useApiQuery } from "@/store/api.js";
import VolunteerPhoto from "@/components/common/VolunteerPhoto.jsx";
import { formatDateDMY, formatDateTimeDMY } from "@/lib/dateFormat.js";

export default function RegistrationDetails({ volunteer, onClose }) {
  const dialog = useRef(null);
  const query = useApiQuery(`/api/supervisors/me/registrations/${volunteer.volunteer_id}`, {}, {
    auth: true, refetchOnMountOrArgChange: true,
  });
  const profile = query.currentData || {};
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  const fields = [
    ["Mobile", profile.mobile_no], ["Email", profile.email],
    ["Department", volunteer.department_name], ["Profession", profile.profession_name],
    ["Institution", profile.institution], ["Education", profile.education_name],
    ["Gender", profile.gender], ["Supervisor", profile.supervisor_name],
    ["Village", volunteer.village_name], ["Gram Panchayat", profile.gram_panchayat_name],
    ["Block", volunteer.block_name], ["District", volunteer.district_name],
    ["State", profile.state_name], ["Registered", formatDateTimeDMY(volunteer.created_at)],
    ["Joined", profile.date_of_joining && formatDateDMY(profile.date_of_joining)],
    ["Approved", profile.approved_at && formatDateTimeDMY(profile.approved_at)],
    ["Status remarks", profile.status_remarks],
  ];
  return (
    <dialog ref={dialog} aria-labelledby="registration-heading" onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto w-[min(40rem,94vw)] overflow-hidden rounded-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/60">
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 id="registration-heading" className="text-lg font-bold">Volunteer details</h2>
          <button type="button" aria-label="Close volunteer details" className="px-2 text-2xl" onClick={onClose}>&times;</button>
        </div>
        <div className="overflow-y-auto p-5 [overflow-wrap:anywhere]">
          <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
            <VolunteerPhoto url={volunteer.photo_url} large />
            <div>
              <h3 className="text-lg font-bold">{volunteer.volunteer_name}</h3>
              <p className="font-mono text-sm text-slate-600">{volunteer.volunteer_code}</p>
              <p className="mt-1 text-xs font-bold text-[#802b48]">{volunteer.status}</p>
            </div>
          </div>
          {query.isLoading && <p role="status" className="pt-4">Loading profile…</p>}
          {query.isError && <p role="alert" className="pt-4 text-red-700">Could not load profile. <button type="button" onClick={() => query.refetch()} className="underline">Retry</button></p>}
          <dl className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {fields.filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="border-b border-slate-100 py-3">
                <dt className="text-xs font-semibold text-slate-500">{label}</dt>
                <dd className="mt-1 text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex justify-end border-t border-slate-200 px-5 py-3">
          <button type="button" className="abtn pri" onClick={onClose}>Close</button>
        </div>
      </div>
    </dialog>
  );
}
