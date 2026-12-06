"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  vehicleType: string;
  condition: string;
  priceKobo: string;
  trim?: string | null;
  mileageKm?: number | null;
  transmission?: string | null;
  fuelType?: string | null;
  images: { url: string; altText: string | null }[];
};

function formatPrice(priceKobo: string) {
  const amount = Number(priceKobo) / 100;
  return Number.isFinite(amount)
    ? "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 })
    : "Contact for price";
}

function normalizeFacet(value: string) {
  return value.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function AutosVehicleGalleryPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [make, setMake] = useState("All makes");
  const [bodyType, setBodyType] = useState("All body types");
  const [year, setYear] = useState("All years");
  const [conditionFilter, setConditionFilter] = useState("");

  // Build filter choices from live inventory only. This prevents empty options
  // (for example, a hard-coded body style that has no matching listings).
  const makes = useMemo(() => {
    const values = vehicles.map((v) => v.make?.trim()).filter((value): value is string => Boolean(value));
    return ["All makes", ...Array.from(new Map(values.map((value) => [normalizeFacet(value), value])).values()).sort((a, b) => a.localeCompare(b))];
  }, [vehicles]);
  const bodyTypes = useMemo(() => {
    const values = vehicles.map((v) => v.vehicleType?.trim()).filter((value): value is string => Boolean(value));
    return ["All body types", ...Array.from(new Map(values.map((value) => [normalizeFacet(value), value])).values()).sort((a, b) => a.localeCompare(b))];
  }, [vehicles]);
  const years = useMemo(() => ["All years", ...Array.from(new Set(vehicles.map((v) => String(v.year)).filter(Boolean))).sort((a, b) => Number(b) - Number(a))], [vehicles]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setConditionFilter(params.get("condition") ?? "");
  }, []);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const makeKey = normalizeFacet(make);
    const bodyKey = normalizeFacet(bodyType);
    return vehicles.filter((v) => {
      const matchesMake = make === "All makes" || normalizeFacet(v.make) === makeKey;
      const matchesBody = bodyType === "All body types" || normalizeFacet(v.vehicleType) === bodyKey;
      const matchesYear = year === "All years" || String(v.year) === year;
      const conditionKey = v.condition.toLowerCase().replace(/[^a-z0-9]/g, "");
      const requiredCondition = conditionFilter.toLowerCase().replace(/[^a-z0-9]/g, "");
      const isForeignUsed = conditionKey.includes("foreignused");
      const isNigerianUsed = conditionKey.includes("nigerianused");
      const isUsed = isForeignUsed || isNigerianUsed || conditionKey === "used";
      const isNewOrPreOrder = conditionKey === "new" || conditionKey.includes("brandnew") || conditionKey.includes("preorder") || conditionKey.includes("preordered");
      const matchesCondition = !requiredCondition
        || conditionKey === requiredCondition
        || (requiredCondition === "foreignused" && isForeignUsed)
        || (requiredCondition === "used" && isUsed)
        || (requiredCondition === "brandnew" && isNewOrPreOrder)
        || (requiredCondition === "new" && isNewOrPreOrder);
      const matchesSearch = !q || `${v.year} ${v.make} ${v.model} ${v.vehicleType} ${v.condition}`.toLowerCase().includes(q);
      return matchesMake && matchesBody && matchesYear && matchesCondition && matchesSearch;
    });
  }, [vehicles, search, make, bodyType, year, conditionFilter]);

  const markImageFailed = (id: string) => setFailedImages((current) => current.includes(id) ? current : [...current, id]);

  return (
    <main id="autos-marketplace-gallery">
      <section className="amg-hero">
        <div className="amg-topline">
          <Link href="/business/autos" className="amg-back">← <span>You &amp; I Autos</span></Link>
          <span className="amg-wordmark">YOU &amp; I <b>AUTOS</b></span>
        </div>
        <div className="amg-hero-copy">
          <div className="amg-hero-main">
            <p className="amg-eyebrow">YOU &amp; I AUTOS <span>/</span> THE PRIVATE COLLECTION</p>
            <h1>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "New & pre-order" : conditionFilter.toLowerCase() === "used" ? "Pre-owned vehicles" : "Driven by distinction."}</h1>
            <p>A curated register of remarkable vehicles. Considered choices, clear details, and a more personal way to find your next drive.</p>
          </div>
          <div className="amg-edition" aria-hidden="true"><span>Y&amp;I</span><b>01</b><small>THE COLLECTION<br/>EST. 2026</small></div>
        </div>
      </section>

      <section className="amg-inventory" id="amg-inventory">
        <div className="amg-heading-row">
          <div>
            <p className="amg-section-label">CURRENT INVENTORY</p>
            <h2>Available vehicles</h2>
            <p className="amg-intro">Select a vehicle to view its full specifications and enquire.</p>
          </div>
          <div className="amg-total"><strong>{loading ? "—" : String(filtered.length).padStart(2, "0")}</strong><span>VEHICLES</span></div>
        </div>

        <div className="amg-toolbar">
          <label className="amg-search">
            <span aria-hidden="true">⌕</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search model or keyword" aria-label="Search vehicle model or keyword" />
          </label>
          <div className="amg-filter-grid">
            <label className="amg-filter"><span>MAKE</span><select value={make} onChange={(event) => setMake(event.target.value)} aria-label="Filter by vehicle make">{makes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label className="amg-filter"><span>BODY TYPE</span><select value={bodyType} onChange={(event) => setBodyType(event.target.value)} aria-label="Filter by body type">{bodyTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label className="amg-filter"><span>YEAR</span><select value={year} onChange={(event) => setYear(event.target.value)} aria-label="Filter by year">{years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          </div>
        </div>

        {loading ? (
          <div className="amg-grid" aria-label="Loading vehicles">
            {Array.from({ length: 4 }).map((_, i) => <div className="amg-skeleton" key={i}><div/><span/><span/><span/></div>)}
          </div>
        ) : filtered.length ? (
          <div className="amg-grid">
            {filtered.map((vehicle, index) => {
              const image = vehicle.images?.[0];
              const failed = failedImages.includes(vehicle.id);
              return (
                <article className="amg-card" key={vehicle.id}>
                  <Link className="amg-photo" href={`/business/autos/vehicles/${encodeURIComponent(vehicle.id)}`} aria-label={`View ${vehicle.year} ${vehicle.make} ${vehicle.model}`}>
                    {image?.url && !failed ? (
                      <img src={image.url} alt={image.altText ?? `${vehicle.year} ${vehicle.make} ${vehicle.model}`} loading={index < 4 ? "eager" : "lazy"} onError={() => markImageFailed(vehicle.id)} />
                    ) : (
                      <div className="amg-photo-fallback"><span>YOU &amp; I AUTOS</span><small>VEHICLE PHOTOGRAPH</small></div>
                    )}
                    
                    {vehicle.images?.length > 1 && <span className="amg-photo-count">{vehicle.images.length} PHOTOS</span>}
                  </Link>
                  <div className="amg-card-body">
                    <p className="amg-meta">{vehicle.year} <span>·</span> {vehicle.vehicleType}</p>
                    <h3>{vehicle.make} {vehicle.model}</h3>
                    {vehicle.trim && <p className="amg-trim">{vehicle.trim}</p>}
                    <div className="amg-card-bottom">
                      <div className="amg-price">{formatPrice(vehicle.priceKobo)}</div>
                      <div className="amg-specs">
                        {vehicle.mileageKm != null && <span>{vehicle.mileageKm.toLocaleString("en-NG")} km</span>}
                        {vehicle.transmission && <span>{vehicle.transmission}</span>}
                        {vehicle.fuelType && <span>{vehicle.fuelType}</span>}
                      </div>
                    </div>
                    <Link className="amg-view" href={`/business/autos/vehicles/${encodeURIComponent(vehicle.id)}`}>EXPLORE VEHICLE <span>↗</span></Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="amg-empty">
            <span className="amg-empty-mark">Y&amp;I</span>
            <h3>{vehicles.length ? "No vehicles match these filters yet." : "Vehicle listings are being updated."}</h3>
            <p>{vehicles.length ? "Try another make, body type or year, or clear your filters to see the collection." : "This is the dedicated vehicle gallery. New listings will appear here as they are published in the Autos inventory."}</p>
            {vehicles.length > 0 && <button type="button" onClick={() => { setSearch(""); setMake("All makes"); setBodyType("All body types"); setYear("All years"); }}>RESET FILTERS</button>}
          </div>
        )}
      </section>

      <section className="amg-footer">
        <p className="amg-section-label">YOUR NEXT DRIVE STARTS HERE</p>
        <h2>Let’s find the right <em>vehicle.</em></h2>
        <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20need%20help%20finding%20a%20vehicle." target="_blank" rel="noreferrer">SPEAK TO OUR TEAM <span>↗</span></a>
        <Link href="/business/autos">← BACK TO YOU &amp; I AUTOS</Link>
      </section>

      <style jsx global>{`
        #autos-marketplace-gallery{min-height:100vh;background:#101112;color:#f1f0ec;font-family:Arial,Helvetica,sans-serif}
        #autos-marketplace-gallery *{box-sizing:border-box}
        #autos-marketplace-gallery .amg-hero{position:relative;min-height:0;overflow:hidden;background:#151617;color:#f1f0ec;border-bottom:1px solid #343331}
        #autos-marketplace-gallery .amg-hero:after{display:none}
        #autos-marketplace-gallery .amg-topline{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:19px clamp(20px,6vw,84px);border-bottom:1px solid rgba(255,255,255,.09)}
        #autos-marketplace-gallery .amg-back{color:#e9e7e1;text-decoration:none;font-size:13px;letter-spacing:.2px}
        #autos-marketplace-gallery .amg-back span{margin-left:7px}
        #autos-marketplace-gallery .amg-wordmark{font-size:11px;letter-spacing:2.4px;font-weight:700}
        #autos-marketplace-gallery .amg-wordmark b{color:#c9a66b}
        #autos-marketplace-gallery .amg-hero-copy{position:relative;z-index:2;max-width:1500px;margin:0 auto;padding:37px clamp(20px,6vw,84px) 34px}
        #autos-marketplace-gallery .amg-eyebrow,#autos-marketplace-gallery .amg-section-label{font-size:9px;letter-spacing:1.9px;font-weight:600;color:#b9a47e;margin:0 0 12px}
        #autos-marketplace-gallery .amg-hero h1{font-family:Georgia,serif;font-size:clamp(29px,3.3vw,42px);line-height:1.12;letter-spacing:-.5px;margin:0 0 8px;font-weight:400;color:#f1f0ec}
        #autos-marketplace-gallery .amg-hero h1 em,#autos-marketplace-gallery .amg-heading-row h2 em,#autos-marketplace-gallery .amg-footer h2 em{font-family:Georgia,serif;font-weight:400}
        #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){max-width:540px;font-size:12px;line-height:1.7;color:#aaa9a4;margin:0}
        #autos-marketplace-gallery .amg-hero-cta{display:none}
        #autos-marketplace-gallery .amg-hero-cta span{font-size:15px}
        #autos-marketplace-gallery .amg-hero-mark{display:none}
        #autos-marketplace-gallery .amg-inventory{max-width:1500px;margin:0 auto;padding:35px clamp(18px,6vw,84px) 68px;background:#101112}
        #autos-marketplace-gallery .amg-heading-row{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:27px}
        #autos-marketplace-gallery .amg-section-label{margin-bottom:11px}
        #autos-marketplace-gallery .amg-heading-row h2{font-family:Georgia,serif;font-size:clamp(24px,2.7vw,34px);font-weight:400;letter-spacing:-.4px;line-height:1.15;margin:0 0 8px;color:#f0eee8}
        #autos-marketplace-gallery .amg-intro{font-size:13px;line-height:1.7;color:#a6a6a2;margin:0}
        #autos-marketplace-gallery .amg-total{display:flex;flex-direction:column;align-items:flex-end;border-bottom:1px solid #8d744d;padding-bottom:8px;min-width:75px}
        #autos-marketplace-gallery .amg-total strong{font-size:27px;line-height:1;color:#f2efe8}
        #autos-marketplace-gallery .amg-total span{font-size:8px;letter-spacing:1.8px;color:#99958c;margin-top:7px}
        #autos-marketplace-gallery .amg-toolbar{display:grid;grid-template-columns:minmax(220px,1fr) minmax(0,2fr);align-items:center;gap:22px;padding:16px 0;border-top:1px solid #343331;border-bottom:1px solid #343331;margin-bottom:27px}
        #autos-marketplace-gallery .amg-search{display:flex;align-items:center;gap:10px;max-width:460px}
        #autos-marketplace-gallery .amg-search>span{font-size:24px;color:#a99a7f}
        #autos-marketplace-gallery .amg-search input{width:100%;border:0;outline:0;background:transparent;font-size:12px;color:#f2efe8;padding:9px 0}
        #autos-marketplace-gallery .amg-search input::placeholder{color:#85878a}
        #autos-marketplace-gallery .amg-filter-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
        #autos-marketplace-gallery .amg-filter{display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:0}
        #autos-marketplace-gallery .amg-filter>span{font-size:8px;letter-spacing:1.4px;color:#aaa69e;font-weight:700;white-space:nowrap}
        #autos-marketplace-gallery .amg-filter select{width:100%;min-width:0;min-height:38px;border:0;border-bottom:1px solid #56534c;border-radius:0;background:#171819;padding:8px 25px 8px 9px;color:#e8e5dd;font-size:11px;cursor:pointer;outline-offset:2px}
        #autos-marketplace-gallery .amg-filter select:focus-visible,#autos-marketplace-gallery .amg-search input:focus-visible{outline:1px solid #c9a66b}
        #autos-marketplace-gallery .amg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px 34px}
        #autos-marketplace-gallery .amg-card{min-width:0;background:transparent;border:0;box-shadow:none}
        #autos-marketplace-gallery .amg-photo{position:relative;display:block;aspect-ratio:16/10;background:#1a1b1c;overflow:hidden;text-decoration:none}
        #autos-marketplace-gallery .amg-photo img{display:block;width:100%;height:100%;object-fit:contain;transition:transform .35s ease}
        #autos-marketplace-gallery .amg-card:hover .amg-photo img{transform:scale(1.025)}
        #autos-marketplace-gallery .amg-photo-count{position:absolute;right:12px;bottom:12px;background:rgba(8,10,12,.82);color:#eee;padding:6px 9px;font-size:8px;letter-spacing:1px}
        #autos-marketplace-gallery .amg-photo-fallback{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;background:linear-gradient(145deg,#252a30,#111418);color:#e8e4db;gap:8px}
        #autos-marketplace-gallery .amg-photo-fallback span{font-size:13px;letter-spacing:2.5px;font-weight:700}
        #autos-marketplace-gallery .amg-photo-fallback small{font-size:8px;letter-spacing:1.8px;color:#aaa69e}
        #autos-marketplace-gallery .amg-card-body{padding:15px 0 0}
        #autos-marketplace-gallery .amg-meta{font-size:9px;color:#a19d94;letter-spacing:1.1px;text-transform:uppercase;margin:0 0 7px}
        #autos-marketplace-gallery .amg-meta span{padding:0 5px;color:#c9a66b}
        #autos-marketplace-gallery .amg-card h3{font-family:Arial,Helvetica,sans-serif;font-size:clamp(15px,1.45vw,19px);font-weight:500;line-height:1.25;letter-spacing:.05px;margin:0 0 4px;color:#f1eee7}
        #autos-marketplace-gallery .amg-trim{font-size:11px;color:#a19d94;margin:0 0 9px}
        #autos-marketplace-gallery .amg-card-bottom{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0 12px;border-top:1px solid #292c30}
        #autos-marketplace-gallery .amg-price{font-size:clamp(13px,1.25vw,16px);font-weight:500;margin:0;color:#d2c3a5;white-space:nowrap}
        #autos-marketplace-gallery .amg-specs{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px 8px;color:#a19d94;font-size:9px;text-align:right}
        #autos-marketplace-gallery .amg-specs span+span:before{content:"·";margin-right:8px;color:#c9a66b}
        #autos-marketplace-gallery .amg-view{display:inline-flex;align-items:center;gap:8px;color:#d7bd8f;text-decoration:none;border-bottom:1px solid #74603c;padding:3px 0 5px;font-size:8px;letter-spacing:1.2px;font-weight:700}
        #autos-marketplace-gallery .amg-view:hover{color:#fff}
        #autos-marketplace-gallery .amg-view span{font-size:14px}
        #autos-marketplace-gallery .amg-skeleton{background:#15181c;padding:0 0 18px}
        #autos-marketplace-gallery .amg-skeleton div{aspect-ratio:16/10;background:linear-gradient(100deg,#1b1e22 20%,#292d32 40%,#1b1e22 60%);background-size:200% 100%;animation:amg-shimmer 1.4s infinite}
        #autos-marketplace-gallery .amg-skeleton span{display:block;height:8px;background:#292c30;margin:14px 2px 0;width:55%}
        #autos-marketplace-gallery .amg-skeleton span:nth-last-child(1){width:35%}
        @keyframes amg-shimmer{to{background-position:-200% 0}}
        #autos-marketplace-gallery .amg-empty{text-align:center;padding:70px 20px;color:#eee}
        #autos-marketplace-gallery .amg-empty-mark{font-family:Georgia,serif;font-style:italic;color:#c9a66b;font-size:27px}
        #autos-marketplace-gallery .amg-empty h3{font-size:21px;font-weight:400;margin:14px 0 8px}
        #autos-marketplace-gallery .amg-empty p{color:#aaa69e;font-size:13px;line-height:1.7}
        #autos-marketplace-gallery .amg-empty button{display:inline-block;margin-top:12px;background:transparent;color:#d7bd8f;border:1px solid #74603c;padding:11px 16px;font-size:9px;letter-spacing:1px;font-weight:700}
        #autos-marketplace-gallery .amg-footer{background:#151617;color:#eee;text-align:center;padding:38px 20px 42px;border-top:1px solid #343331}
        #autos-marketplace-gallery .amg-footer h2{font-family:Georgia,serif;font-size:clamp(24px,3vw,32px);font-weight:400;margin:0 0 18px}
        #autos-marketplace-gallery .amg-footer>a:not(:last-child){display:inline-flex;gap:18px;align-items:center;padding:12px 18px;background:transparent;border:1px solid #9b896a;color:#d8c7a6;text-decoration:none;font-size:9px;letter-spacing:1.4px;font-weight:600}
        #autos-marketplace-gallery .amg-footer>a:last-child{display:block;margin-top:25px;color:#c4c1ba;text-decoration:none;font-size:10px;letter-spacing:.5px}
        @media(max-width:760px){
          #autos-marketplace-gallery .amg-hero{min-height:0}
          #autos-marketplace-gallery .amg-topline{padding:19px 18px}
          #autos-marketplace-gallery .amg-wordmark{font-size:9px;letter-spacing:1.5px}
          #autos-marketplace-gallery .amg-hero-copy{padding:29px 20px 27px}
          #autos-marketplace-gallery .amg-hero h1{font-size:31px;letter-spacing:-.4px}
          #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){font-size:11px}
          #autos-marketplace-gallery .amg-inventory{padding:28px 18px 48px}
          #autos-marketplace-gallery .amg-heading-row{align-items:flex-end}
          #autos-marketplace-gallery .amg-heading-row h2{font-size:25px}
          #autos-marketplace-gallery .amg-intro{font-size:10px;max-width:260px}
          #autos-marketplace-gallery .amg-total{min-width:52px}
          #autos-marketplace-gallery .amg-total strong{font-size:22px}
          #autos-marketplace-gallery .amg-toolbar{grid-template-columns:1fr;gap:12px}
          #autos-marketplace-gallery .amg-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
          #autos-marketplace-gallery .amg-filter>span{font-size:7px;letter-spacing:1px}
          #autos-marketplace-gallery .amg-filter select{font-size:10px;padding:9px 5px;min-height:38px}
          #autos-marketplace-gallery .amg-grid{gap:31px 14px}
          #autos-marketplace-gallery .amg-photo{aspect-ratio:4/3}
          #autos-marketplace-gallery .amg-card-body{padding-top:9px}
          #autos-marketplace-gallery .amg-meta{font-size:8px;letter-spacing:.6px}
          #autos-marketplace-gallery .amg-card h3{font-size:14px;font-weight:500}
          #autos-marketplace-gallery .amg-trim{font-size:10px}
          #autos-marketplace-gallery .amg-card-bottom{align-items:flex-start;flex-direction:column;gap:5px;padding:8px 0 10px}
          #autos-marketplace-gallery .amg-price{font-size:12px}
          #autos-marketplace-gallery .amg-specs{justify-content:flex-start;text-align:left;font-size:8px}
          #autos-marketplace-gallery .amg-view{font-size:8px;letter-spacing:.8px}
        }
        @media(max-width:360px){
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
          #autos-marketplace-gallery .amg-card h3{font-size:14px}
          #autos-marketplace-gallery .amg-price{font-size:12px}
        }
        /* THE PRIVATE COLLECTION — editorial showroom direction */
        #autos-marketplace-gallery{background:#eeece6;color:#171817}
        #autos-marketplace-gallery .amg-hero{background:#e8e4da;color:#171817;border-bottom:1px solid #c9c2b4;overflow:hidden}
        #autos-marketplace-gallery .amg-hero:before{content:"";position:absolute;inset:0 0 0 auto;width:34%;background:linear-gradient(135deg,transparent 49.8%,rgba(112,95,68,.10) 50%,transparent 50.2%),linear-gradient(45deg,transparent 49.8%,rgba(112,95,68,.07) 50%,transparent 50.2%);background-size:46px 46px;opacity:.6;pointer-events:none}
        #autos-marketplace-gallery .amg-topline{border-bottom:1px solid #c9c2b4}
        #autos-marketplace-gallery .amg-back{color:#292a27}
        #autos-marketplace-gallery .amg-wordmark{color:#252622}
        #autos-marketplace-gallery .amg-wordmark b{color:#92784e}
        #autos-marketplace-gallery .amg-hero-copy{display:grid;grid-template-columns:minmax(0,1fr) 180px;align-items:center;gap:30px;padding-top:43px;padding-bottom:43px}
        #autos-marketplace-gallery .amg-eyebrow{color:#8d744d;letter-spacing:2.2px}
        #autos-marketplace-gallery .amg-eyebrow span{padding:0 8px;color:#b5aa96}
        #autos-marketplace-gallery .amg-hero h1{max-width:700px;color:#191a18;font-size:clamp(37px,5.2vw,66px);line-height:1.02;letter-spacing:-1.8px}
        #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){color:#67655f;max-width:470px;font-size:13px}
        #autos-marketplace-gallery .amg-hero-main>p:not(.amg-eyebrow){color:#67655f;max-width:470px;font-size:13px;line-height:1.7;margin:0}
        #autos-marketplace-gallery .amg-edition{justify-self:end;display:flex;flex-direction:column;align-items:flex-end;color:#242521;border-right:1px solid #b9ad98;padding:2px 17px 2px 0;min-width:120px}
        #autos-marketplace-gallery .amg-edition span{font-family:Georgia,serif;font-style:italic;font-size:15px;color:#8d744d}
        #autos-marketplace-gallery .amg-edition b{font-family:Georgia,serif;font-size:76px;line-height:.95;font-weight:400;letter-spacing:-5px}
        #autos-marketplace-gallery .amg-edition small{font-size:7px;line-height:1.7;letter-spacing:1.5px;text-align:right;color:#77736a;margin-top:10px}
        #autos-marketplace-gallery .amg-inventory{background:#eeece6;color:#191a18;padding-top:43px}
        #autos-marketplace-gallery .amg-heading-row h2{color:#191a18;font-size:clamp(28px,3vw,38px)}
        #autos-marketplace-gallery .amg-section-label{color:#92784e}
        #autos-marketplace-gallery .amg-intro{color:#77736b}
        #autos-marketplace-gallery .amg-total{border-color:#92784e}
        #autos-marketplace-gallery .amg-total strong{color:#1c1d1a;font-family:Georgia,serif;font-weight:400;font-size:34px}
        #autos-marketplace-gallery .amg-total span{color:#77736b}
        #autos-marketplace-gallery .amg-toolbar{border-color:#c9c2b4}
        #autos-marketplace-gallery .amg-search>span{color:#92784e}
        #autos-marketplace-gallery .amg-search input{color:#1c1d1a}
        #autos-marketplace-gallery .amg-search input::placeholder{color:#88847b}
        #autos-marketplace-gallery .amg-filter>span{color:#77736b}
        #autos-marketplace-gallery .amg-filter select{background:transparent;border-bottom-color:#aaa18f;color:#282923}
        #autos-marketplace-gallery .amg-filter select option{background:#f1eee7;color:#1c1d1a}
        #autos-marketplace-gallery .amg-grid{gap:48px 36px}
        #autos-marketplace-gallery .amg-photo{background:#d9d5cc;aspect-ratio:16/10}
        #autos-marketplace-gallery .amg-photo img{mix-blend-mode:multiply}
        #autos-marketplace-gallery .amg-photo-count{background:rgba(25,26,24,.88);color:#f4f0e7}
        #autos-marketplace-gallery .amg-meta{color:#817b70}
        #autos-marketplace-gallery .amg-meta span{color:#92784e}
        #autos-marketplace-gallery .amg-card h3{color:#1b1c19;font-family:Georgia,serif;font-weight:400;font-size:clamp(17px,1.7vw,21px);letter-spacing:-.2px}
        #autos-marketplace-gallery .amg-trim{color:#77736b}
        #autos-marketplace-gallery .amg-card-bottom{border-color:#c9c2b4}
        #autos-marketplace-gallery .amg-price{color:#6f5937;font-family:Georgia,serif;font-size:clamp(15px,1.5vw,18px);font-weight:400}
        #autos-marketplace-gallery .amg-specs{color:#77736b}
        #autos-marketplace-gallery .amg-specs span+span:before{color:#92784e}
        #autos-marketplace-gallery .amg-view{color:#755e3b;border-color:#a99a7f}
        #autos-marketplace-gallery .amg-view:hover{color:#171817}
        #autos-marketplace-gallery .amg-photo-fallback{background:linear-gradient(145deg,#d2cdc2,#bdb7aa);color:#38372f}
        #autos-marketplace-gallery .amg-photo-fallback small{color:#77736b}
        #autos-marketplace-gallery .amg-skeleton{background:#e2ded5}
        #autos-marketplace-gallery .amg-skeleton div{background:linear-gradient(100deg,#d6d1c7 20%,#e8e4db 40%,#d6d1c7 60%);background-size:200% 100%}
        #autos-marketplace-gallery .amg-skeleton span{background:#c9c2b4}
        #autos-marketplace-gallery .amg-empty{color:#191a18}
        #autos-marketplace-gallery .amg-empty p{color:#77736b}
        #autos-marketplace-gallery .amg-empty button{color:#755e3b;border-color:#a99a7f}
        #autos-marketplace-gallery .amg-footer{background:#191a18;color:#f1eee7;border-top:0}
        #autos-marketplace-gallery .amg-footer .amg-section-label{color:#c1a77b}
        #autos-marketplace-gallery .amg-footer h2{font-size:clamp(29px,3.5vw,42px)}
        #autos-marketplace-gallery .amg-footer>a:not(:last-child){border-color:#a28a61;color:#e0cba7}
        #autos-marketplace-gallery .amg-footer>a:last-child{color:#b9b4a9}
        @media(max-width:760px){
          #autos-marketplace-gallery .amg-hero-copy{grid-template-columns:minmax(0,1fr) 70px;gap:12px;padding:31px 20px 30px}
          #autos-marketplace-gallery .amg-hero h1{font-size:clamp(30px,8vw,42px);letter-spacing:-1px}
          #autos-marketplace-gallery .amg-hero-main>p:not(.amg-eyebrow){font-size:11px;max-width:330px}
          #autos-marketplace-gallery .amg-edition{min-width:0;padding-right:9px}
          #autos-marketplace-gallery .amg-edition b{font-size:48px;letter-spacing:-3px}
          #autos-marketplace-gallery .amg-edition span{font-size:12px}
          #autos-marketplace-gallery .amg-edition small{font-size:6px;letter-spacing:1px}
          #autos-marketplace-gallery .amg-inventory{padding-top:30px}
          #autos-marketplace-gallery .amg-photo{aspect-ratio:4/3}
          #autos-marketplace-gallery .amg-card h3{font-size:15px}
          #autos-marketplace-gallery .amg-price{font-size:13px}
        }
        @media(max-width:360px){
          #autos-marketplace-gallery .amg-hero-copy{grid-template-columns:minmax(0,1fr) 54px;gap:8px}
          #autos-marketplace-gallery .amg-edition b{font-size:40px}
          #autos-marketplace-gallery .amg-hero h1{font-size:29px}
        }
      `}

</style>
    </main>
  );
}
