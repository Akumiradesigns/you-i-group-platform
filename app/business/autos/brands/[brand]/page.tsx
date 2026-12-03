"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type Vehicle = {
  id: string; make: string; model: string; year: number; vehicleType: string;
  condition: string; priceKobo: string; images: { url: string; altText: string | null }[];
};

function slug(value: string) { return value.toLowerCase().trim().replace(/\\s+/g, "-"); }
function price(value: string) {
  const amount = Number(value) / 100;
  return Number.isFinite(amount) ? "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 }) : "Contact for price";
}

export default function AutosBrandCategoryPage() {
  const params = useParams<{ brand: string }>();
  const brandSlug = decodeURIComponent(params.brand ?? "");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/vehicles?business=autos", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error("Inventory unavailable"); return response.json(); })
      .then((data) => { if (active) setVehicles(data.vehicles ?? []); })
      .catch(() => { if (active) setVehicles([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const brandVehicles = useMemo(() => vehicles.filter((vehicle) => slug(vehicle.make) === brandSlug), [vehicles, brandSlug]);
  const brandName = brandVehicles[0]?.make ?? brandSlug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

  return (
    <main className="abc-page">
      <header className="abc-header"><Link href="/business/autos/vehicles">← ALL VEHICLES</Link><span>YOU &amp; I <b>AUTOS</b></span></header>
      <section className="abc-content">
        <p className="abc-kicker">EXPLORE BY BRAND</p>
        <h1>{brandName} <em>Collection</em></h1>
        <p className="abc-intro">Explore all available {brandName} vehicles in the You &amp; I Autos collection.</p>
        {loading ? <p className="abc-state">Loading {brandName} vehicles…</p> : brandVehicles.length ? (
          <><p className="abc-count">{brandVehicles.length} {brandVehicles.length === 1 ? "VEHICLE" : "VEHICLES"} AVAILABLE</p>
          <div className="abc-grid">{brandVehicles.map((vehicle) => (
            <article className="abc-card" key={vehicle.id}>
              <div className="abc-photo">{vehicle.images?.[0]?.url ? <img src={vehicle.images[0].url} alt={vehicle.images[0].altText ?? vehicle.make + " " + vehicle.model} /> : <div className="abc-fallback">YOU &amp; I AUTOS</div>}<span>{vehicle.condition || "AVAILABLE"}</span></div>
              <div className="abc-copy"><p>{vehicle.year} · {vehicle.vehicleType}</p><h2>{vehicle.make} {vehicle.model}</h2><strong>{price(vehicle.priceKobo)}</strong><a href={`https://wa.me/2349162534308?text=${encodeURIComponent(`Hello You & I Autos, I am interested in the ${vehicle.year} ${vehicle.make} ${vehicle.model}. Please share more details.`)}`} target="_blank" rel="noreferrer">ENQUIRE ABOUT THIS VEHICLE ↗</a></div>
            </article>
          ))}</div></>
        ) : <div className="abc-state"><h2>No {brandName} vehicles are currently listed.</h2><Link href="/business/autos/vehicles">Browse all vehicle brands</Link></div>}
        <Link className="abc-back" href="/business/autos/vehicles">← BACK TO ALL VEHICLE BRANDS</Link>
      </section>
      <style jsx global>{`
        .abc-page{min-height:100vh;background:#f4f3f0;color:#191b1e;font-family:Arial,Helvetica,sans-serif}
        .abc-header{display:flex;justify-content:space-between;align-items:center;padding:22px clamp(18px,6vw,80px);background:#111417;color:#fff}
        .abc-header a{color:#fff;text-decoration:none;font-size:11px;letter-spacing:1.5px}.abc-header span{font-size:12px;letter-spacing:2px;font-weight:700}.abc-header b{color:#c52230}
        .abc-content{max-width:1500px;margin:auto;padding:55px clamp(18px,6vw,80px) 80px}
        .abc-kicker{font-size:10px;letter-spacing:3px;color:#b51f2a;font-weight:700}.abc-content h1{font-size:clamp(36px,5vw,60px);margin:12px 0}.abc-content h1 em{font-family:Georgia,serif;font-weight:400}
        .abc-intro{color:#6c7075;font-size:15px;line-height:1.7}.abc-count{margin:30px 0 15px;font-size:10px;letter-spacing:2px;color:#b51f2a;font-weight:700}
        .abc-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}.abc-card{background:#fff;border:1px solid #e6e4df;min-width:0}.abc-photo{position:relative;aspect-ratio:4/3;background:#25282c}.abc-photo img{width:100%;height:100%;object-fit:cover}.abc-photo>span{position:absolute;top:10px;left:10px;background:#fff;padding:7px;font-size:9px}.abc-fallback{height:100%;display:grid;place-items:center;color:#fff;letter-spacing:2px}
        .abc-copy{padding:18px}.abc-copy p{font-size:11px;color:#777}.abc-copy h2{font-size:20px;margin:8px 0 12px}.abc-copy strong{display:block;font-size:19px;margin-bottom:17px}.abc-copy a{display:block;border-top:1px solid #eee;padding-top:14px;color:#b51f2a;text-decoration:none;font-size:10px;font-weight:700}
        .abc-back{display:inline-block;margin-top:35px;color:#b51f2a;text-decoration:none;font-weight:700;font-size:11px}.abc-state{padding:45px 0;color:#555}.abc-state a{color:#b51f2a}
        @media(max-width:1050px){.abc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.abc-content{padding:35px 15px 55px}.abc-grid{gap:11px}.abc-copy{padding:12px}.abc-copy h2{font-size:16px}.abc-copy strong{font-size:15px}.abc-copy a{font-size:9px}}
      `}</style>
    </main>
  );
}
