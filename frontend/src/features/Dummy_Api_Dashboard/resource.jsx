import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./assets/portal-shell.js";
import "./resource.css";
import PublicAdvisoriesTab from "../cohv-module/Resource/components/PublicAdvisoriesTab.jsx";
import FieldMaterialsTab from "../cohv-module/Resource/components/FieldMaterialsTab.jsx";
import SuccessStoriesTab from "../cohv-module/Resource/components/SuccessStoriesTab.jsx";
import { INITIAL_FIELD_RESOURCES, INITIAL_STORIES } from "../cohv-module/Resource/services/resource.service.js";

const sections = ["Public advisories", "Field materials", "Success stories"];

function Resources() {
  const [section, setSection] = useState(sections[0]);
  return (
    <div className="max-w-7xl mx-auto py-3.5 pb-20">
      <div role="group" aria-label="Resource sections" className="flex flex-wrap gap-1.5 w-fit rounded-3xl border border-[#e2dad5] bg-white p-1.5 mb-3.5">
        {sections.map(label => (
          <button key={label} type="button" aria-pressed={section === label}
            onClick={() => setSection(label)}
            className="rounded-full border-0 px-4 py-1.5 text-xs font-bold uppercase cursor-pointer bg-white text-slate-500 hover:bg-slate-50 aria-pressed:bg-[#1f2a44] aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      {section === sections[0] && <PublicAdvisoriesTab />}
      {section === sections[1] && <FieldMaterialsTab resources={INITIAL_FIELD_RESOURCES} isAdmin={false} />}
      {section === sections[2] && <SuccessStoriesTab stories={INITIAL_STORIES} />}
    </div>
  );
}

createRoot(document.getElementById("main")).render(<Resources />);
