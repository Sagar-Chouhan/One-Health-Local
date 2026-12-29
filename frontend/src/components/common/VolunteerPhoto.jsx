import { useState } from "react";
import { apiUrl } from "@/lib/http.js";

export default function VolunteerPhoto({ url, fallback = null, large = false, className = "" }) {
  const [failed, setFailed] = useState(null);
  if (!url || failed === url) return fallback;
  return (
    <img src={apiUrl(url, { size: "thumb" }).href} decoding="async" alt="" loading={large ? "eager" : "lazy"} onError={() => setFailed(url)}
      className={`inline-block align-middle shrink-0 object-cover ring-1 ring-slate-200 ${large ? "h-24 w-24 rounded-xl" : "h-8 w-8 rounded-md"} ${className}`} />
  );
}
