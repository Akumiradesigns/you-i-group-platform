"use client";

import { useEffect, useState } from "react";
import VehicleMediaManager from "./vehicle-media-manager";

type Vehicle = {
  id: string;
  make: string;
  model: string;
  trim: string | null;
  transmission: string | null;
  model_year: number;
  vehicle_type: string;
  mileage_km: number | null;
  condition: string;
  price_ngn: string;
  purchase_cost_ngn: string;
  description: string;
  fuel_type: string | null;
  exterior_color: string | null;
  availability: string;
  is_active: boolean;
  is_special_offer?: boolean;
  images?: { id: string; url: string; mediaType?: string }[];
};

type Condition = "brand_new" | "foreign_used" | "nigerian_used";
type Draft = {
  make: string;
  model: string;
  trim: string;
  transmission: string;
  model_year: string;
  vehicle_type: string;
  condition: Condition;
  mileage_km: string;
  price_ngn: string;
  purchase_cost_ngn: string;
  exterior_color: string;
  fuel_type: string;
  description: string;
  is_special_offer: boolean;
};

const emptyDraft = (condition: Condition): Draft => ({
  make: "", model: "", trim: "", transmission: "", model_year: String(new Date().getFullYear()), vehicle_type: "Car",
  condition, mileage_km: "", price_ngn: "", purchase_cost_ngn: "", exterior_color: "",
  fuel_type: "", description: "", is_special_offer: false,
});
const input: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #d8d8d3", borderRadius: 8, fontSize: 14, background: "#fff" };
const label: React.CSSProperties = { display: "grid", gap: 6, fontSize: 12, fontWeight: 700, color: "#555" };
const button: React.CSSProperties = { border: 0, borderRadius: 8, padding: "10px 14px", background: "#171717", color: "#fff", fontWeight: 700, cursor: "pointer" };
const money = (value: string | number) => "₦" + Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 0 });
const conditionLabels: Record<Condition, string> = {
  brand_new: "Brand New & Pre-Order",
  foreign_used: "Foreign Used",
  nigerian_used: "Nigerian Used",
};

