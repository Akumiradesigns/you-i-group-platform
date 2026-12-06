"use client";

import { useEffect, useMemo, useState } from "react";
import VehicleMediaManager from "../autos-vehicles/vehicle-media-manager";

type Vehicle = { id: string; make: string; model: string; model_year: number; condition: string; availability: string; is_active: boolean; vehicle_type: string };
type Gallery = "brand" | "foreign" | "nigerian" | "all" | "films";
const tabs: { id: Gallery; title: string; description: string }[] = [
  { id: "brand", title: "Brand New & Pre-Order", description: "Brand-new vehicle listings and their photo galleries." },
  { id: "foreign", title: "Foreign Used", description: "Foreign-used vehicle listings and their photo galleries." },
  { id: "nigerian", title: "Nigerian Used", description: "Nigerian-used vehicle listings and their photo galleries." },
  { id: "all", title: "Full Car Collection", description: "All active, available vehicles in one collection." },
  { id: "films", title: "Auto Film Collection", description: "Video uploads only. Films are attached to a vehicle and appear in the public Auto Film Collection." },
];
const button: React.CSSProperties = { border: "1px solid #ddd", borderRadius: 9, padding: "11px 13px", background: "#fff", color: "#222", textAlign: "left", cursor: "pointer" };

export default function AutosGalleryManager() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [tab, setTab] = useState<Gallery>("brand");
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/autos/vehicles", { cache: "no-store" })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "Could not load vehicle inventory."); return d; })
      .then(d => setVehicles(d.vehicles || []))
      .catch(e => setError(e instanceof Error ? e.message : "Could not load vehicle inventory."))
      .finally(() => setLoading(false));
  }, []);
  const active = useMemo(() => vehicles.filter(v => v.is_active), [vehicles]);
  const visible = useMemo(() => {
    if (tab === "brand") return active.filter(v => v.condition.toLowerCase() === "brand_new");
    if (tab === "foreign") return active.filter(v => v.condition.toLowerCase() === "foreign_used");
    if (tab === "nigerian") return active.filter(v => v.condition.toLowerCase() === "nigerian_used");
    if (tab === "all") return active.filter(v => v.availability.toLowerCase() === "available");
    return active;
  }, [active, tab]);
  const current = tabs.find(x => x.id === tab)!;
  return <section>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(165px,1fr))", gap: 9, marginBottom: 20 }}>
      {tabs.map(item => <button key={item.id} type="button" onClick={() => { setTab(item.id); setSelected(null); }} style={{ ...button, borderColor: tab === item.id ? "#171717" : "#ddd", background: tab === item.id ? "#171717" : "#fff", color: tab === item.id ? "#fff" : "#222" }}>
        <strong style={{ display: "block", fontSize: 13 }}>{item.title}</strong>
        <span style={{ display: "block", fontSize: 11, opacity: .75, marginTop: 5 }}>{item.id === "films" ? "Video gallery" : item.id === "all" ? "All available vehicles" : "Vehicle category"}</span>
      </button>)}
    </div>
    <header style={{ marginBottom: 14 }}><h2 style={{ fontSize: 21, margin: "0 0 5px" }}>{current.title}</h2><p style={{ color: "#666", fontSize: 13, margin: 0, lineHeight: 1.5 }}>{current.description}</p></header>
    {error && <p role="alert" style={{ color: "#922", background: "#fff1ef", padding: 12, borderRadius: 8 }}>{error}</p>}
    {loading ? <p style={{ color: "#777" }}>Loading vehicle listings…</p> : <>
      <p style={{ color: "#777", fontSize: 12 }}>{visible.length} {tab === "films" ? "active vehicles available for video uploads" : "vehicles in this gallery"}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 11 }}>
        {visible.map(v => <article key={v.id} style={{ background: "#fff", border: "1px solid #e5e5e0", borderRadius: 10, padding: 14 }}>
          <strong>{v.model_year} {v.make} {v.model}</strong>
          <p style={{ color: "#777", fontSize: 12, margin: "5px 0 12px" }}>{v.condition.replaceAll("_", " ")} · {v.availability}</p>
          <button type="button" onClick={() => setSelected(v)} style={{ border: 0, borderRadius: 8, padding: "9px 12px", background: "#171717", color: "#fff", fontWeight: 700, cursor: "pointer" }}>{tab === "films" ? "Manage vehicle films" : "Manage vehicle photos"}</button>
        </article>)}
      </div>
      {!visible.length && <div style={{ background: "#fff", border: "1px solid #e5e5e0", borderRadius: 10, padding: 18 }}>
        <strong style={{ display: "block", marginBottom: 6 }}>No vehicle is linked to this gallery yet.</strong>
        <p style={{ color: "#777", margin: "0 0 14px", lineHeight: 1.5, fontSize: 13 }}>Add the vehicle details first. Once it is saved, return here, select that vehicle and the photo or video upload controls will appear. This links every upload to the correct vehicle and lets it appear in the right public collection.</p>
        <a href="/dashboard/autos-vehicles" style={{ display: "inline-flex", alignItems: "center", background: "#171717", color: "#fff", borderRadius: 8, padding: "11px 15px", textDecoration: "none", fontWeight: 700, fontSize: 13 }}>＋ Add vehicle in Vehicle Inventory</a>
      </div>}
    </>}
    {selected && <VehicleMediaManager key={selected.id + tab} vehicleId={selected.id} vehicleLabel={selected.model_year + " " + selected.make + " " + selected.model} mode={tab === "films" ? "video" : "image"} onClose={() => setSelected(null)} />}
    {tab === "brand" && <p style={{ color: "#777", fontSize: 11, lineHeight: 1.5, marginTop: 18 }}>Pre-order is grouped with Brand New in this gallery. The current vehicle database does not yet store a separate pre-order status.</p>}
  </section>;
}
