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
  images: { url: string; altText: string | null; mediaType?: string }[];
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
      const isFairlyUsed = conditionKey.includes("fairlyused") || conditionKey.includes("foreignused");
      const isNigerianUsed = conditionKey.includes("nigerianused");
      const isUsed = isFairlyUsed || isNigerianUsed;
      const isNewOrPreOrder = conditionKey === "new" || conditionKey.includes("brandnew") || conditionKey.includes("preorder") || conditionKey.includes("preordered");
      const matchesCondition = !requiredCondition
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
          <p className="amg-eyebrow">{conditionFilter.toLowerCase().replace(/_/g, " ") === "brand_new" || conditionFilter.toLowerCase() === "brand new" ? "THE LUXURY NEW & PRE-ORDER COLLECTION" : conditionFilter.toLowerCase() === "used" ? "THE FAIRLY USED & NIGERIAN USED COLLECTION" : "THE YOU & I AUTOS COLLECTION"}</p>
          <h1>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? <>Luxury arrivals<br /><em>worth waiting for.</em></> : conditionFilter.toLowerCase() === "used" ? <>Pre-owned icons<br /><em>ready for the road.</em></> : <>Find your next<br /><em>statement drive.</em></>}</h1>
          <p>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "Discover premium brand-new vehicles and exclusive pre-order opportunities selected for discerning drivers." : conditionFilter.toLowerCase() === "used" ? "Explore our fairly used and Nigerian-used vehicles, with details and direct enquiries for every listing." : "Explore our carefully presented selection of available vehicles. Find the right fit, view the details and speak with our team."}</p>
          <a href="#amg-inventory" className="amg-hero-cta">EXPLORE THE COLLECTION <span>↓</span></a>
        </div>
        <div className="amg-hero-mark" aria-hidden="true">Y&amp;I</div>
      </section>

      <section className="amg-inventory" id="amg-inventory">
        <div className="amg-heading-row">
          <div>
            <p className="amg-section-label">{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "CURATED LUXURY SELECTION" : conditionFilter.toLowerCase() === "used" ? "PRE-OWNED SELECTION" : "AVAILABLE NOW"}</p>
            <h2>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? <>Luxury new &amp; <em>pre-order.</em></> : conditionFilter.toLowerCase() === "used" ? <>Fairly used &amp; Nigerian <em>used.</em></> : <>The vehicle <em>collection</em></>}</h2>
            <p className="amg-intro">{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "Browse premium brand-new arrivals and vehicles available to reserve by pre-order." : conditionFilter.toLowerCase() === "used" ? "Browse fairly used and Nigerian-used vehicles in one dedicated collection." : "Browse available cars and enquire directly about a vehicle."}</p>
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
                      image.mediaType === "video" ? <video src={image.url} muted playsInline preload="metadata" /> : <img src={image.url} alt={image.altText ?? `${vehicle.year} ${vehicle.make} ${vehicle.model}`} loading={index < 4 ? "eager" : "lazy"} onError={() => markImageFailed(vehicle.id)} />
                    ) : (
                      <div className="amg-photo-fallback"><span>YOU &amp; I AUTOS</span><small>VEHICLE PHOTOGRAPH</small></div>
                    )}
                    <span className="amg-condition">{vehicle.condition || "AVAILABLE"}</span>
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
        #autos-marketplace-gallery{min-height:100vh;background:#f5f3ef;color:#17191c;font-family:Arial,Helvetica,sans-serif}
        #autos-marketplace-gallery *{box-sizing:border-box}
        #autos-marketplace-gallery .amg-hero{position:relative;isolation:isolate;min-height:560px;overflow:hidden;background:linear-gradient(112deg,#090b0e 0%,#171b20 58%,#292d31 100%);color:#fff}
        #autos-marketplace-gallery .amg-hero:before{content:"";position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse at 78% 45%,rgba(183,31,43,.18),transparent 34%),linear-gradient(90deg,rgba(0,0,0,.28),transparent 72%)}
        #autos-marketplace-gallery .amg-hero:after{content:"";position:absolute;z-index:-1;right:-7%;bottom:-42%;width:58vw;height:58vw;max-width:760px;max-height:760px;border:1px solid rgba(255,255,255,.09);border-radius:50%;box-shadow:0 0 0 42px rgba(255,255,255,.018),0 0 0 84px rgba(255,255,255,.014)}
        #autos-marketplace-gallery .amg-topline{display:flex;align-items:center;justify-content:space-between;padding:25px clamp(22px,6vw,92px);border-bottom:1px solid rgba(255,255,255,.13)}
        #autos-marketplace-gallery .amg-back{color:#e8e6e2;text-decoration:none;font-size:12px;letter-spacing:.3px}
        #autos-marketplace-gallery .amg-back span{margin-left:8px}
        #autos-marketplace-gallery .amg-wordmark{font-size:10px;letter-spacing:3px;font-weight:700}
        #autos-marketplace-gallery .amg-wordmark b{color:#d14a52}
        #autos-marketplace-gallery .amg-hero-copy{max-width:900px;padding:100px clamp(22px,9vw,130px) 105px}
        #autos-marketplace-gallery .amg-eyebrow,#autos-marketplace-gallery .amg-section-label{font-size:9px;letter-spacing:3.5px;font-weight:700;color:#c58b8e;margin:0 0 22px}
        #autos-marketplace-gallery .amg-hero h1{font-family:Georgia,"Times New Roman",serif;font-size:clamp(54px,8vw,100px);line-height:.94;letter-spacing:-3px;margin:0 0 26px;font-weight:400;color:#fbfaf8}
        #autos-marketplace-gallery .amg-hero h1 em,#autos-marketplace-gallery .amg-heading-row h2 em,#autos-marketplace-gallery .amg-footer h2 em{font-family:Georgia,"Times New Roman",serif;font-weight:400}
        #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){max-width:500px;font-family:Georgia,"Times New Roman",serif;font-size:17px;line-height:1.7;color:#d0d0ce;margin:0 0 34px}
        #autos-marketplace-gallery .amg-hero-cta{display:inline-flex;align-items:center;gap:34px;border:1px solid rgba(255,255,255,.48);color:#fff;text-decoration:none;padding:16px 20px;font-size:9px;letter-spacing:2px;font-weight:700;transition:background .2s,border-color .2s}
        #autos-marketplace-gallery .amg-hero-cta:hover{background:#a91f2a;border-color:#a91f2a}
        #autos-marketplace-gallery .amg-hero-cta span{font-size:16px}
        #autos-marketplace-gallery .amg-hero-mark{position:absolute;right:6%;bottom:-110px;font-family:Georgia,serif;font-size:clamp(230px,34vw,500px);font-style:italic;color:rgba(255,255,255,.035);line-height:1;pointer-events:none}
        #autos-marketplace-gallery .amg-inventory{max-width:1540px;margin:0 auto;padding:86px clamp(20px,7vw,100px) 100px}
        #autos-marketplace-gallery .amg-heading-row{display:flex;justify-content:space-between;align-items:end;gap:25px;margin-bottom:36px}
        #autos-marketplace-gallery .amg-section-label{color:#a9212d;margin-bottom:14px}
        #autos-marketplace-gallery .amg-heading-row h2{font-family:Georgia,"Times New Roman",serif;font-size:clamp(38px,5vw,62px);font-weight:400;letter-spacing:-1.8px;line-height:1;margin:0 0 15px}
        #autos-marketplace-gallery .amg-intro{font-family:Georgia,serif;font-size:15px;line-height:1.65;color:#77736e;margin:0;max-width:530px}
        #autos-marketplace-gallery .amg-total{display:flex;flex-direction:column;align-items:flex-end;border-bottom:1px solid #a9212d;padding:0 0 10px;min-width:100px}
        #autos-marketplace-gallery .amg-total strong{font-family:Georgia,serif;font-size:42px;line-height:1;font-weight:400}
        #autos-marketplace-gallery .amg-total span{font-size:8px;letter-spacing:2.5px;color:#817c76;margin-top:9px}
        #autos-marketplace-gallery .amg-toolbar{display:flex;flex-direction:column;gap:14px;align-items:stretch;padding:18px 0;border-top:1px solid #dedbd5;border-bottom:1px solid #dedbd5;margin-bottom:34px}
        #autos-marketplace-gallery .amg-search{display:flex;align-items:center;gap:12px;max-width:560px}
        #autos-marketplace-gallery .amg-search>span{font-size:24px;color:#9a9690}
        #autos-marketplace-gallery .amg-search input{width:100%;border:0;outline:0;background:transparent;font-family:Georgia,serif;font-size:16px;color:#202226;padding:9px 0}
        #autos-marketplace-gallery .amg-search input::placeholder{color:#a5a19b}
        #autos-marketplace-gallery .amg-filter-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
        #autos-marketplace-gallery .amg-filter{display:flex;align-items:center;gap:12px;min-width:0}
        #autos-marketplace-gallery .amg-filter>span{font-size:8px;letter-spacing:2px;color:#77716b;font-weight:700;white-space:nowrap}
        #autos-marketplace-gallery .amg-filter select{width:100%;min-width:0;border:1px solid #dedbd5;border-radius:0;background:#fff;padding:12px 14px;color:#292a2c;font-family:Georgia,serif;font-size:13px}
        #autos-marketplace-gallery .amg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px}
        #autos-marketplace-gallery .amg-card{min-width:0;background:#fff;border:1px solid #e7e3dc;transition:transform .25s ease,box-shadow .25s ease}
        #autos-marketplace-gallery .amg-card:hover{transform:translateY(-4px);box-shadow:0 20px 45px rgba(25,22,18,.09)}
        #autos-marketplace-gallery .amg-photo{position:relative;display:block;aspect-ratio:1.34;background:#e9e7e2;overflow:hidden;text-decoration:none}
        #autos-marketplace-gallery .amg-photo img,.amg-photo video{display:block;width:100%;height:100%;object-fit:cover;transition:transform .6s ease}
        #autos-marketplace-gallery .amg-card:hover .amg-photo img{transform:scale(1.035)}
        #autos-marketplace-gallery .amg-condition{position:absolute;top:15px;left:15px;background:rgba(249,248,245,.96);padding:8px 11px;font-size:8px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:#383633}
        #autos-marketplace-gallery .amg-photo-count{position:absolute;right:14px;bottom:14px;background:rgba(12,14,17,.78);color:#fff;padding:8px 10px;font-size:8px;letter-spacing:1.4px;font-weight:700}
        #autos-marketplace-gallery .amg-photo-fallback{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;background:linear-gradient(145deg,#34383d,#171a1d);color:#fff;gap:8px}
        #autos-marketplace-gallery .amg-photo-fallback span{font-family:Georgia,serif;font-size:19px;letter-spacing:3px}
        #autos-marketplace-gallery .amg-photo-fallback small{font-size:8px;letter-spacing:2px;color:#c1c3c5}
        #autos-marketplace-gallery .amg-card-body{padding:23px 22px 20px}
        #autos-marketplace-gallery .amg-meta{font-size:9px;color:#8b857d;letter-spacing:1.6px;text-transform:uppercase;margin:0 0 11px}
        #autos-marketplace-gallery .amg-meta span{padding:0 7px;color:#a9212d}
        #autos-marketplace-gallery .amg-card h3{font-family:Georgia,"Times New Roman",serif;font-size:clamp(23px,2vw,30px);font-weight:400;line-height:1.12;letter-spacing:-.5px;margin:0 0 6px;color:#191b1e}
        #autos-marketplace-gallery .amg-trim{font-family:Georgia,serif;font-size:12px;color:#858078;margin:0 0 16px}
        #autos-marketplace-gallery .amg-card-bottom{display:flex;justify-content:space-between;align-items:end;gap:12px;padding:15px 0 18px;border-top:1px solid #efede9}
        #autos-marketplace-gallery .amg-price{font-family:Georgia,serif;font-size:22px;font-weight:400;margin:0;color:#17191c;white-space:nowrap}
        #autos-marketplace-gallery .amg-specs{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px 9px;color:#817c75;font-size:9px;text-align:right}
        #autos-marketplace-gallery .amg-specs span+span:before{content:"·";margin-right:9px;color:#a9212d}
        #autos-marketplace-gallery .amg-view{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #e9e5df;color:#292724;text-decoration:none;padding:15px 0 0;font-size:8px;font-weight:700;letter-spacing:1.8px;transition:color .2s}
        #autos-marketplace-gallery .amg-view:hover{color:#a9212d}
        #autos-marketplace-gallery .amg-view span{font-size:16px}
        #autos-marketplace-gallery .amg-skeleton{background:#fff;padding:12px 12px 22px;border:1px solid #e7e5e0}
        #autos-marketplace-gallery .amg-skeleton div{aspect-ratio:4/3;background:linear-gradient(100deg,#e7e6e2 20%,#f1f0ed 40%,#e7e6e2 60%);background-size:200% 100%;animation:amg-shimmer 1.4s infinite}
        #autos-marketplace-gallery .amg-skeleton span{display:block;height:10px;background:#eeedea;margin:16px 4px 0;width:65%}
        #autos-marketplace-gallery .amg-skeleton span:nth-last-child(1){width:42%}
        @keyframes amg-shimmer{to{background-position:-200% 0}}
        #autos-marketplace-gallery .amg-empty{max-width:780px;margin:0 auto;text-align:center;padding:48px 28px;background:#eeece7;border:1px solid #e2ded6}
        #autos-marketplace-gallery .amg-empty-mark{font-family:Georgia,serif;font-style:italic;color:#a9212d;font-size:24px}
        #autos-marketplace-gallery .amg-empty h3{font-family:Georgia,serif;font-size:clamp(22px,3vw,30px);font-weight:400;margin:12px 0 8px}
        #autos-marketplace-gallery .amg-empty p{max-width:520px;margin:0 auto;color:#77716b;font-family:Georgia,serif;font-size:14px;line-height:1.7}
        #autos-marketplace-gallery .amg-empty button{display:inline-block;margin-top:18px;background:#17191c;color:#fff;border:0;padding:13px 18px;text-decoration:none;font-size:9px;letter-spacing:1.5px;font-weight:700;cursor:pointer}
        #autos-marketplace-gallery .amg-footer{background:#111417;color:#fff;text-align:center;padding:76px 20px 58px}
        #autos-marketplace-gallery .amg-footer h2{font-family:Georgia,serif;font-size:clamp(34px,5vw,54px);font-weight:400;margin:0 0 26px}
        #autos-marketplace-gallery .amg-footer>a:not(:last-child){display:inline-flex;gap:25px;align-items:center;padding:16px 21px;border:1px solid rgba(255,255,255,.5);color:#fff;text-decoration:none;font-size:9px;letter-spacing:1.8px;font-weight:700}
        #autos-marketplace-gallery .amg-footer>a:not(:last-child):hover{background:#a9212d;border-color:#a9212d}
        #autos-marketplace-gallery .amg-footer>a:last-child{display:block;margin-top:30px;color:#c8c5c0;text-decoration:none;font-size:9px;letter-spacing:1.5px}
        @media(max-width:1050px){#autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
        @media(max-width:640px){
          #autos-marketplace-gallery .amg-hero{min-height:490px}
          #autos-marketplace-gallery .amg-topline{padding:19px 20px}
          #autos-marketplace-gallery .amg-wordmark{font-size:9px;letter-spacing:1.8px}
          #autos-marketplace-gallery .amg-hero-copy{padding:92px 23px 75px}
          #autos-marketplace-gallery .amg-hero h1{font-size:clamp(48px,12vw,66px);letter-spacing:-1.8px}
          #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){font-size:15px;max-width:340px}
          #autos-marketplace-gallery .amg-hero-mark{right:-10%;bottom:-45px;font-size:270px}
          #autos-marketplace-gallery .amg-inventory{padding:56px 18px 65px}
          #autos-marketplace-gallery .amg-heading-row{align-items:end;gap:12px}
          #autos-marketplace-gallery .amg-heading-row h2{font-size:36px}
          #autos-marketplace-gallery .amg-intro{font-size:13px;max-width:280px}
          #autos-marketplace-gallery .amg-total{min-width:58px}
          #autos-marketplace-gallery .amg-total strong{font-size:30px}
          #autos-marketplace-gallery .amg-toolbar{gap:13px;margin-bottom:23px}
          #autos-marketplace-gallery .amg-search input{font-size:14px}
          #autos-marketplace-gallery .amg-filter-grid{grid-template-columns:1fr;gap:8px}
          #autos-marketplace-gallery .amg-filter{justify-content:space-between}
          #autos-marketplace-gallery .amg-filter>span{min-width:82px}
          #autos-marketplace-gallery .amg-filter select{flex:1;padding:10px 11px}
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
          #autos-marketplace-gallery .amg-card-body{padding:14px 12px 13px}
          #autos-marketplace-gallery .amg-meta{font-size:8px;letter-spacing:1px}
          #autos-marketplace-gallery .amg-card h3{font-size:18px}
          #autos-marketplace-gallery .amg-trim{font-size:10px;margin-bottom:12px}
          #autos-marketplace-gallery .amg-card-bottom{align-items:start;flex-direction:column;gap:8px;padding:11px 0 13px}
          #autos-marketplace-gallery .amg-price{font-size:17px}
          #autos-marketplace-gallery .amg-specs{justify-content:flex-start;text-align:left;font-size:8px}
          #autos-marketplace-gallery .amg-view{font-size:7px;letter-spacing:1px;padding-top:12px}
          #autos-marketplace-gallery .amg-condition{top:7px;left:7px;padding:6px;font-size:7px}
          #autos-marketplace-gallery .amg-empty{padding:34px 18px}
          #autos-marketplace-gallery .amg-footer{padding:56px 18px 42px}
        }
        /* Borderless editorial vehicle gallery: two vehicles per row. */
        #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:clamp(20px,3vw,42px)!important}
        #autos-marketplace-gallery .amg-card{
          background:transparent!important;border:0!important;box-shadow:none!important;
          border-radius:0!important;overflow:visible!important;
        }
        #autos-marketplace-gallery .amg-card:hover{transform:none!important;box-shadow:none!important}
        #autos-marketplace-gallery .amg-photo{
          aspect-ratio:1.42!important;background:transparent!important;
        }
        #autos-marketplace-gallery .amg-photo img,
        #autos-marketplace-gallery .amg-photo video{
          object-fit:contain!important;padding:0!important;
        }
        #autos-marketplace-gallery .amg-card-body{padding:14px 0 0!important}
        #autos-marketplace-gallery .amg-card h3{font-size:clamp(18px,2vw,25px)!important;font-weight:400!important}
        #autos-marketplace-gallery .amg-card-bottom{border-top:0!important;padding:8px 0 12px!important}
        #autos-marketplace-gallery .amg-view{
          display:inline-flex!important;width:auto!important;border-top:0!important;
          border-bottom:1px solid #aaa49a!important;padding:6px 0!important;
          font-size:9px!important;letter-spacing:1.1px!important;
        }
        #autos-marketplace-gallery .amg-condition{
          background:rgba(12,14,17,.78)!important;color:#fff!important;
          font-size:8px!important;padding:7px 9px!important;
        }
        @media(max-width:640px){
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:20px 13px!important}
          #autos-marketplace-gallery .amg-photo{aspect-ratio:1.12!important}
          #autos-marketplace-gallery .amg-card-body{padding:10px 0 0!important}
          #autos-marketplace-gallery .amg-card h3{font-size:clamp(14px,4vw,18px)!important;line-height:1.18!important}
          #autos-marketplace-gallery .amg-price{font-size:clamp(12px,3.4vw,16px)!important}
          #autos-marketplace-gallery .amg-view{font-size:7px!important;padding:5px 0!important}
        }

        /* Foreign-used gallery refinement */
        #autos-marketplace-gallery .amg-inventory{max-width:1480px;padding-top:68px}
        #autos-marketplace-gallery .amg-grid{
          display:grid!important;
          width:100%!important;
          grid-template-columns:repeat(2,minmax(0,1fr))!important;
          align-items:start;
          gap:26px!important;
        }
        #autos-marketplace-gallery .amg-card{
          display:flex;flex-direction:column;width:100%!important;min-width:0!important;
          overflow:hidden;background:#fff;border:1px solid #e5e1da;
          box-shadow:0 8px 26px rgba(20,20,20,.045);
        }
        #autos-marketplace-gallery .amg-photo{
          width:100%;aspect-ratio:1.48!important;background:#e8e7e3;
        }
        #autos-marketplace-gallery .amg-photo img,
        #autos-marketplace-gallery .amg-photo video{
          width:100%;height:100%;object-fit:contain!important;padding:8px;
        }
        #autos-marketplace-gallery .amg-card-body{padding:17px 18px 16px}
        #autos-marketplace-gallery .amg-card h3{
          font-size:clamp(17px,1.7vw,23px);line-height:1.18;
          overflow-wrap:normal;word-break:normal;margin-bottom:8px;
        }
        #autos-marketplace-gallery .amg-price{font-size:19px}
        #autos-marketplace-gallery .amg-view{
          font-size:9px;letter-spacing:1.2px;padding-top:13px;
        }
        #autos-marketplace-gallery .amg-toolbar{gap:16px}
        #autos-marketplace-gallery .amg-filter-grid{gap:18px}
        #autos-marketplace-gallery .amg-filter{display:flex;flex-direction:column;align-items:stretch;gap:7px}
        #autos-marketplace-gallery .amg-filter>span{font-size:8px}
        #autos-marketplace-gallery .amg-filter select{width:100%;min-height:42px}
        @media(max-width:640px){
          #autos-marketplace-gallery .amg-inventory{padding:44px 15px 58px}
          #autos-marketplace-gallery .amg-heading-row{align-items:flex-end;gap:10px;margin-bottom:25px}
          #autos-marketplace-gallery .amg-heading-row h2{font-size:clamp(28px,7vw,35px);line-height:1.05}
          #autos-marketplace-gallery .amg-intro{font-size:12px;line-height:1.55;max-width:245px}
          #autos-marketplace-gallery .amg-total{min-width:52px;padding-bottom:8px}
          #autos-marketplace-gallery .amg-total strong{font-size:27px}
          #autos-marketplace-gallery .amg-total span{font-size:7px;letter-spacing:1.5px}
          #autos-marketplace-gallery .amg-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
          #autos-marketplace-gallery .amg-filter{min-width:0;gap:6px}
          #autos-marketplace-gallery .amg-filter>span{min-width:0;font-size:7px;letter-spacing:1.1px}
          #autos-marketplace-gallery .amg-filter select{min-width:0;padding:9px 5px;font-size:10px;min-height:39px}
          #autos-marketplace-gallery .amg-grid{
            grid-template-columns:repeat(2,minmax(0,1fr))!important;
            gap:12px!important;
          }
          #autos-marketplace-gallery .amg-card{width:100%!important}
          #autos-marketplace-gallery .amg-photo{aspect-ratio:1.12!important}
          #autos-marketplace-gallery .amg-photo img,
          #autos-marketplace-gallery .amg-photo video{padding:5px}
          #autos-marketplace-gallery .amg-condition{top:6px;left:6px;padding:5px 6px;font-size:6px;letter-spacing:.7px}
          #autos-marketplace-gallery .amg-card-body{padding:11px 10px 12px}
          #autos-marketplace-gallery .amg-meta{font-size:7px;letter-spacing:.7px;margin-bottom:7px}
          #autos-marketplace-gallery .amg-meta span{padding:0 3px}
          #autos-marketplace-gallery .amg-card h3{font-size:clamp(13px,3.7vw,16px);line-height:1.17;letter-spacing:-.2px;margin-bottom:7px}
          #autos-marketplace-gallery .amg-trim{font-size:9px;margin-bottom:8px}
          #autos-marketplace-gallery .amg-card-bottom{display:flex;flex-direction:column;align-items:flex-start;gap:7px;padding:9px 0 10px}
          #autos-marketplace-gallery .amg-price{font-size:clamp(12px,3.5vw,15px);white-space:normal}
          #autos-marketplace-gallery .amg-specs{font-size:7px;gap:3px 6px}
          #autos-marketplace-gallery .amg-specs span+span:before{margin-right:6px}
          #autos-marketplace-gallery .amg-view{font-size:7px;letter-spacing:.7px;padding-top:10px}
          #autos-marketplace-gallery .amg-view span{font-size:13px}
        }

      `}</style>
    </main>
  );
}
