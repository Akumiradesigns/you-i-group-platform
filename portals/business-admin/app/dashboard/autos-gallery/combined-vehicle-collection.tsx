"use client";

import { useEffect, useState } from "react";

type Vehicle = {
  id: string;
  make: string;
  model: string;
  model_year: number;
  vehicle_type: string;
  mileage_km: number | null;
  condition: string;
  price_ngn: string;
  availability: string;
  is_active: boolean;
  images?: { id: string; url: string; mediaType?: string }[];
};

const categoryNames: Record<string, string> = {
  brand_new: "Brand New & Pre-Order",
  foreign_used: "Foreign Used",
  nigerian_used: "Nigerian Used",
  BRAND_NEW: "Brand New & Pre-Order",
  FOREIGN_USED: "Foreign Used",
  NIGERIAN_USED: "Nigerian Used",
};

const money = (value: string | number) =>
  "₦" + Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 0 });

export default function CombinedVehicleCollection() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch("/api/autos/vehicles", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load the combined vehicle collection.");
    setVehicles((data.vehicles || []).filter((vehicle: Vehicle) => vehicle.is_active));
  }

  useEffect(() => {
    load()
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load the combined vehicle collection."))
      .finally(() => setBusy(false));
  }, []);

  const ordered = [...vehicles].sort((a, b) => b.model_year - a.model_year);

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <p style={{ margin: 0, color: "#666", fontSize: 13, lineHeight: 1.55 }}>
          One combined collection showing every active listing from Brand New &amp; Pre-Order, Foreign Used and Nigerian Used. Add or update a vehicle in its own category and it appears here automatically with the photos attached to that listing.
        </p>
      </div>

      {error && <p role="alert" style={{ padding: 12, borderRadius: 8, background: "#fff1ef", color: "#922" }}>{error}</p>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <strong style={{ fontSize: 14 }}>All vehicle listings ({ordered.length})</strong>
        <button type="button" onClick={() => { setBusy(true); setError(""); load().catch((reason) => setError(reason instanceof Error ? reason.message : "Refresh failed.")).finally(() => setBusy(false)); }} disabled={busy}
          style={{ border: "1px solid #ddd", borderRadius: 8, padding: "8px 12px", background: "#f5f5f2", color: "#222", cursor: "pointer" }}>Refresh collection</button>
      </div>

      {busy && <p style={{ color: "#777", fontSize: 13 }}>Loading vehicle listings…</p>}

      {!busy && !error && ordered.length === 0 && (
        <div style={{ padding: 24, border: "1px solid #e5e5e0", borderRadius: 10, color: "#777", textAlign: "center" }}>
          No active vehicle listings yet. Vehicles added to any of the three categories will appear here automatically.
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 14 }}>
        {ordered.map((vehicle) => {
          const condition = categoryNames[vehicle.condition] || vehicle.condition;
          const photo = vehicle.images?.[0]?.url;
          return (
            <article key={vehicle.id} style={{ minWidth: 0, overflow: "hidden", border: "1px solid #e5e5e0", borderRadius: 11, background: "#fff" }}>
              {photo
                ? <img src={photo} alt={vehicle.make + " " + vehicle.model} style={{ display: "block", width: "100%", height: 165, objectFit: "cover", background: "#f2f2ef" }} />
                : <div style={{ height: 165, display: "grid", placeItems: "center", background: "#f2f2ef", color: "#888", fontSize: 12 }}>Vehicle photos not uploaded</div>}
              <div style={{ padding: 13 }}>
                <p style={{ margin: "0 0 6px", color: "#8b2525", fontSize: 10, fontWeight: 800, letterSpacing: .7, textTransform: "uppercase" }}>{condition}</p>
                <h4 style={{ margin: "0 0 6px", fontSize: 16 }}>{vehicle.model_year} {vehicle.make} {vehicle.model}</h4>
                <p style={{ margin: "0 0 9px", color: "#666", fontSize: 12 }}>{vehicle.vehicle_type}{vehicle.mileage_km == null ? "" : " · " + vehicle.mileage_km.toLocaleString("en-NG") + " km"}</p>
                <strong style={{ fontSize: 15 }}>{money(vehicle.price_ngn)}</strong>
                <p style={{ margin: "8px 0 0", color: "#777", fontSize: 11, textTransform: "capitalize" }}>{vehicle.availability}</p>
                {vehicle.images && vehicle.images.length > 1 && <p style={{ margin: "6px 0 0", color: "#777", fontSize: 11 }}>{vehicle.images.length} listing photos</p>}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
