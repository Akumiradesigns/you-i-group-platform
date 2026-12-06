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

export default function AutosVehicleGalleryPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [make, setMake] = useState("All makes");
  const [bodyType, setBodyType] = useState("All body types");
  const [year, setYear] = useState("All years");
  const [conditionFilter, setConditionFilter] = useState("");

  const popularMakes = ["Acura", "Audi", "Bentley", "BMW", "Buick", "Cadillac", "Changan", "Chevrolet", "Chrysler", "Dodge", "Ford", "GAC", "Geely", "GMC", "Honda", "Hyundai", "Infiniti", "Isuzu", "Jaguar", "Jeep", "Kia", "Land Rover", "Lexus", "Lincoln", "Maserati", "Mazda", "Mercedes-Benz", "MG", "Mini", "Mitsubishi", "Nissan", "Peugeot", "Porsche", "Range Rover", "Renault", "Rolls-Royce", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"];
  const makes = useMemo(() => {
    const values = [...popularMakes, ...vehicles.map((v) => v.make)].filter(Boolean);
    return ["All makes", ...Array.from(new Map(values.map((value) => [value.toLowerCase().replace(/[^a-z0-9]/g, ""), value])).values()).sort((a, b) => a.localeCompare(b))];
  }, [vehicles]);
  const bodyTypes = useMemo(() => {
    const values = ["SUV", "Sedan", "Mini Van", "Minivan", "Pickup", "Pickup Truck", "Hatchback", "Coupe", "Wagon", "Convertible", "Van", "Bus", ...vehicles.map((v) => v.vehicleType)].filter(Boolean);
    return ["All body types", ...Array.from(new Map(values.map((value) => [value.toLowerCase().replace(/[^a-z0-9]/g, ""), value])).values()).sort((a, b) => a.localeCompare(b))];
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
    const makeKey = make.toLowerCase().replace(/[^a-z0-9]/g, "");
    const bodyKey = bodyType.toLowerCase().replace(/[^a-z0-9]/g, "");
    return vehicles.filter((v) => {
      const matchesMake = make === "All makes" || v.make.toLowerCase().replace(/[^a-z0-9]/g, "") === makeKey;
      const matchesBody = bodyType === "All body types" || v.vehicleType.toLowerCase().replace(/[^a-z0-9]/g, "") === bodyKey;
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
          <p className="amg-eyebrow">{conditionFilter.toLowerCase().replace(/_/g, " ") === "brand_new" || conditionFilter.toLowerCase() === "brand new" ? "THE LUXURY NEW & PRE-ORDER COLLECTION" : conditionFilter.toLowerCase() === "used" ? "THE FOREIGN & NIGERIAN USED COLLECTION" : "THE YOU & I AUTOS COLLECTION"}</p>
          <h1>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? <>Luxury arrivals<br /><em>worth waiting for.</em></> : conditionFilter.toLowerCase() === "used" ? <>Pre-owned icons<br /><em>ready for the road.</em></> : <>Find your next<br /><em>statement drive.</em></>}</h1>
          <p>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "Discover premium brand-new vehicles and exclusive pre-order opportunities selected for discerning drivers." : conditionFilter.toLowerCase() === "used" ? "Explore our foreign-used and Nigerian-used vehicles, with details and direct enquiries for every listing." : "Explore our carefully presented selection of available vehicles. Find the right fit, view the details and speak with our team."}</p>
          <a href="#amg-inventory" className="amg-hero-cta">EXPLORE THE COLLECTION <span>↓</span></a>
        </div>
        <div className="amg-hero-mark" aria-hidden="true">Y&amp;I</div>
      </section>

      <section className="amg-inventory" id="amg-inventory">
        <div className="amg-heading-row">
          <div>
            <p className="amg-section-label">{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "CURATED LUXURY SELECTION" : conditionFilter.toLowerCase() === "used" ? "PRE-OWNED SELECTION" : "AVAILABLE NOW"}</p>
            <h2>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? <>Luxury new &amp; <em>pre-order.</em></> : conditionFilter.toLowerCase() === "used" ? <>Foreign &amp; Nigerian <em>used.</em></> : <>The vehicle <em>collection</em></>}</h2>
            <p className="amg-intro">{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "Browse premium brand-new arrivals and vehicles available to reserve by pre-order." : conditionFilter.toLowerCase() === "used" ? "Browse foreign-used and Nigerian-used vehicles in one dedicated collection." : "Browse available cars and enquire directly about a vehicle."}</p>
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
                    <span className="amg-condition">{(vehicle.condition || "AVAILABLE").replace(/_/g, " ")}</span>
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
            {vehicles.length > 0 && <button type="button" onClick={() => { setSearch(""); setMake("All makes"); setBodyType("All body types"); setYear("All years"); }}>CLEAR FILTERS</button>}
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
        #autos-marketplace-gallery{min-height:100vh;background:#f4f3f0;color:#181a1d;font-family:Arial,Helvetica,sans-serif}
        #autos-marketplace-gallery *{box-sizing:border-box}
        #autos-marketplace-gallery .amg-hero{position:relative;min-height:490px;overflow:hidden;background:radial-gradient(ellipse at 78% 44%,#33383e 0%,#171a1e 36%,#090b0e 76%);color:#fff}
        #autos-marketplace-gallery .amg-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.55),transparent 75%),linear-gradient(0deg,rgba(0,0,0,.4),transparent 50%);pointer-events:none}
        #autos-marketplace-gallery .amg-topline{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:26px clamp(22px,6vw,90px);border-bottom:1px solid rgba(255,255,255,.14)}
        #autos-marketplace-gallery .amg-back{color:#fff;text-decoration:none;font-size:14px}
        #autos-marketplace-gallery .amg-back span{margin-left:7px}
        #autos-marketplace-gallery .amg-wordmark{font-size:12px;letter-spacing:2.5px;font-weight:700}
        #autos-marketplace-gallery .amg-wordmark b{color:#d32b38}
        #autos-marketplace-gallery .amg-hero-copy{position:relative;z-index:2;max-width:820px;padding:76px clamp(22px,8vw,116px) 78px}
        #autos-marketplace-gallery .amg-eyebrow,#autos-marketplace-gallery .amg-section-label{font-size:10px;letter-spacing:3px;font-weight:700;color:#d8a0a4;margin:0 0 18px}
        #autos-marketplace-gallery .amg-hero h1{font-size:clamp(44px,7vw,78px);line-height:.99;letter-spacing:-2.5px;margin:0 0 22px;font-weight:750;color:#fff}
        #autos-marketplace-gallery .amg-hero h1 em,#autos-marketplace-gallery .amg-heading-row h2 em,#autos-marketplace-gallery .amg-footer h2 em{font-family:Georgia,serif;font-weight:400}
        #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){max-width:570px;font-size:16px;line-height:1.8;color:#d7d9dc;margin:0 0 29px}
        #autos-marketplace-gallery .amg-hero-cta{display:inline-flex;align-items:center;gap:26px;background:#b51f2a;color:#fff;text-decoration:none;padding:17px 22px;font-size:10px;letter-spacing:1.8px;font-weight:700}
        #autos-marketplace-gallery .amg-hero-cta span{font-size:16px}
        #autos-marketplace-gallery .amg-hero-mark{position:absolute;z-index:1;right:6%;bottom:-100px;font-family:Georgia,serif;font-size:clamp(220px,34vw,480px);font-style:italic;color:rgba(255,255,255,.035);line-height:1}
        #autos-marketplace-gallery .amg-inventory{max-width:1600px;margin:0 auto;padding:68px clamp(18px,6vw,88px) 88px}
        #autos-marketplace-gallery .amg-heading-row{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:30px}
        #autos-marketplace-gallery .amg-section-label{color:#b51f2a;margin-bottom:12px}
        #autos-marketplace-gallery .amg-heading-row h2{font-size:clamp(32px,4.4vw,50px);letter-spacing:-1.6px;line-height:1.05;margin:0 0 11px}
        #autos-marketplace-gallery .amg-intro{font-size:14px;line-height:1.7;color:#6d7176;margin:0}
        #autos-marketplace-gallery .amg-total{display:flex;flex-direction:column;align-items:flex-end;border-bottom:1px solid #b51f2a;padding-bottom:8px;min-width:85px}
        #autos-marketplace-gallery .amg-total strong{font-size:30px;line-height:1}
        #autos-marketplace-gallery .amg-total span{font-size:9px;letter-spacing:2px;color:#777;margin-top:7px}
        #autos-marketplace-gallery .amg-toolbar{display:flex;flex-direction:column;gap:14px;align-items:stretch;padding:15px 0;border-top:1px solid #deddd9;border-bottom:1px solid #deddd9;margin-bottom:25px}
        #autos-marketplace-gallery .amg-filter-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
        #autos-marketplace-gallery .amg-filter{display:flex;align-items:center;gap:10px;min-width:0}
        #autos-marketplace-gallery .amg-filter select{width:100%;max-width:none;min-width:0}
        #autos-marketplace-gallery .amg-search{display:flex;align-items:center;gap:10px;flex:1;max-width:460px}
        #autos-marketplace-gallery .amg-search>span{font-size:27px;color:#a1a1a1}
        #autos-marketplace-gallery .amg-search input{width:100%;border:0;outline:0;background:transparent;font-size:14px;color:#202226;padding:10px 0}
        #autos-marketplace-gallery .amg-filter{display:flex;align-items:center;gap:12px}
        #autos-marketplace-gallery .amg-filter>span{font-size:9px;letter-spacing:1.5px;color:#777;font-weight:700}
        #autos-marketplace-gallery .amg-filter select{border:1px solid #d9d8d4;background:#fff;padding:10px 30px 10px 12px;color:#25272a;font-size:12px;max-width:180px}
        #autos-marketplace-gallery .amg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px}
        #autos-marketplace-gallery .amg-card{min-width:0;background:#fff;border:1px solid #e5e2dc;box-shadow:0 14px 38px rgba(20,20,20,.055);transition:transform .25s ease,box-shadow .25s ease}
        #autos-marketplace-gallery .amg-card:hover{transform:translateY(-5px);box-shadow:0 22px 46px rgba(20,20,20,.11)}
        #autos-marketplace-gallery .amg-photo{position:relative;display:block;aspect-ratio:16/10;background:#e8e7e3;overflow:hidden;text-decoration:none}
        #autos-marketplace-gallery .amg-photo img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .45s ease}
        #autos-marketplace-gallery .amg-card:hover .amg-photo img{transform:scale(1.045)}
        #autos-marketplace-gallery .amg-condition{position:absolute;top:15px;left:15px;background:rgba(255,255,255,.96);padding:8px 11px;font-size:9px;letter-spacing:1.2px;text-transform:uppercase;font-weight:700;color:#303236}
        #autos-marketplace-gallery .amg-photo-count{position:absolute;right:14px;bottom:14px;background:rgba(12,14,17,.78);color:#fff;padding:7px 9px;font-size:9px;letter-spacing:1px;font-weight:700}
        #autos-marketplace-gallery .amg-photo-fallback{#autos-marketplace-gallery .amg-photo-fallback{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;background:linear-gradient(145deg,#34383d,#171a1d);color:#fff;gap:8px}
        #autos-marketplace-gallery .amg-photo-fallback span{font-size:15px;letter-spacing:3px;font-weight:700}
        #autos-marketplace-gallery .amg-photo-fallback small{font-size:8px;letter-spacing:2px;color:#c1c3c5}
        #autos-marketplace-gallery .amg-card-body{padding:22px 22px 20px}
        #autos-marketplace-gallery .amg-meta{font-size:10px;color:#85888c;letter-spacing:1.1px;text-transform:uppercase;margin:0 0 10px}
        #autos-marketplace-gallery .amg-meta span{padding:0 6px;color:#b51f2a}
        #autos-marketplace-gallery .amg-card h3{font-family:Georgia,serif;font-size:clamp(22px,2vw,28px);font-weight:500;line-height:1.15;letter-spacing:-.4px;margin:0 0 5px;color:#191b1e}
        #autos-marketplace-gallery .amg-trim{font-size:12px;color:#777b80;margin:0 0 16px}
        #autos-marketplace-gallery .amg-card-bottom{display:flex;justify-content:space-between;align-items:end;gap:12px;padding:14px 0 17px;border-top:1px solid #eeece8}
        #autos-marketplace-gallery .amg-price{font-size:21px;font-weight:700;margin:0;color:#111820;white-space:nowrap}
        #autos-marketplace-gallery .amg-specs{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px 9px;color:#777b80;font-size:10px;text-align:right}
        #autos-marketplace-gallery .amg-specs span+span:before{content:"·";margin-right:9px;color:#b51f2a}
        #autos-marketplace-gallery .amg-view{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#111417;color:#fff;text-decoration:none;padding:15px 16px;font-size:9px;font-weight:700;letter-spacing:1.4px;transition:background .2s ease}
        #autos-marketplace-gallery .amg-view:hover{background:#b51f2a}
        #autos-marketplace-gallery .amg-view span{font-size:16px}
        #autos-marketplace-gallery .amg-skeleton{#autos-marketplace-gallery .amg-skeleton{background:#fff;padding:12px 12px 22px;border:1px solid #e7e5e0}
        #autos-marketplace-gallery .amg-skeleton div{aspect-ratio:4/3;background:linear-gradient(100deg,#e7e6e2 20%,#f1f0ed 40%,#e7e6e2 60%);background-size:200% 100%;animation:amg-shimmer 1.4s infinite}
        #autos-marketplace-gallery .amg-skeleton span{display:block;height:10px;background:#eeedea;margin:16px 4px 0;width:65%}
        #autos-marketplace-gallery .amg-skeleton span:nth-last-child(1){width:42%}
        @keyframes amg-shimmer{to{background-position:-200% 0}}
        #autos-marketplace-gallery .amg-empty{text-align:center;padding:75px 20px;background:#fff;border:1px solid #e7e5e0}
        #autos-marketplace-gallery .amg-empty-mark{font-family:Georgia,serif;font-style:italic;color:#b51f2a;font-size:28px}
        #autos-marketplace-gallery .amg-empty h3{font-size:24px;margin:14px 0 8px}
        #autos-marketplace-gallery .amg-empty p{color:#70757a;font-size:14px;line-height:1.7}
        #autos-marketplace-gallery .amg-empty a,#autos-marketplace-gallery .amg-empty button{display:inline-block;margin-top:12px;background:#b51f2a;color:#fff;border:0;padding:14px 18px;text-decoration:none;font-size:10px;letter-spacing:1px;font-weight:700}
        #autos-marketplace-gallery .amg-footer{background:#111417;color:#fff;text-align:center;padding:52px 20px 58px}
        #autos-marketplace-gallery .amg-footer h2{font-size:clamp(30px,4.5vw,46px);margin:0 0 22px}
        #autos-marketplace-gallery .amg-footer>a:not(:last-child){display:inline-flex;gap:20px;align-items:center;padding:15px 20px;background:#b51f2a;color:#fff;text-decoration:none;font-size:10px;letter-spacing:1.5px;font-weight:700}
        #autos-marketplace-gallery .amg-footer>a:last-child{display:block;margin-top:28px;color:#d4d4d4;text-decoration:none;font-size:11px}
        @media(max-width:1100px){#autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
        @media(max-width:600px){
          #autos-marketplace-gallery .amg-hero{min-height:450px}
          #autos-marketplace-gallery .amg-topline{padding:20px}
          #autos-marketplace-gallery .amg-wordmark{font-size:10px;letter-spacing:1.5px}
          #autos-marketplace-gallery .amg-hero-copy{padding:75px 22px 60px}
          #autos-marketplace-gallery .amg-hero h1{font-size:clamp(42px,11vw,58px);letter-spacing:-1.6px}
          #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){font-size:14px}
          #autos-marketplace-gallery .amg-inventory{padding:43px 15px 55px}
          #autos-marketplace-gallery .amg-heading-row{align-items:start}
          #autos-marketplace-gallery .amg-heading-row h2{font-size:32px}
          #autos-marketplace-gallery .amg-intro{font-size:12px;max-width:260px}
          #autos-marketplace-gallery .amg-total{min-width:55px}
          #autos-marketplace-gallery .amg-total strong{font-size:24px}
          #autos-marketplace-gallery .amg-toolbar{align-items:stretch;flex-direction:column;gap:12px}
          #autos-marketplace-gallery .amg-search{max-width:none}
          #autos-marketplace-gallery .amg-filter-grid{grid-template-columns:1fr;gap:9px}
          #autos-marketplace-gallery .amg-filter{justify-content:space-between}
          #autos-marketplace-gallery .amg-filter>span{min-width:82px}
          #autos-marketplace-gallery .amg-filter select{flex:1;max-width:none}
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
          #autos-marketplace-gallery .amg-card-body{padding:14px 12px 13px}
          #autos-marketplace-gallery .amg-meta{font-size:9px;letter-spacing:.6px}
          #autos-marketplace-gallery .amg-card h3{font-size:17px}
          #autos-marketplace-gallery .amg-trim{font-size:10px;margin-bottom:12px}
          #autos-marketplace-gallery .amg-card-bottom{align-items:start;flex-direction:column;gap:8px;padding:11px 0 13px}
          #autos-marketplace-gallery .amg-price{font-size:16px}
          #autos-marketplace-gallery .amg-specs{justify-content:flex-start;text-align:left;font-size:9px}
          #autos-marketplace-gallery .amg-view{font-size:8px;letter-spacing:.8px;padding:13px 11px}
          #autos-marketplace-gallery .amg-condition{top:7px;#autos-marketplace-gallery .amg-condition{top:7px;left:7px;padding:6px;font-size:8px}
        }
        @media(max-width:360px){#autos-marketplace-gallery .amg-grid{grid-template-columns:1fr}}

        /* Full Autos gallery: two borderless vehicle columns at every viewport. */
        #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 22px}
        #autos-marketplace-gallery .amg-card{background:transparent;border:0;box-shadow:none;transition:none}
        #autos-marketplace-gallery .amg-card:hover{transform:none;box-shadow:none}
        #autos-marketplace-gallery .amg-photo{aspect-ratio:4/3;background:transparent}
        #autos-marketplace-gallery .amg-photo img{object-fit:contain}
        #autos-marketplace-gallery .amg-card-body{padding:10px 0 0}
        #autos-marketplace-gallery .amg-meta{font-size:9px;margin-bottom:6px}
        #autos-marketplace-gallery .amg-card h3{font-size:clamp(15px,1.5vw,21px);line-height:1.2;margin-bottom:5px}
        #autos-marketplace-gallery .amg-trim{font-size:11px;margin-bottom:8px}
        #autos-marketplace-gallery .amg-card-bottom{padding:8px 0 9px;border-top:0;align-items:flex-start;flex-direction:column;gap:5px}
        #autos-marketplace-gallery .amg-price{font-size:clamp(12px,1.3vw,17px)}
        #autos-marketplace-gallery .amg-specs{justify-content:flex-start;text-align:left;font-size:9px}
        #autos-marketplace-gallery .amg-view{display:inline-flex;justify-content:flex-start;gap:7px;background:transparent;color:#a51d28;text-decoration:underline;padding:0;font-size:9px;letter-spacing:.5px}
        #autos-marketplace-gallery .amg-view:hover{background:transparent;color:#76151d}
        #autos-marketplace-gallery .amg-condition{top:8px;left:8px;padding:5px 7px;font-size:8px;letter-spacing:.5px}
        @media(max-width:600px){
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 12px}
          #autos-marketplace-gallery .amg-card-body{padding:7px 0 0}
          #autos-marketplace-gallery .amg-card h3{font-size:14px}
          #autos-marketplace-gallery .amg-price{font-size:12px}
          #autos-marketplace-gallery .amg-view{font-size:8px}
        }
        @media(max-width:360px){
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
        }
        /* Dark, borderless luxury vehicle gallery. */
        #autos-marketplace-gallery{background:#090b0e!important;color:#f3f0e9!important}
        #autos-marketplace-gallery .amg-hero{background:linear-gradient(112deg,#070809 0%,#111419 62%,#202329 100%)!important}
        #autos-marketplace-gallery .amg-inventory{background:#090b0e!important}
        #autos-marketplace-gallery .amg-heading-row h2{color:#f3f0e9!important}
        #autos-marketplace-gallery .amg-intro{color:#aaa8a2!important}
        #autos-marketplace-gallery .amg-total strong{color:#f3f0e9!important}
        #autos-marketplace-gallery .amg-toolbar{border-color:#34363a!important}
        #autos-marketplace-gallery .amg-search input{color:#f3f0e9!important}
        #autos-marketplace-gallery .amg-search input::placeholder{color:#777a7e!important}
        #autos-marketplace-gallery .amg-filter>span{color:#aaa69e!important}
        #autos-marketplace-gallery .amg-filter select{background:#14171b!important;color:#eeeae2!important;border-color:#45413a!important}
        #autos-marketplace-gallery .amg-card{background:transparent!important;border:0!important;box-shadow:none!important}
        #autos-marketplace-gallery .amg-card:hover{transform:none!important;box-shadow:none!important}
        #autos-marketplace-gallery .amg-photo{background:transparent!important}
        #autos-marketplace-gallery .amg-photo img,#autos-marketplace-gallery .amg-photo video{object-fit:contain!important}
        #autos-marketplace-gallery .amg-card h3{color:#f2efe8!important}
        #autos-marketplace-gallery .amg-meta,#autos-marketplace-gallery .amg-trim,#autos-marketplace-gallery .amg-specs{color:#aaa69e!important}
        #autos-marketplace-gallery .amg-price{color:#d3b57c!important}
        #autos-marketplace-gallery .amg-view{color:#d3b57c!important;text-decoration:none!important;border-bottom:1px solid #74603c!important}
        #autos-marketplace-gallery .amg-footer{background:#111419!important}
        #autos-marketplace-gallery .amg-empty{background:transparent!important;border:0!important;color:#eee!important}
        @media(max-width:640px){
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
          #autos-marketplace-gallery .amg-card h3{font-size:14px!important}
          #autos-marketplace-gallery .amg-price{font-size:12px!important}
        }

      `}
</style>
    </main>
  );
}