export default function AutosVehiclesManager({ canManage, showCosts, condition }: { canManage: boolean; showCosts: boolean; condition: Condition }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(condition));
  const [editing, setEditing] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [mediaVehicle, setMediaVehicle] = useState<Vehicle | null>(null);

  async function load() {
    const response = await fetch("/api/autos/vehicles", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load vehicle listings.");
    setVehicles(data.vehicles || []);
  }

  useEffect(() => {
    load().catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load vehicle listings."));
  }, []);

  const active = vehicles.filter((vehicle) => vehicle.is_active && vehicle.condition === condition);
  const visible = active.filter((vehicle) =>
    (filter === "all" || vehicle.availability === filter) &&
    (`${vehicle.make} ${vehicle.model} ${vehicle.model_year}`).toLowerCase().includes(search.toLowerCase())
  );

  function update(key: keyof Draft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function startEdit(vehicle: Vehicle) {
    setEditing(vehicle.id);
    setDraft({
      make: vehicle.make,
      model: vehicle.model,
      trim: vehicle.trim || "",
      transmission: vehicle.transmission || "",
      model_year: String(vehicle.model_year),
      vehicle_type: vehicle.vehicle_type || "Car",
      condition,
      mileage_km: vehicle.mileage_km === null ? "" : String(vehicle.mileage_km),
      price_ngn: String(vehicle.price_ngn),
      purchase_cost_ngn: String(vehicle.purchase_cost_ngn || 0),
      exterior_color: vehicle.exterior_color || "",
      fuel_type: vehicle.fuel_type || "",
      description: vehicle.description || "",
      is_special_offer: !!vehicle.is_special_offer,
    });
    setOpen(true);
  }

  function closeForm() {
    setOpen(false);
    setEditing("");
    setDraft(emptyDraft(condition));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...draft,
        model_year: Number(draft.model_year),
        mileage_km: draft.mileage_km ? Number(draft.mileage_km) : null,
        price_ngn: Number(draft.price_ngn),
        purchase_cost_ngn: Number(draft.purchase_cost_ngn || 0),
        is_special_offer: draft.is_special_offer,
        id: editing || undefined,
      };
      const response = await fetch("/api/autos/vehicles", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Vehicle listing could not be saved.");
      await load();
      const wasEditing = Boolean(editing);
      closeForm();
      setNotice(wasEditing ? "Vehicle listing updated." : "Vehicle listing created. Add its photos and videos below.");
      if (!wasEditing && data.id) {
        setMediaVehicle({
          id: data.id,
          make: draft.make,
          model: draft.model,
          trim: draft.trim || null,
          transmission: draft.transmission || null,
          model_year: Number(draft.model_year),
          vehicle_type: draft.vehicle_type,
          mileage_km: draft.mileage_km ? Number(draft.mileage_km) : null,
          condition,
          price_ngn: String(draft.price_ngn),
          purchase_cost_ngn: String(draft.purchase_cost_ngn || 0),
          description: draft.description,
          fuel_type: draft.fuel_type || null,
          exterior_color: draft.exterior_color || null,
          availability: "available",
          is_active: true,
          images: [],
        });
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Vehicle listing could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteListing(id: string) {
    if (!window.confirm("Delete this vehicle from the active website listings? Its sales and finance history will be retained.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/autos/vehicles?id=" + encodeURIComponent(id), { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Vehicle listing could not be deleted.");
      await load();
      if (mediaVehicle?.id === id) setMediaVehicle(null);
      setNotice("Vehicle removed from the active website listings. Its historical records have been retained.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Vehicle listing could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(135px,1fr))", gap: 10, marginBottom: 18 }}>
        {[
          ["Listings", active.length],
          ["Available", active.filter((vehicle) => vehicle.availability === "available").length],
          ["Reserved", active.filter((vehicle) => vehicle.availability === "reserved").length],
          ["Sold", active.filter((vehicle) => vehicle.availability === "sold").length],
        ].map(([title, value]) => (
          <div key={String(title)} style={{ background: "#fafaf8", border: "1px solid #e7e7e2", borderRadius: 9, padding: 13 }}>
            <span style={{ fontSize: 12, color: "#777" }}>{title}</span>
            <strong style={{ display: "block", fontSize: 23, marginTop: 5 }}>{value}</strong>
          </div>
        ))}
      </div>

      {notice && <p role="status" style={{ padding: 12, background: "#edf8f0", color: "#176b37", borderRadius: 8 }}>{notice}</p>}
      {error && <p role="alert" style={{ padding: 12, background: "#fff2f0", color: "#922", borderRadius: 8 }}>{error}</p>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <h3 style={{ fontSize: 18, margin: "0 0 5px" }}>{conditionLabels[condition]} listings</h3>
          <p style={{ fontSize: 13, color: "#777", margin: 0 }}>Each vehicle has its own photos and video uploads.</p>
        </div>
        {canManage && <button type="button" style={button} onClick={() => { closeForm(); setOpen(true); }}>＋ Add vehicle</button>}
      </div>

      {open && canManage && (
        <form onSubmit={save} style={{ background: "#fff", border: "1px solid #e5e5e0", borderRadius: 12, padding: 17, marginBottom: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0 }}>{editing ? "Edit vehicle listing" : "Add vehicle listing"}</h3>
              <p style={{ margin: "5px 0 0", color: "#777", fontSize: 12 }}>{conditionLabels[condition]}</p>
            </div>
            <button type="button" onClick={closeForm} aria-label="Close form" style={{ border: 0, background: "transparent", fontSize: 22, cursor: "pointer" }}>×</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(165px,1fr))", gap: 12 }}>
            <label style={label}>Make<input required maxLength={100} style={input} value={draft.make} onChange={(event) => update("make", event.target.value)} /></label>
            <label style={label}>Model<input required maxLength={100} style={input} value={draft.model} onChange={(event) => update("model", event.target.value)} /></label>
            <label style={label}>Year<input required type="number" min="1900" max="2100" style={input} value={draft.model_year} onChange={(event) => update("model_year", event.target.value)} /></label>
            <label style={label}>Vehicle type<select style={input} value={draft.vehicle_type} onChange={(event) => update("vehicle_type", event.target.value)}>{["Car", "SUV", "Truck", "Bus", "Van", "Other"].map((value) => <option key={value}>{value}</option>)}</select></label>
            <label style={label}>Condition<input readOnly value={conditionLabels[condition]} style={{ ...input, background: "#f5f5f2", color: "#666" }} /></label>
            <label style={label}>Mileage (km)<input type="number" min="0" style={input} value={draft.mileage_km} onChange={(event) => update("mileage_km", event.target.value)} /></label>
            <label style={label}>Asking price (₦)<input required type="number" min="0" step="0.01" style={input} value={draft.price_ngn} onChange={(event) => update("price_ngn", event.target.value)} /></label>
            {showCosts && <label style={label}>Purchase cost (₦)<input type="number" min="0" step="0.01" style={input} value={draft.purchase_cost_ngn} onChange={(event) => update("purchase_cost_ngn", event.target.value)} /></label>}
            <label style={label}>Exterior colour<input style={input} value={draft.exterior_color} onChange={(event) => update("exterior_color", event.target.value)} /></label>
            <label style={label}>Fuel type<input style={input} value={draft.fuel_type} onChange={(event) => update("fuel_type", event.target.value)} /></label>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14, padding: 13, border: "1px solid #e5e5e0", borderRadius: 9, fontSize: 13, fontWeight: 700 }}><input type="checkbox" checked={draft.is_special_offer} onChange={(event) => setDraft((current) => ({ ...current, is_special_offer: event.target.checked }))} /> Display this vehicle in Special Offers</label>
          <label style={{ ...label, marginTop: 12 }}>Description<textarea required rows={4} maxLength={5000} style={input} value={draft.description} onChange={(event) => update("description", event.target.value)} /></label>
          <p style={{ fontSize: 12, color: "#777", lineHeight: 1.5 }}>Save the vehicle listing first. Its photo and video uploader will open immediately after the listing is created. Ownership documents are not accepted here.</p>
          <div style={{ display: "flex", gap: 9, marginTop: 14 }}>
            <button disabled={busy} style={{ ...button, opacity: busy ? .6 : 1 }}>{busy ? "Saving…" : editing ? "Save changes" : "Save listing & add media"}</button>
            <button type="button" onClick={closeForm} style={{ ...button, background: "#eee", color: "#222" }}>Cancel</button>
          </div>
        </form>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <input aria-label="Search vehicles" placeholder="Search make, model or year" value={search} onChange={(event) => setSearch(event.target.value)} style={{ ...input, maxWidth: 320 }} />
        <select aria-label="Filter vehicle status" value={filter} onChange={(event) => setFilter(event.target.value)} style={{ ...input, maxWidth: 180 }}>
          <option value="all">All statuses</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option>
        </select>
      </div>

      <div style={{ overflowX: "auto", background: "#fff", border: "1px solid #e5e5e0", borderRadius: 12 }}>
        <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Photo", "Vehicle", "Year / Type", "Mileage", "Asking price", ...(showCosts ? ["Purchase cost"] : []), "Status", ...(canManage ? ["Actions"] : [])].map((title) => <th key={title} style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #ddd", color: "#555", whiteSpace: "nowrap" }}>{title}</th>)}</tr></thead>
          <tbody>
            {visible.map((vehicle) => (
              <tr key={vehicle.id}>
                <td style={{ padding: 9, borderBottom: "1px solid #eee" }}>
                  {vehicle.images?.[0]?.url ? <img src={vehicle.images[0].url} alt={vehicle.make + " " + vehicle.model} style={{ width: 76, height: 56, objectFit: "cover", borderRadius: 6, background: "#f1f1ef" }} /> : <div style={{ width: 76, height: 56, display: "grid", placeItems: "center", borderRadius: 6, background: "#f1f1ef", color: "#888", fontSize: 10 }}>No photo</div>}
                </td>
                <td style={{ padding: 12, borderBottom: "1px solid #eee" }}><strong>{vehicle.make} {vehicle.model}</strong>{vehicle.is_special_offer && <span style={{ display: "inline-block", marginLeft: 7, padding: "3px 6px", borderRadius: 4, background: "#f7ead5", color: "#80551c", fontSize: 9, fontWeight: 800 }}>SPECIAL OFFER</span>}</td>
                <td style={{ padding: 12, borderBottom: "1px solid #eee", whiteSpace: "nowrap" }}>{vehicle.model_year} · {vehicle.vehicle_type}</td>
                <td style={{ padding: 12, borderBottom: "1px solid #eee" }}>{vehicle.mileage_km == null ? "—" : vehicle.mileage_km.toLocaleString("en-NG") + " km"}</td>
                <td style={{ padding: 12, borderBottom: "1px solid #eee", whiteSpace: "nowrap" }}>{money(vehicle.price_ngn)}</td>
                {showCosts && <td style={{ padding: 12, borderBottom: "1px solid #eee", whiteSpace: "nowrap" }}>{money(vehicle.purchase_cost_ngn)}</td>}
                <td style={{ padding: 12, borderBottom: "1px solid #eee" }}>{vehicle.availability}</td>
                {canManage && <td style={{ padding: 12, borderBottom: "1px solid #eee", whiteSpace: "nowrap" }}>
                  <button type="button" onClick={() => setMediaVehicle(vehicle)} style={{ ...button, padding: "7px 10px", marginRight: 6, background: "#444" }}>Photos &amp; videos</button>
                  <button type="button" onClick={() => startEdit(vehicle)} style={{ ...button, padding: "7px 10px", marginRight: 6 }}>Edit</button>
                  <button type="button" disabled={busy} onClick={() => void deleteListing(vehicle.id)} style={{ ...button, padding: "7px 10px", background: "#fff", color: "#922", border: "1px solid #e4caca" }}>Delete</button>
                </td>}
              </tr>
            ))}
            {!visible.length && <tr><td colSpan={canManage ? (showCosts ? 8 : 7) : (showCosts ? 7 : 6)} style={{ padding: 24, textAlign: "center", color: "#777" }}>{active.length ? "No vehicles match this search." : "No vehicle listings in this category yet."}</td></tr>}
          </tbody>
        </table>
      </div>

      {mediaVehicle && canManage && <VehicleMediaManager vehicleId={mediaVehicle.id} vehicleLabel={mediaVehicle.model_year + " " + mediaVehicle.make + " " + mediaVehicle.model} onClose={() => setMediaVehicle(null)} />}
      <p style={{ fontSize: 12, color: "#777", lineHeight: 1.6, marginTop: 14 }}>Deleting a listing removes it from the active website inventory while retaining linked sales and finance history. Vehicle photos and videos are managed directly from each listing.</p>
    </section>
  );
}
