"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Vehicle = {
  id: string; make: string; model: string; year: number; vehicleType: string;
  condition: string; priceKobo: string;
  images: { url: string; altText: string | null }[];
};

export default function AutosVehicleGalleryPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <main className="autos-gallery">
      <header className="autos-gallery-header">
        <Link href="/business/autos" className="autos-gallery-back">← You &amp; I Autos</Link>
        <p>THE VEHICLE MARKETPLACE</p>
        <h1>Explore all vehicles</h1>
        <span>Browse our currently available vehicles and enquire about the one you love.</span>
      </header>
      <section className="autos-gallery-content">
        {loading ? <p className="autos-gallery-empty">Loading available vehicles…</p> : vehicles.length ? (
          <div className="autos-gallery-grid">
            {vehicles.map((vehicle) => (
              <article className="autos-gallery-card" key={vehicle.id}>
                <div className="autos-gallery-image">
                  {vehicle.images[0] ? <img src={vehicle.images[0].url} alt={vehicle.images[0].altText ?? vehicle.make + " " + vehicle.model} /> : <div className="autos-gallery-no-image">YOU &amp; I AUTOS</div>}
                  <small>{vehicle.condition}</small>
                </div>
                <div className="autos-gallery-copy">
                  <p>{vehicle.year} · {vehicle.vehicleType}</p>
                  <h2>{vehicle.make} {vehicle.model}</h2>
                  <strong>₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                  <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20enquire%20about%20a%20vehicle." target="_blank" rel="noreferrer">Enquire about this vehicle ↗</a>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="autos-gallery-empty">There are no vehicles available to display right now. Please contact our team for sourcing assistance.</p>}
      </section>
      <footer className="autos-gallery-footer"><Link href="/business/autos">← Back to You &amp; I Autos homepage</Link></footer>
      <style jsx global>{`
        .autos-gallery{min-height:100vh;background:#f5f5f3;color:#17191c;font-family:Arial,Helvetica,sans-serif}
        .autos-gallery-header{padding:44px clamp(22px,7vw,100px) 54px;background:#101215;color:#fff}
        .autos-gallery-back{display:inline-block;color:#fff!important;text-decoration:none;font-size:14px;margin-bottom:48px}
        .autos-gallery-header>p{color:#d7a2a5;font-size:11px;letter-spacing:2.5px;font-weight:700;margin:0 0 14px}
        .autos-gallery-header h1{font-size:clamp(38px,6vw,68px);line-height:1.05;margin:0 0 16px}
        .autos-gallery-header>span{font-size:16px;line-height:1.7;color:#d8dadd}
        .autos-gallery-content{padding:54px clamp(18px,6vw,88px) 80px}
        .autos-gallery-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px}
        .autos-gallery-card{min-width:0;background:#fff;border:1px solid #e6e6e3;box-shadow:0 8px 24px #1616160a}
        .autos-gallery-image{height:clamp(190px,19vw,270px);position:relative;background:#e7e7e5;overflow:hidden}
        .autos-gallery-image img{width:100%;height:100%;object-fit:cover;display:block}
        .autos-gallery-image small{position:absolute;top:13px;left:13px;background:#fff;padding:7px 10px;font-size:12px;font-weight:700;text-transform:uppercase}
        .autos-gallery-no-image{height:100%;display:grid;place-items:center;color:#888;font-size:13px;font-weight:700;letter-spacing:2px}
        .autos-gallery-copy{padding:20px}
        .autos-gallery-copy p{font-size:14px;color:#62676c;margin:0 0 9px}
        .autos-gallery-copy h2{font-size:clamp(19px,1.7vw,25px);line-height:1.25;margin:0 0 12px}
        .autos-gallery-copy strong{display:block;font-size:20px;margin-bottom:16px}
        .autos-gallery-copy a{font-size:14px;line-height:1.5;color:#b51f2a;font-weight:700;text-decoration:none}
        .autos-gallery-empty{font-size:17px;line-height:1.7;color:#555b61}
        .autos-gallery-footer{padding:0 clamp(18px,6vw,88px) 48px}
        .autos-gallery-footer a{color:#b51f2a;font-weight:700;text-decoration:none}
        @media(max-width:1050px){.autos-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:560px){.autos-gallery-content{padding:32px 14px 54px}.autos-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.autos-gallery-image{height:clamp(130px,34vw,190px)}.autos-gallery-copy{padding:13px}.autos-gallery-copy p{font-size:12px}.autos-gallery-copy h2{font-size:17px}.autos-gallery-copy strong{font-size:16px}.autos-gallery-copy a{font-size:12px}}
      `}</style>
    </main>
  );
}
