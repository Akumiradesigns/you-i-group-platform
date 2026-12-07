"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type OfferVehicle = {
  id: string; make: string; model: string; model_year: number; vehicle_type: string;
  condition: string; price_ngn: number; is_special_offer: boolean; is_active: boolean; availability: string; trim?: string | null; mileageKm?: number | null;
  transmission?: string | null; fuel_type?: string | null;
  images: { url: string; altText?: string | null; mediaType?: string }[];
};

function naira(value: number) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 })
    : "Contact for price";
}

function enquiryLink(vehicle: OfferVehicle) {
  const name = [vehicle.model_year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(" ");
  return "https://wa.me/2349162534308?text=" + encodeURIComponent("Hello You & I Autos, I am interested in the " + name + " featured in Special Offers. Please share the best available offer, current availability and applicable terms.");
}

export default function AutosSpecialOffersPage() {
  const [vehicles, setVehicles] = useState<OfferVehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/special-offers", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Vehicle collection unavailable");
        return response.json();
      })
      .then(data => { if (active) setVehicles(data.vehicles ?? []); })
      .catch(() => { if (active) setVehicles([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="special-offers-page">
      <header className="so-header">
        <Link className="so-brand" href="/business/autos" aria-label="You & I Autos home">
          <span>YOU <i>&amp;</i> I</span><small>AUTOS · LUXURY MOTORS</small>
        </Link>
        <nav aria-label="Autos navigation"><Link href="/">Group Home</Link><Link href="/business/autos">Autos Home</Link></nav>
      </header>

      <section className="so-hero">
        <div className="so-hero-image" /><div className="so-hero-overlay" />
        <div className="so-hero-content">
          <p className="so-eyebrow">SPECIAL OFFERS <span>·</span> EXCLUSIVE OPPORTUNITIES</p>
          <h1>Exceptional cars.<br /><em>Worth a closer look.</em></h1>
          <p className="so-lead">Explore selected vehicles from You &amp; I Autos and enquire directly about current pricing, availability and any special offer that may apply.</p>
          <a className="so-button" href="#featured-offers">EXPLORE SPECIAL OFFERS <span>↓</span></a>
        </div>
        <div className="so-hero-foot"><span>YOU &amp; I AUTOS</span><span>A CURATED SELECTION FROM YOU & I AUTOS</span></div>
      </section>

      <section className="so-listing" id="featured-offers">
        <div className="so-listing-heading">
          <div><p className="so-section-tag">THE CURRENT COLLECTION</p><h2>Vehicles selected for special offers</h2><p>Only vehicles selected by the You & I Autos team appear here. Enquire directly for the offer details.</p></div>
          
        </div>

        {loading ? (
          <div className="so-loading"><span>UPDATING THE COLLECTION</span><div className="so-skeleton-grid">{[1,2,3,4].map(n=><div key={n}><i/><b/><b/></div>)}</div></div>
        ) : vehicles.length ? (
          <div className="so-vehicle-grid">
            {vehicles.map((vehicle, index) => {
              const image = vehicle.images?.[0];
              const name = [vehicle.make, vehicle.model].filter(Boolean).join(" ");
              return (
                <article className="so-vehicle-card" key={vehicle.id}>
                  <Link className="so-vehicle-image" href={enquiryLink(vehicle)} target="_blank" rel="noreferrer" aria-label={"Enquire about " + vehicle.model_year + " " + name}>
                    {image?.url ? <img src={image.url} alt={image.altText ?? (vehicle.model_year + " " + name)} loading={index < 4 ? "eager" : "lazy"} /> : <span className="so-no-image">YOU &amp; I AUTOS</span>}
                    <span className="so-feature-label">SELECTED VEHICLE</span>
                    <span className="so-image-arrow">↗</span>
                  </Link>
                  <div className="so-vehicle-info">
                    <p className="so-vehicle-meta">{vehicle.model_year} <span>·</span> {vehicle.vehicle_type || vehicle.condition}</p>
                    <h3>{name}</h3>
                    {vehicle.trim && <p className="so-trim">{vehicle.trim}</p>}
                    <div className="so-price-row"><span>OFFER PRICE</span><strong>{naira(vehicle.price_ngn)}</strong></div>
                    <div className="so-specs">{vehicle.condition && <span>{vehicle.condition}</span>}{vehicle.mileage_km != null && <span>{vehicle.mileage_km.toLocaleString("en-NG")} KM</span>}{vehicle.transmission && <span>{vehicle.transmission}</span>}{vehicle.fuel_type && <span>{vehicle.fuel_type}</span>}</div>
                    <a className="so-enquire" href={enquiryLink(vehicle)} target="_blank" rel="noreferrer">ENQUIRE ABOUT THIS OFFER <span>↗</span></a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="so-empty">
            <span>SPECIAL OFFERS</span>
            <h3>No vehicles have been selected for Special Offers yet.</h3>
            <p>When the Autos team marks a vehicle as a Special Offer in the admin portal, it will appear here.</p>
            <a className="so-button" href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20please%20share%20your%20current%20special%20vehicle%20offers." target="_blank" rel="noreferrer">ASK ABOUT CURRENT OFFERS ↗</a>
          </div>
        )}
      </section>

      <section className="so-bottom">
        <p className="so-section-tag">PERSONAL ASSISTANCE</p>
        <h2>Found something<br /><em>you would love to drive?</em></h2>
        <p>Contact our team for confirmed availability, pricing and the details of any offer attached to your preferred vehicle.</p>
        <a className="so-button" href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20discuss%20your%20current%20special%20offers." target="_blank" rel="noreferrer">SPEAK TO OUR TEAM <span>↗</span></a>
        <small>YOU &amp; I AUTOS · +234 916 253 4308</small>
      </section>

      <footer className="so-footer"><Link href="/business/autos">YOU &amp; I AUTOS</Link><span>A MEMBER OF YOU &amp; I GROUP OF COMPANIES</span><Link href="/">GROUP HOME ↗</Link></footer>

      <style jsx global>{`
        .special-offers-page{min-height:100vh;background:#0a0b0c;color:#f5f1eb;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .special-offers-page *{box-sizing:border-box}.special-offers-page a{text-decoration:none}
        .so-header{height:74px;padding:0 clamp(22px,6vw,88px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff20;background:#090a0b}
        .so-brand{display:flex;flex-direction:column;gap:4px;color:#fff}.so-brand>span{font-size:18px;letter-spacing:3px}.so-brand i{font:italic 18px Georgia,serif}.so-brand small{font-size:8px;letter-spacing:2.6px;color:#c4a48c}
        .so-header nav{display:flex;gap:28px}.so-header nav a{font-size:12px;color:#ded9d2}
        .so-hero{min-height:610px;height:min(720px,82vh);position:relative;display:flex;align-items:center;background:#111;overflow:hidden}
        .so-hero-image{position:absolute;inset:0;background:url('/autos-media/mercedes-hero-fire.PNG') center 53%/cover no-repeat}
        .so-hero-overlay{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,5,6,.94),rgba(4,5,6,.7) 45%,rgba(4,5,6,.12)),linear-gradient(0deg,rgba(4,5,6,.45),transparent 50%)}
        .so-hero-content{position:relative;z-index:1;margin-left:clamp(25px,10vw,150px);max-width:670px;padding:55px 24px 65px 0}
        .so-eyebrow,.so-section-tag{font-size:11px;letter-spacing:2.4px;color:#d0ad91;margin:0 0 20px;font-weight:600}.so-eyebrow span{padding:0 7px;color:white}
        .so-hero h1,.so-bottom h2{font:400 clamp(47px,6.3vw,74px)/1.05 Georgia,'Times New Roman',serif;letter-spacing:-1.6px;margin:0}
        .so-hero h1 em,.so-bottom h2 em{font-weight:400;color:#d0ad91}
        .so-lead{max-width:520px;color:#e0dcd6;font-size:17px;line-height:1.8;margin:24px 0 29px}
        .so-button{display:inline-flex;align-items:center;justify-content:center;gap:22px;padding:16px 21px;background:#c7a489;color:#111;font-size:11px;font-weight:700;letter-spacing:1.1px;transition:background .2s}.so-button:hover{background:#dfbea3}.so-button span{font-size:16px}
        .so-hero-foot{position:absolute;left:clamp(25px,6vw,88px);right:clamp(25px,6vw,88px);bottom:24px;display:flex;justify-content:space-between;color:#ded5cc;font-size:9px;letter-spacing:2px}
        .so-listing{background:#f0ece6;color:#171615;padding:83px clamp(22px,7vw,105px) 95px}
        .so-listing-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:25px;margin-bottom:35px}
        .so-listing .so-section-tag{color:#98775f;margin-bottom:13px}
        .so-listing-heading h2{font:400 clamp(36px,4.3vw,52px)/1.1 Georgia,serif;margin:0;letter-spacing:-.8px}
        .so-listing-heading>div>p:last-child{font-size:15px;line-height:1.7;color:#6d665f;margin:12px 0 0}
        .so-listing-heading>a{font-size:10px;letter-spacing:1.2px;color:#8d6e4e;font-weight:700;white-space:nowrap;padding-bottom:5px;border-bottom:1px solid #b89a7d}
        .so-vehicle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:38px 27px}
        .so-vehicle-card{background:#fff;color:#1c211d;min-width:0}
        .so-vehicle-image{position:relative;display:block;aspect-ratio:1.5;background:#e5e5e1;overflow:hidden}
        .so-vehicle-image img{width:100%;height:100%;object-fit:contain;display:block;transition:transform .4s}.so-vehicle-card:hover .so-vehicle-image img{transform:scale(1.025)}
        .so-feature-label{position:absolute;left:14px;top:14px;background:#171d19;color:#f2e8dc;padding:8px 10px;font-size:8px;letter-spacing:1.4px}
        .so-image-arrow{position:absolute;right:13px;bottom:13px;width:32px;height:32px;background:#171d19;color:#fff;display:grid;place-items:center;font-size:17px}
        .so-no-image{height:100%;display:grid;place-items:center;color:#9a9d98;font-size:10px;letter-spacing:2px}
        .so-vehicle-info{padding:19px 20px 20px}
        .so-vehicle-meta{font-size:10px;letter-spacing:1.4px;color:#8c765f;margin:0 0 7px;text-transform:uppercase}
        .so-vehicle-meta span{padding:0 5px;color:#b89a7d}
        .so-vehicle-info h3{font:400 26px/1.15 Georgia,serif;margin:0;color:#1b211d}
        .so-trim{font-size:12px;color:#777d77;margin:6px 0 0}
        .so-price-row{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid #e5e3df;margin-top:17px;padding:14px 0 12px}
        .so-price-row span{font-size:9px;letter-spacing:1.2px;color:#898e88}.so-price-row strong{font-size:17px;color:#262b27}
        .so-specs{display:flex;flex-wrap:wrap;gap:7px 13px;color:#7d837d;font-size:10px;letter-spacing:.5px;text-transform:uppercase;padding:0 0 14px}
        .so-enquire{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #e5e3df;padding-top:14px;color:#8c6b49;font-size:10px;font-weight:700;letter-spacing:1.1px}
        .so-enquire span{font-size:16px}
        .so-loading>span,.so-empty>span{font-size:10px;letter-spacing:1.8px;color:#947858;font-weight:700}
        .so-skeleton-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:27px;margin-top:20px}
        .so-skeleton-grid>div{background:#fff;padding-bottom:20px}.so-skeleton-grid i{display:block;aspect-ratio:1.5;background:#e5e5e1}.so-skeleton-grid b{display:block;height:10px;width:60%;background:#e5e5e1;margin:17px 18px 0}.so-skeleton-grid b+b{width:35%;margin-top:9px}
        .so-empty{padding:65px 25px;text-align:center;background:#fff}.so-empty h3{font:400 30px Georgia,serif;margin:15px 0 8px}.so-empty p{font-size:15px;color:#777;line-height:1.7;margin:0 auto 23px;max-width:470px}
        .so-bottom{text-align:center;padding:94px 22px 90px;background:radial-gradient(ellipse at 50% 0%,#30251e 0%,#111112 55%,#090a0b 100%)}
        .so-bottom h2{font-size:clamp(42px,5.6vw,64px)}.so-bottom>p:not(.so-section-tag){max-width:510px;margin:20px auto 25px;color:#c4beb7;font-size:16px;line-height:1.8}
        .so-bottom small{display:block;margin-top:18px;font-size:10px;letter-spacing:2px;color:#b6aaa0}
        .so-footer{min-height:78px;padding:22px clamp(20px,6vw,88px);border-top:1px solid #ffffff20;display:flex;align-items:center;justify-content:space-between;gap:18px}
        .so-footer a,.so-footer span{font-size:9px;letter-spacing:1.7px;color:#b9b0a8}
        @media(max-width:700px){
          .so-header{height:64px;padding:0 17px}.so-brand>span{font-size:15px}.so-brand small{font-size:7px;letter-spacing:2px}.so-header nav{gap:13px}.so-header nav a{font-size:11px}
          .so-hero{height:650px;min-height:570px;max-height:86svh}.so-hero-image{background-position:60% center}.so-hero-overlay{background:linear-gradient(90deg,rgba(4,5,6,.9),rgba(4,5,6,.42)),linear-gradient(0deg,rgba(4,5,6,.55),transparent 65%)}
          .so-hero-content{margin:0 23px;padding:25px 0;max-width:470px}.so-eyebrow,.so-section-tag{font-size:10px;letter-spacing:1.8px;line-height:1.7}
          .so-hero h1{font-size:clamp(42px,10.5vw,55px);letter-spacing:-1px}.so-lead{font-size:16px;line-height:1.75;max-width:360px}
          .so-button{font-size:10px;padding:16px 17px;gap:17px}.so-hero-foot{left:22px;right:22px;bottom:18px;font-size:8px;letter-spacing:1.2px}
          .so-listing{padding:61px 15px 68px}.so-listing-heading{display:block;margin-bottom:25px}.so-listing-heading h2{font-size:37px}.so-listing-heading>div>p:last-child{font-size:14px}.so-listing-heading>a{display:inline-block;margin-top:17px}
          .so-vehicle-grid{grid-template-columns:1fr;gap:22px}.so-vehicle-image{aspect-ratio:1.25}.so-vehicle-info{padding:16px}.so-vehicle-info h3{font-size:24px}
          .so-price-row strong{font-size:17px}.so-enquire{font-size:10px}
          .so-skeleton-grid{grid-template-columns:1fr;gap:15px}.so-empty{padding:48px 16px}.so-empty h3{font-size:26px}
          .so-bottom{padding:72px 22px}.so-bottom h2{font-size:clamp(40px,9.5vw,51px)}.so-bottom>p:not(.so-section-tag){font-size:15px}
          .so-footer{flex-wrap:wrap;justify-content:center;text-align:center;padding:21px 15px}.so-footer span{width:100%;order:3}
        }
      `}</style>
    </main>
  );
}
