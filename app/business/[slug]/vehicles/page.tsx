"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Vehicle = {
  id: string; make: string; model: string; year: number; trim: string | null;
  vehicleType: string; mileageKm: number | null; condition: string; priceKobo: string;
  description: string; transmission: string | null; fuelType: string | null;
  exteriorColor: string | null; images: { url: string; altText: string | null }[];
};

const categories = ["All Vehicles", "SUV", "Sedan", "Pickup", "EV / Hybrid"];

export default function AutosVehiclesGallery() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All Vehicles");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/vehicles?business=autos", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Inventory unavailable");
        return response.json();
      })
      .then((data) => { if (active) setVehicles(data.vehicles ?? []); })
      .catch(() => { if (active) setVehicles([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredVehicles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      const type = vehicle.vehicleType.toLowerCase();
      const fuel = (vehicle.fuelType ?? "").toLowerCase();
      const matchesCategory = category === "All Vehicles" ||
        (category === "EV / Hybrid" ? fuel.includes("electric") || fuel.includes("hybrid") : type.includes(category.toLowerCase()));
      const matchesSearch = !term || [vehicle.make, vehicle.model, vehicle.trim ?? "", String(vehicle.year), vehicle.vehicleType, vehicle.condition]
        .join(" ").toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [vehicles, category, search]);

  return (
    <main className="autos-gallery">
      <header className="ag-header">
        <Link href="/business/autos" aria-label="You & I Autos home"><img src="/logos/autos.svg" alt="YOU & I AUTOS" /></Link>
        <Link href="/business/autos" className="ag-back">← Back to Autos homepage</Link>
      </header>
      <section className="ag-intro">
        <p className="ag-eyebrow">YOU & I AUTOS · VEHICLE MARKETPLACE</p>
        <h1>Explore All <em>Vehicles.</em></h1>
        <p>Browse our available inventory and find the right vehicle for your next journey.</p>
        <div className="ag-count">{loading ? "Loading inventory…" : `${filteredVehicles.length} vehicles available`}</div>
      </section>
      <section className="ag-inventory">
        <div className="ag-tools">
          <div className="ag-categories" role="group" aria-label="Filter vehicles">
            {categories.map((item) => <button key={item} type="button" className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <input aria-label="Search vehicles" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search make, model or year…" />
        </div>
        {loading ? <p className="ag-empty">Loading available vehicles…</p> : filteredVehicles.length ? (
          <div className="ag-grid">
            {filteredVehicles.map((vehicle) => (
              <article className="ag-card" key={vehicle.id}>
                <div className="ag-image">
                  {vehicle.images[0] ? <img src={vehicle.images[0].url} alt={vehicle.images[0].altText ?? vehicle.make + " " + vehicle.model} /> : <div className="ag-no-image">YOU & I AUTOS</div>}
                  <small>{vehicle.condition}</small>
                </div>
                <div className="ag-copy">
                  <p>{vehicle.year} · {vehicle.vehicleType}</p>
                  <h2>{vehicle.make} {vehicle.model}</h2>
                  {vehicle.trim && <span className="ag-trim">{vehicle.trim}</span>}
                  <strong>₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                  <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20enquire%20about%20a%20vehicle." target="_blank" rel="noreferrer">Enquire about this vehicle ↗</a>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="ag-empty">{vehicles.length ? "No vehicles match your search. Try another category or search term." : "Vehicle listings will appear here as they are added to the Autos inventory. Contact our team if you need help sourcing a particular vehicle."}</p>}
      </section>
      <footer className="ag-footer"><Link href="/business/autos">YOU & I AUTOS</Link><span>© {new Date().getFullYear()} You & I Autos</span></footer>
      <style jsx global>{`
        .autos-gallery{min-height:100vh;background:#f5f5f3;color:#17191c;font-family:Arial,Helvetica,sans-serif}
        .autos-gallery a{text-decoration:none}
        .ag-header{height:88px;padding:0 clamp(20px,5vw,76px);background:#090b0e;display:flex;align-items:center;justify-content:space-between}
        .ag-header img{width:112px;height:62px;object-fit:contain}
        .ag-back{color:#fff!important;font-size:13px;letter-spacing:.3px}
        .ag-intro{padding:76px clamp(22px,8vw,120px) 54px;background:#101216;color:#fff}
        .ag-eyebrow{font-size:10px;letter-spacing:2.8px;font-weight:700;color:#d6d6d6;margin:0 0 20px}
        .ag-intro h1{font-size:clamp(42px,6vw,76px);line-height:1.02;letter-spacing:-2px;margin:0 0 18px}
        .ag-intro h1 em{font-family:Georgia,serif;font-weight:400}
        .ag-intro>p:not(.ag-eyebrow){font-size:16px;line-height:1.7;color:#d0d1d3;margin:0;max-width:620px}
        .ag-count{margin-top:26px;color:#fff;font-size:13px;font-weight:700;letter-spacing:.6px}
        .ag-inventory{padding:46px clamp(20px,8vw,120px) 90px}
        .ag-tools{display:flex;align-items:center;justify-content:space-between;gap:22px;margin-bottom:30px}
        .ag-categories{display:flex;gap:22px;overflow-x:auto;white-space:nowrap}
        .ag-categories button{border:0;border-bottom:3px solid transparent;background:transparent;padding:12px 0;color:#62676c;font-size:14px;font-weight:700;cursor:pointer}
        .ag-categories button.active{color:#b51f2a;border-color:#b51f2a}
        .ag-tools input{width:min(290px,100%);height:46px;padding:0 14px;border:1px solid #d8d9d7;background:#fff;color:#17191c;font-size:14px;outline:none}
        .ag-tools input:focus{border-color:#b51f2a}
        .ag-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
        .ag-card{min-width:0;background:#fff;border:1px solid #e6e6e3;box-shadow:0 8px 24px #1616160a}
        .ag-image{height:clamp(210px,20vw,280px);position:relative;background:#e7e7e5;overflow:hidden}
        .ag-image img{width:100%;height:100%;object-fit:cover;display:block}
        .ag-image small{position:absolute;top:14px;left:14px;background:#fff;padding:8px 11px;font-size:12px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
        .ag-no-image{height:100%;display:grid;place-items:center;color:#888;font-size:13px;font-weight:700;letter-spacing:2px}
        .ag-copy{padding:21px}
        .ag-copy p{font-size:14px;color:#62676c;margin:0 0 9px}
        .ag-copy h2{font-size:22px;line-height:1.25;margin:0 0 5px}
        .ag-trim{display:block;font-size:12px;color:#73777c;margin-bottom:12px}
        .ag-copy strong{display:block;font-size:19px;margin:12px 0 17px}
        .ag-copy a{font-size:13px;line-height:1.5;color:#b51f2a;font-weight:700}
        .ag-empty{font-size:16px;line-height:1.7;color:#555b61;padding:30px 0}
        .ag-footer{display:flex;justify-content:space-between;padding:25px clamp(20px,5vw,76px);background:#090a0c;color:#bfc0c2;font-size:11px;letter-spacing:1px}
        .ag-footer a{color:#fff;font-weight:700}
        @media(max-width:900px){.ag-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.ag-tools{align-items:flex-start;flex-direction:column}.ag-tools input{width:100%}}
        @media(max-width:620px){.ag-header{height:74px;padding:0 18px}.ag-header img{width:92px;height:54px}.ag-back{font-size:11px}.ag-intro{padding:58px 20px 42px}.ag-intro h1{font-size:44px}.ag-intro>p:not(.ag-eyebrow){font-size:14px}.ag-inventory{padding:28px 16px 65px}.ag-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.ag-image{height:clamp(130px,34vw,190px)}.ag-image small{top:8px;left:8px;padding:6px 7px;font-size:10px}.ag-copy{padding:13px}.ag-copy p{font-size:12px}.ag-copy h2{font-size:17px}.ag-copy strong{font-size:16px;margin:10px 0 12px}.ag-copy a{font-size:12px}.ag-categories{gap:18px}.ag-categories button{font-size:13px}.ag-footer{flex-direction:column;align-items:center;gap:12px}}
      `}</style>
    </main>
  );
}
