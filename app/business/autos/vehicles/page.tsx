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
        #autos-marketplace-gallery{min-height:100vh;background:#0b0d10;color:#f3f1eb;font-family:Arial,Helvetica,sans-serif}
        #autos-marketplace-gallery *{box-sizing:border-box}
        #autos-marketplace-gallery .amg-hero{position:relative;min-height:390px;overflow:hidden;background:linear-gradient(115deg,#08090b 0%,#15191e 68%,#24282d 100%);color:#fff}
        #autos-marketplace-gallery .amg-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.35),transparent 75%);pointer-events:none}
        #autos-marketplace-gallery .amg-topline{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:24px clamp(20px,6vw,84px);border-bottom:1px solid rgba(255,255,255,.13)}
        #autos-marketplace-gallery .amg-back{color:#e9e7e1;text-decoration:none;font-size:13px;letter-spacing:.2px}
        #autos-marketplace-gallery .amg-back span{margin-left:7px}
        #autos-marketplace-gallery .amg-wordmark{font-size:11px;letter-spacing:2.4px;font-weight:700}
        #autos-marketplace-gallery .amg-wordmark b{color:#c9a66b}
        #autos-marketplace-gallery .amg-hero-copy{position:relative;z-index:2;max-width:760px;padding:66px clamp(20px,8vw,112px) 68px}
        #autos-marketplace-gallery .amg-eyebrow,#autos-marketplace-gallery .amg-section-label{font-size:9px;letter-spacing:2.6px;font-weight:700;color:#c9a66b;margin:0 0 16px}
        #autos-marketplace-gallery .amg-hero h1{font-size:clamp(42px,6.4vw,72px);line-height:1.02;letter-spacing:-2px;margin:0 0 18px;font-weight:650;color:#fff}
        #autos-marketplace-gallery .amg-hero h1 em,#autos-marketplace-gallery .amg-heading-row h2 em,#autos-marketplace-gallery .amg-footer h2 em{font-family:Georgia,serif;font-weight:400}
        #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){max-width:540px;font-size:14px;line-height:1.8;color:#c4c5c6;margin:0 0 24px}
        #autos-marketplace-gallery .amg-hero-cta{display:inline-flex;align-items:center;gap:24px;color:#e2c28a;text-decoration:none;padding:12px 0;border-bottom:1px solid #8b7048;font-size:9px;letter-spacing:1.7px;font-weight:700}
        #autos-marketplace-gallery .amg-hero-cta span{font-size:15px}
        #autos-marketplace-gallery .amg-hero-mark{position:absolute;z-index:1;right:7%;bottom:-85px;font-family:Georgia,serif;font-size:clamp(200px,32vw,430px);font-style:italic;color:rgba(255,255,255,.035);line-height:1}
        #autos-marketplace-gallery .amg-inventory{max-width:1500px;margin:0 auto;padding:58px clamp(18px,6vw,84px) 78px;background:#0b0d10}
        #autos-marketplace-gallery .amg-heading-row{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:27px}
        #autos-marketplace-gallery .amg-section-label{margin-bottom:11px}
        #autos-marketplace-gallery .amg-heading-row h2{font-size:clamp(30px,4vw,46px);letter-spacing:-1.4px;line-height:1.08;margin:0 0 10px;color:#f2efe8}
        #autos-marketplace-gallery .amg-intro{font-size:13px;line-height:1.7;color:#a6a6a2;margin:0}
        #autos-marketplace-gallery .amg-total{display:flex;flex-direction:column;align-items:flex-end;border-bottom:1px solid #8d744d;padding-bottom:8px;min-width:75px}
        #autos-marketplace-gallery .amg-total strong{font-size:27px;line-height:1;color:#f2efe8}
        #autos-marketplace-gallery .amg-total span{font-size:8px;letter-spacing:1.8px;color:#99958c;margin-top:7px}
        #autos-marketplace-gallery .amg-toolbar{display:flex;flex-direction:column;gap:13px;padding:14px 0;border-top:1px solid #303237;border-bottom:1px solid #303237;margin-bottom:30px}
        #autos-marketplace-gallery .amg-search{display:flex;align-items:center;gap:10px;max-width:460px}
        #autos-marketplace-gallery .amg-search>span{font-size:24px;color:#a99a7f}
        #autos-marketplace-gallery .amg-search input{width:100%;border:0;outline:0;background:transparent;font-size:13px;color:#f2efe8;padding:9px 0}
        #autos-marketplace-gallery .amg-search input::placeholder{color:#85878a}
        #autos-marketplace-gallery .amg-filter-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
        #autos-marketplace-gallery .amg-filter{display:flex;align-items:center;gap:12px;min-width:0}
        #autos-marketplace-gallery .amg-filter>span{font-size:8px;letter-spacing:1.4px;color:#aaa69e;font-weight:700;white-space:nowrap}
        #autos-marketplace-gallery .amg-filter select{width:100%;min-width:0;border:1px solid #414146;background:#15181c;padding:10px 28px 10px 11px;color:#e9e6df;font-size:11px}
        #autos-marketplace-gallery .amg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:42px 28px}
        #autos-marketplace-gallery .amg-card{min-width:0;background:transparent;border:0;box-shadow:none}
        #autos-marketplace-gallery .amg-photo{position:relative;display:block;aspect-ratio:16/10;background:#15181c;overflow:hidden;text-decoration:none}
        #autos-marketplace-gallery .amg-photo img{display:block;width:100%;height:100%;object-fit:contain;transition:transform .35s ease}
        #autos-marketplace-gallery .amg-card:hover .amg-photo img{transform:scale(1.025)}
        #autos-marketplace-gallery .amg-photo-count{position:absolute;right:12px;bottom:12px;background:rgba(8,10,12,.82);color:#eee;padding:6px 9px;font-size:8px;letter-spacing:1px}
        #autos-marketplace-gallery .amg-photo-fallback{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;background:linear-gradient(145deg,#252a30,#111418);color:#e8e4db;gap:8px}
        #autos-marketplace-gallery .amg-photo-fallback span{font-size:13px;letter-spacing:2.5px;font-weight:700}
        #autos-marketplace-gallery .amg-photo-fallback small{font-size:8px;letter-spacing:1.8px;color:#aaa69e}
        #autos-marketplace-gallery .amg-card-body{padding:13px 0 0}
        #autos-marketplace-gallery .amg-meta{font-size:9px;color:#a19d94;letter-spacing:1.1px;text-transform:uppercase;margin:0 0 7px}
        #autos-marketplace-gallery .amg-meta span{padding:0 5px;color:#c9a66b}
        #autos-marketplace-gallery .amg-card h3{font-family:Georgia,serif;font-size:clamp(17px,1.8vw,23px);font-weight:400;line-height:1.2;letter-spacing:-.2px;margin:0 0 4px;color:#f1eee7}
        #autos-marketplace-gallery .amg-trim{font-size:11px;color:#a19d94;margin:0 0 9px}
        #autos-marketplace-gallery .amg-card-bottom{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0 12px;border-top:1px solid #292c30}
        #autos-marketplace-gallery .amg-price{font-size:clamp(13px,1.4vw,17px);font-weight:600;margin:0;color:#d7bd8f;white-space:nowrap}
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
        #autos-marketplace-gallery .amg-footer{background:#14171b;color:#fff;text-align:center;padding:48px 20px 52px}
        #autos-marketplace-gallery .amg-footer h2{font-size:clamp(29px,4vw,43px);font-weight:400;margin:0 0 20px}
        #autos-marketplace-gallery .amg-footer>a:not(:last-child){display:inline-flex;gap:18px;align-items:center;padding:13px 18px;background:#b51f2a;color:#fff;text-decoration:none;font-size:9px;letter-spacing:1.4px;font-weight:700}
        #autos-marketplace-gallery .amg-footer>a:last-child{display:block;margin-top:25px;color:#c4c1ba;text-decoration:none;font-size:10px;letter-spacing:.5px}
        @media(max-width:760px){
          #autos-marketplace-gallery .amg-hero{min-height:370px}
          #autos-marketplace-gallery .amg-topline{padding:19px 18px}
          #autos-marketplace-gallery .amg-wordmark{font-size:9px;letter-spacing:1.5px}
          #autos-marketplace-gallery .amg-hero-copy{padding:61px 22px 54px}
          #autos-marketplace-gallery .amg-hero h1{font-size:clamp(39px,9vw,58px);letter-spacing:-1.4px}
          #autos-marketplace-gallery .amg-hero-copy>p:not(.amg-eyebrow){font-size:13px}
          #autos-marketplace-gallery .amg-inventory{padding:42px 18px 54px}
          #autos-marketplace-gallery .amg-heading-row{align-items:flex-end}
          #autos-marketplace-gallery .amg-heading-row h2{font-size:30px}
          #autos-marketplace-gallery .amg-intro{font-size:11px;max-width:260px}
          #autos-marketplace-gallery .amg-total{min-width:52px}
          #autos-marketplace-gallery .amg-total strong{font-size:22px}
          #autos-marketplace-gallery .amg-filter-grid{grid-template-columns:1fr;gap:8px}
          #autos-marketplace-gallery .amg-filter>span{min-width:75px}
          #autos-marketplace-gallery .amg-grid{gap:25px 13px}
          #autos-marketplace-gallery .amg-photo{aspect-ratio:4/3}
          #autos-marketplace-gallery .amg-card-body{padding-top:9px}
          #autos-marketplace-gallery .amg-meta{font-size:8px;letter-spacing:.6px}
          #autos-marketplace-gallery .amg-card h3{font-size:16px}
          #autos-marketplace-gallery .amg-trim{font-size:10px}
          #autos-marketplace-gallery .amg-card-bottom{align-items:flex-start;flex-direction:column;gap:5px;padding:8px 0 10px}
          #autos-marketplace-gallery .amg-price{font-size:13px}
          #autos-marketplace-gallery .amg-specs{justify-content:flex-start;text-align:left;font-size:8px}
          #autos-marketplace-gallery .amg-view{font-size:8px;letter-spacing:.8px}
        }
        @media(max-width:360px){
          #autos-marketplace-gallery .amg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
          #autos-marketplace-gallery .amg-card h3{font-size:14px}
          #autos-marketplace-gallery .amg-price{font-size:12px}
        }
      `}
</style>
    </main>
  );
}
