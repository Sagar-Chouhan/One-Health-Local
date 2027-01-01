import SupervisorMap from "./SupervisorMap.jsx";
import VolunteerPerformanceChart from "./VolunteerPerformanceChart.jsx";

export default function DataMapSection({
  profile,
  volunteers,
  geoData,
  shownMetrics,
  onToggleMetric,
  isLoading = false
}) {
  const p = profile || {};
  const teamLength = (volunteers || []).length;
  const location = [p.district, p.state].filter(Boolean).join(" · ");
  return (
    <section id="sec-map" className="sup-view" aria-label="Data Map and Activity Breakdown">
      <div className="map-h">
        <div className="sup-view-h" style={{ margin: 0 }}>
          <h2>
            Data Map
            <span id="map-sub" className="scope-inline">
              {location}
            </span>
          </h2>
        </div>
      </div>

      {/* Scope line chips */}
      <div className="sup-filters" id="scope-line">
        <span className="scope-pill">
          <b>{p.title || "Supervisor"}</b>{p.pillarLabel && ` · ${p.pillarLabel}`}
        </span>
        {location && <span className="scope-pill">{location}</span>}
        <span className="scope-pill">
          {teamLength} {teamLength === 1 ? "volunteer" : "volunteers"}
        </span>
      </div>

      {/* Split view: Map on left, Stacked Horizontal Bar Chart on right */}
      <div className="mapsplit">
        <SupervisorMap
          profile={p}
          volunteers={volunteers}
          geoData={geoData}
          isLoading={isLoading}
        />

        <VolunteerPerformanceChart
          volunteers={volunteers}
          shownMetrics={shownMetrics}
          onToggleMetric={onToggleMetric}
          isLoading={isLoading}
        />
      </div>
    </section>
  );
}
