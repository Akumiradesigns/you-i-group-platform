"use client";

import { useState } from "react";
import AutosVehiclesManager from "./autos-vehicles/vehicles-manager";
import CombinedVehicleCollection from "./autos-gallery/combined-vehicle-collection";
import DirectAutosGalleryUploads from "./autos-gallery/direct-gallery-uploads";

type Section = "brand_new" | "foreign_used" | "nigerian_used" | "full_collection" | "film_collection";

const sections: { id: Section; label: string; detail: string }[] = [
  { id: "brand_new", label: "Brand New & Pre-Order", detail: "Vehicle listings and their photos/videos" },
  { id: "foreign_used", label: "Foreign Used", detail: "Vehicle listings and their photos/videos" },
  { id: "nigerian_used", label: "Nigerian Used", detail: "Vehicle listings and their photos/videos" },
  { id: "full_collection", label: "Full Car Collection", detail: "All listings combined from the three vehicle categories" },
  { id: "film_collection", label: "Auto Film Collection", detail: "Dedicated vehicle video gallery" },
];

export default function AutosManagementWorkspace({ canManage, showCosts }: { canManage: boolean; showCosts: boolean }) {
  const [active, setActive] = useState<Section>("brand_new");
  const visibleSections = canManage ? sections : sections.slice(0, 3);
  const current = visibleSections.find((section) => section.id === active) || visibleSections[0];

  return (
    <section style={{ marginTop: 26 }}>
      <header style={{ marginBottom: 16 }}>
        <p style={{ color: "#a32020", letterSpacing: 1.4, fontSize: 11, fontWeight: 800, margin: "0 0 7px" }}>YOU &amp; I AUTOS · INVENTORY &amp; COLLECTIONS</p>
        <h2 style={{ fontSize: 22, margin: "0 0 6px" }}>Vehicle listings</h2>
        <p style={{ color: "#666", fontSize: 13, lineHeight: 1.55, margin: 0 }}>Manage each vehicle category in its own section. Upload photos and videos directly to each vehicle listing; the Full Car Collection combines those listings automatically. Auto Film Collection remains a separate video gallery.</p>
      </header>

      <nav aria-label="Autos vehicle collections" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 9, marginBottom: 16 }}>
        {visibleSections.map((section) => (
          <button key={section.id} type="button" onClick={() => setActive(section.id)} aria-pressed={active === section.id}
            style={{ border: "1px solid " + (active === section.id ? "#171717" : "#deded8"), borderRadius: 10, padding: "13px 14px", background: active === section.id ? "#171717" : "#fff", color: active === section.id ? "#fff" : "#222", textAlign: "left", cursor: "pointer", minHeight: 68 }}>
            <strong style={{ display: "block", fontSize: 13 }}>{section.label}</strong>
            <span style={{ display: "block", fontSize: 11, opacity: .72, marginTop: 5 }}>{section.detail}</span>
          </button>
        ))}
      </nav>

      <div style={{ background: "#fff", border: "1px solid #e6e6e0", borderRadius: 12, padding: 16 }}>
        <h3 style={{ margin: "0 0 5px", fontSize: 19 }}>{current.label}</h3>
        <p style={{ margin: "0 0 14px", color: "#777", fontSize: 12 }}>{current.detail}</p>
        {active === "brand_new" && <AutosVehiclesManager key={active} canManage={canManage} showCosts={showCosts} condition="brand_new" />}
        {active === "foreign_used" && <AutosVehiclesManager key={active} canManage={canManage} showCosts={showCosts} condition="foreign_used" />}
        {active === "nigerian_used" && <AutosVehiclesManager key={active} canManage={canManage} showCosts={showCosts} condition="nigerian_used" />}
        {active === "full_collection" && <CombinedVehicleCollection />}
        {active === "film_collection" && <DirectAutosGalleryUploads tab="films" />}
      </div>
    </section>
  );
}
