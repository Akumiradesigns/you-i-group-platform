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

  const markImageFailed = (vehicleId: string) => {
    setFailedImages((current) => current.includes(vehicleId) ? current : [...current, vehicleId]);
  };

  const filtered = useMemo(() => {
    return vehicles.filter((vehicle) => {
      const query = search.trim().toLocaleLowerCase();
      const matchesSearch = !query || [vehicle.make, vehicle.model, vehicle.trim ?? "", vehicle.vehicleType, String(vehicle.year)].join(" ").toLocaleLowerCase().includes(query);
      const matchesMake = make === "All makes" || normalizeFacet(vehicle.make) === normalizeFacet(make);
      const matchesBody = bodyType === "All body types" || normalizeFacet(vehicle.vehicleType) === normalizeFacet(bodyType);
      const matchesYear = year === "All years" || String(vehicle.year) === year;
      const normalizedCondition = conditionFilter.toLocaleLowerCase().replace(/[^a-z]/g, "");
      const vehicleCondition = vehicle.condition.toLocaleLowerCase().replace(/[^a-z]/g, "");
      const matchesCondition = !normalizedCondition || vehicleCondition.includes(normalizedCondition) || (normalizedCondition === "brandnew" && vehicleCondition.includes("new"));
      return matchesSearch && matchesMake && matchesBody && matchesYear && matchesCondition;
    });
  }, [vehicles, search, make, bodyType, year, conditionFilter]);

  return (
    <main id="autos-marketplace-gallery">
      <header className="index-masthead">
        <Link href="/business/autos" className="index-back">← GROUP / AUTOS</Link>
        <div className="index-brand">YOU &amp; I <span>AUTOMOTIVE</span></div>
        <span className="index-issue">INDEPENDENT VEHICLE INDEX / 2026</span>
      </header>
      <section className="index-intro">
        <div className="index-title-block">
          <p className="index-kicker"><span>01</span> THE VEHICLE REGISTER</p>
          <h1>{conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "New arrivals" : conditionFilter.toLowerCase() === "used" ? "Pre-owned" : "Find your next drive."}</h1>
          <p className="index-description">A considered selection of vehicles, presented with the details that matter.</p>
        </div>
        <div className="index-count-block"><strong>{loading ? "—" : String(filtered.length).padStart(2, "0")}</strong><span>LISTED<br/>VEHICLES</span></div>
      </section>
      <section className="index-workspace" id="amg-inventory">
        <aside className="index-rail">
          <span className="index-rail-label">BROWSE THE REGISTER</span><span className="index-rail-rule"/>
          <span className="index-rail-note">MAKE<br/>MODEL<br/>YEAR<br/>CONDITION</span>
          <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20need%20help%20finding%20a%20vehicle." target="_blank" rel="noreferrer" className="index-rail-contact">NEED ASSISTANCE? ↗</a>
        </aside>
        <div className="index-main">
          <div className="index-controls">
            <label className="index-search"><span>SEARCH</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Enter make, model or keyword" aria-label="Search vehicle model or keyword"/></label>
            <label className="index-select"><span>MAKE</span><select value={make} onChange={(event) => setMake(event.target.value)} aria-label="Filter by vehicle make">{makes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label className="index-select"><span>BODY</span><select value={bodyType} onChange={(event) => setBodyType(event.target.value)} aria-label="Filter by body type">{bodyTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label className="index-select"><span>YEAR</span><select value={year} onChange={(event) => setYear(event.target.value)} aria-label="Filter by year">{years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <button type="button" className="index-reset" onClick={() => {setSearch("");setMake("All makes");setBodyType("All body types");setYear("All years");}}>RESET ↺</button>
          </div>
          <div className="index-results-line"><span>AVAILABLE INVENTORY</span><span>{loading ? "UPDATING REGISTER" : String(filtered.length) + " RESULTS"}</span></div>
          {loading ? (
            <div className="index-grid" aria-label="Loading vehicles">{Array.from({length:4}).map((_,i)=><div className="index-skeleton" key={i}><div/><span/><span/></div>)}</div>
          ) : filtered.length ? (
            <div className="index-grid">
              {filtered.map((vehicle,index)=>{
                const image=vehicle.images?.[0];
                const failed=failedImages.includes(vehicle.id);
                const detailHref="/business/autos/vehicles/"+encodeURIComponent(vehicle.id);
                return (
                  <article className="index-vehicle" key={vehicle.id}>
                    <Link className="index-image" href={detailHref} aria-label={"View "+vehicle.year+" "+vehicle.make+" "+vehicle.model}>
                      <span className="index-number">{String(index+1).padStart(2,"0")}</span>
                      {image?.url&&!failed?<img src={image.url} alt={image.altText??(vehicle.year+" "+vehicle.make+" "+vehicle.model)} loading={index<4?"eager":"lazy"} onError={()=>markImageFailed(vehicle.id)}/>:<div className="index-image-fallback">Y&amp;I / VEHICLE REGISTER</div>}
                      {vehicle.images?.length>1&&<span className="index-image-count">＋ {vehicle.images.length} IMAGES</span>}
                      <span className="index-image-arrow">↗</span>
                    </Link>
                    <div className="index-vehicle-info">
                      <div className="index-vehicle-heading"><p>{vehicle.year} <i>/</i> {vehicle.vehicleType}</p><h2>{vehicle.make} {vehicle.model}</h2>{vehicle.trim&&<span className="index-trim">{vehicle.trim}</span>}</div>
                      <div className="index-vehicle-price"><span>ASKING PRICE</span><strong>{formatPrice(vehicle.priceKobo)}</strong></div>
                      <div className="index-spec-row">
                        {vehicle.mileageKm!=null&&<span>{vehicle.mileageKm.toLocaleString("en-NG")} KM</span>}
                        {vehicle.transmission&&<span>{vehicle.transmission}</span>}
                        {vehicle.fuelType&&<span>{vehicle.fuelType}</span>}
                        <span>{vehicle.condition}</span>
                      </div>
                      <Link className="index-detail-link" href={detailHref}>VIEW VEHICLE DETAILS <span>→</span></Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="index-empty"><span>NO MATCHING ENTRIES</span><h2>{vehicles.length?"Adjust your search.":"The register is being updated."}</h2><p>{vehicles.length?"Change a filter or reset the register to view all available vehicles.":"New vehicles will appear here once published to the Autos inventory."}</p></div>
          )}
        </div>
      </section>
      <footer className="index-footer">
        <div><span>YOU &amp; I AUTOMOTIVE</span><h2>Make the next move<br/><em>with confidence.</em></h2></div>
        <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20need%20help%20finding%20a%20vehicle." target="_blank" rel="noreferrer">TALK TO OUR TEAM ↗</a>
        <Link href="/business/autos">RETURN TO AUTOS HOME</Link>
      </footer>
      <style jsx global>{`
        #autos-marketplace-gallery{background:#f5f5f2;color:#171918;min-height:100vh;font-family:Arial,Helvetica,sans-serif}
        #autos-marketplace-gallery *{box-sizing:border-box}
        #autos-marketplace-gallery .index-masthead{height:62px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 clamp(20px,5vw,76px);border-bottom:1px solid #d9dad5}
        #autos-marketplace-gallery .index-back{text-decoration:none;font-size:9px;letter-spacing:1.4px;color:#5b605d}
        #autos-marketplace-gallery .index-brand{font-size:13px;letter-spacing:3px;font-weight:800;white-space:nowrap}
        #autos-marketplace-gallery .index-brand span{font-weight:400;letter-spacing:1.5px;margin-left:5px}
        #autos-marketplace-gallery .index-issue{text-align:right;font-size:8px;letter-spacing:1.5px;color:#737874}
        #autos-marketplace-gallery .index-intro{padding:clamp(34px,5vw,68px) clamp(20px,7vw,104px) 39px;display:flex;justify-content:space-between;align-items:flex-end;gap:30px;border-bottom:1px solid #d9dad5}
        #autos-marketplace-gallery .index-kicker{margin:0 0 15px;font-size:9px;letter-spacing:2px;font-weight:700;color:#526b62}
        #autos-marketplace-gallery .index-kicker span{display:inline-block;margin-right:12px;color:#a3aaa5}
        #autos-marketplace-gallery .index-title-block h1{font-size:clamp(36px,6vw,76px);font-weight:500;letter-spacing:-3.5px;line-height:.98;margin:0;max-width:820px}
        #autos-marketplace-gallery .index-description{margin:15px 0 0;font-size:13px;color:#737874;line-height:1.6}
        #autos-marketplace-gallery .index-count-block{display:flex;align-items:flex-end;gap:12px;padding-bottom:4px;flex-shrink:0}
        #autos-marketplace-gallery .index-count-block strong{font-size:clamp(44px,6vw,74px);font-weight:300;letter-spacing:-4px;line-height:.8}
        #autos-marketplace-gallery .index-count-block span{font-size:8px;line-height:1.6;letter-spacing:1.6px;color:#737874}
        #autos-marketplace-gallery .index-workspace{display:grid;grid-template-columns:180px minmax(0,1fr);max-width:1600px;margin:0 auto;padding:0 clamp(20px,5vw,76px) 70px}
        #autos-marketplace-gallery .index-rail{display:flex;flex-direction:column;align-items:flex-start;padding:35px 26px 24px 0;border-right:1px solid #d9dad5;min-height:100%}
        #autos-marketplace-gallery .index-rail-label{font-size:8px;letter-spacing:1.6px;font-weight:700;color:#526b62;line-height:1.6}
        #autos-marketplace-gallery .index-rail-rule{width:28px;height:2px;background:#526b62;margin:19px 0}
        #autos-marketplace-gallery .index-rail-note{font-size:9px;line-height:2.2;letter-spacing:1.5px;color:#a0a6a1}
        #autos-marketplace-gallery .index-rail-contact{margin-top:auto;padding-top:36px;font-size:8px;letter-spacing:1px;text-decoration:none;color:#526b62}
        #autos-marketplace-gallery .index-main{min-width:0;padding:30px 0 0 32px}
        #autos-marketplace-gallery .index-controls{display:grid;grid-template-columns:minmax(190px,1.7fr) repeat(3,minmax(105px,1fr)) auto;align-items:end;gap:15px;padding:0 0 22px;border-bottom:1px solid #d9dad5}
        #autos-marketplace-gallery .index-search,#autos-marketplace-gallery .index-select{display:flex;flex-direction:column;gap:8px;min-width:0}
        #autos-marketplace-gallery .index-search span,#autos-marketplace-gallery .index-select span{font-size:8px;letter-spacing:1.5px;font-weight:700;color:#7d837e}
        #autos-marketplace-gallery .index-search input,#autos-marketplace-gallery .index-select select{width:100%;height:36px;padding:0 8px;border:0;border-bottom:1px solid #bfc4bf;border-radius:0;background:transparent;color:#171918;font-size:11px;outline-offset:2px}
        #autos-marketplace-gallery .index-search input::placeholder{color:#a0a6a1}
        #autos-marketplace-gallery .index-select select{cursor:pointer}
        #autos-marketplace-gallery .index-select select option{background:#fff;color:#171918}
        #autos-marketplace-gallery .index-search input:focus-visible,#autos-marketplace-gallery .index-select select:focus-visible{outline:1px solid #526b62}
        #autos-marketplace-gallery .index-reset{height:36px;padding:0 3px;border:0;background:transparent;color:#526b62;font-size:8px;font-weight:700;letter-spacing:1px;cursor:pointer;white-space:nowrap}
        #autos-marketplace-gallery .index-results-line{display:flex;justify-content:space-between;gap:15px;padding:18px 0 15px;font-size:8px;letter-spacing:1.5px;font-weight:700;color:#89908a}
        #autos-marketplace-gallery .index-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:38px 24px}
        #autos-marketplace-gallery .index-vehicle{min-width:0}
        #autos-marketplace-gallery .index-image{display:block;position:relative;aspect-ratio:16/10;background:#e7e8e4;overflow:hidden;text-decoration:none}
        #autos-marketplace-gallery .index-image img{width:100%;height:100%;display:block;object-fit:contain;transition:transform .4s ease}
        #autos-marketplace-gallery .index-vehicle:hover .index-image img{transform:scale(1.025)}
        #autos-marketplace-gallery .index-number{position:absolute;z-index:1;top:12px;left:13px;font-size:9px;letter-spacing:1.5px;color:#5f6963}
        #autos-marketplace-gallery .index-image-count{position:absolute;left:13px;bottom:12px;padding:6px 8px;background:rgba(245,245,242,.9);font-size:7px;letter-spacing:1.1px;color:#353b37}
        #autos-marketplace-gallery .index-image-arrow{position:absolute;right:13px;bottom:11px;width:27px;height:27px;display:grid;place-items:center;background:#526b62;color:white;font-size:15px}
        #autos-marketplace-gallery .index-image-fallback{width:100%;height:100%;display:grid;place-items:center;color:#737c75;font-size:10px;letter-spacing:2px}
        #autos-marketplace-gallery .index-vehicle-info{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 12px;padding-top:13px}
        #autos-marketplace-gallery .index-vehicle-heading p{font-size:8px;letter-spacing:1.2px;color:#818983;margin:0 0 6px;text-transform:uppercase}
        #autos-marketplace-gallery .index-vehicle-heading p i{font-style:normal;color:#526b62;padding:0 4px}
        #autos-marketplace-gallery .index-vehicle-heading h2{font-size:clamp(15px,1.5vw,20px);font-weight:600;letter-spacing:-.4px;line-height:1.15;margin:0;color:#171918}
        #autos-marketplace-gallery .index-trim{display:block;margin-top:5px;font-size:10px;color:#838983}
        #autos-marketplace-gallery .index-vehicle-price{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:5px}
        #autos-marketplace-gallery .index-vehicle-price span{font-size:7px;letter-spacing:1.2px;color:#8b928c}
        #autos-marketplace-gallery .index-vehicle-price strong{font-size:clamp(12px,1.2vw,16px);font-weight:600;white-space:nowrap}
        #autos-marketplace-gallery .index-spec-row{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:7px 13px;padding:10px 0;border-top:1px solid #d9dad5;border-bottom:1px solid #d9dad5;color:#777f79;font-size:8px;letter-spacing:.7px;text-transform:uppercase}
        #autos-marketplace-gallery .index-detail-link{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;padding-top:2px;text-decoration:none;color:#526b62;font-size:8px;font-weight:700;letter-spacing:1.2px}
        #autos-marketplace-gallery .index-detail-link span{font-size:17px;transition:transform .2s}
        #autos-marketplace-gallery .index-detail-link:hover span{transform:translateX(4px)}
        #autos-marketplace-gallery .index-skeleton{min-width:0}
        #autos-marketplace-gallery .index-skeleton div{aspect-ratio:16/10;background:linear-gradient(100deg,#e5e7e2 20%,#f0f1ed 40%,#e5e7e2 60%);background-size:200% 100%;animation:index-shimmer 1.4s infinite}
        #autos-marketplace-gallery .index-skeleton span{display:block;height:8px;width:60%;margin-top:14px;background:#e0e3de}
        #autos-marketplace-gallery .index-skeleton span+span{width:35%;margin-top:8px}
        @keyframes index-shimmer{to{background-position:-200% 0}}
        #autos-marketplace-gallery .index-empty{padding:70px 10px;color:#171918}
        #autos-marketplace-gallery .index-empty>span{font-size:8px;letter-spacing:2px;color:#526b62;font-weight:700}
        #autos-marketplace-gallery .index-empty h2{font-size:27px;font-weight:500;letter-spacing:-1px;margin:13px 0 7px}
        #autos-marketplace-gallery .index-empty p{font-size:12px;color:#777f79;line-height:1.7}
        #autos-marketplace-gallery .index-footer{display:grid;grid-template-columns:1fr auto;align-items:end;gap:25px;padding:42px clamp(20px,7vw,104px);background:#202a26;color:#f4f5f1}
        #autos-marketplace-gallery .index-footer>div>span{font-size:8px;letter-spacing:2px;color:#aab9b0}
        #autos-marketplace-gallery .index-footer h2{font-size:clamp(27px,4vw,46px);line-height:1.05;letter-spacing:-1.5px;font-weight:500;margin:12px 0 0}
        #autos-marketplace-gallery .index-footer h2 em{font-family:Georgia,serif;font-weight:400}
        #autos-marketplace-gallery .index-footer>a:nth-of-type(1){padding:14px 18px;border:1px solid #8ea397;text-decoration:none;font-size:8px;letter-spacing:1.3px;color:#f4f5f1}
        #autos-marketplace-gallery .index-footer>a:nth-of-type(2){grid-column:1/-1;border-top:1px solid #53625b;padding-top:15px;text-decoration:none;font-size:8px;letter-spacing:1.4px;color:#c1cbc4}
        @media(max-width:900px){
          #autos-marketplace-gallery .index-workspace{grid-template-columns:125px minmax(0,1fr);padding-left:20px;padding-right:20px}
          #autos-marketplace-gallery .index-main{padding-left:22px}
          #autos-marketplace-gallery .index-controls{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
          #autos-marketplace-gallery .index-search{grid-column:1/-1}
          #autos-marketplace-gallery .index-reset{justify-self:start}
        }
        @media(max-width:600px){
          #autos-marketplace-gallery .index-masthead{height:54px;grid-template-columns:1fr auto;padding:0 16px}
          #autos-marketplace-gallery .index-brand{font-size:10px;letter-spacing:2px}
          #autos-marketplace-gallery .index-issue{display:none}
          #autos-marketplace-gallery .index-intro{padding:31px 18px 25px;gap:12px}
          #autos-marketplace-gallery .index-title-block h1{font-size:clamp(34px,9vw,48px);letter-spacing:-2px}
          #autos-marketplace-gallery .index-description{font-size:11px;max-width:260px}
          #autos-marketplace-gallery .index-count-block{gap:7px}
          #autos-marketplace-gallery .index-count-block strong{font-size:43px}
          #autos-marketplace-gallery .index-count-block span{font-size:6px;letter-spacing:1px}
          #autos-marketplace-gallery .index-workspace{display:block;padding:0 15px 45px}
          #autos-marketplace-gallery .index-rail{display:none}
          #autos-marketplace-gallery .index-main{padding:22px 0 0}
          #autos-marketplace-gallery .index-controls{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding-bottom:16px}
          #autos-marketplace-gallery .index-search{grid-column:1/-1}
          #autos-marketplace-gallery .index-search input,#autos-marketplace-gallery .index-select select{font-size:10px}
          #autos-marketplace-gallery .index-reset{font-size:7px}
          #autos-marketplace-gallery .index-results-line{font-size:7px;letter-spacing:1px;padding:14px 0 12px}
          #autos-marketplace-gallery .index-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:27px 12px}
          #autos-marketplace-gallery .index-image{aspect-ratio:4/3}
          #autos-marketplace-gallery .index-number{top:8px;left:8px;font-size:8px}
          #autos-marketplace-gallery .index-image-count{left:7px;bottom:7px;font-size:6px;padding:5px}
          #autos-marketplace-gallery .index-image-arrow{right:7px;bottom:7px;width:23px;height:23px;font-size:13px}
          #autos-marketplace-gallery .index-vehicle-info{grid-template-columns:minmax(0,1fr);gap:7px;padding-top:9px}
          #autos-marketplace-gallery .index-vehicle-heading p{font-size:7px;letter-spacing:.7px;margin-bottom:5px}
          #autos-marketplace-gallery .index-vehicle-heading h2{font-size:13px;letter-spacing:-.2px}
          #autos-marketplace-gallery .index-trim{font-size:9px}
          #autos-marketplace-gallery .index-vehicle-price{align-items:flex-start;text-align:left;gap:3px}
          #autos-marketplace-gallery .index-vehicle-price span{font-size:6px}
          #autos-marketplace-gallery .index-vehicle-price strong{font-size:12px}
          #autos-marketplace-gallery .index-spec-row{gap:5px 8px;padding:8px 0;font-size:7px;letter-spacing:.3px}
          #autos-marketplace-gallery .index-detail-link{font-size:7px;letter-spacing:.7px}
          #autos-marketplace-gallery .index-footer{grid-template-columns:1fr;padding:32px 18px;gap:20px}
          #autos-marketplace-gallery .index-footer h2{font-size:32px}
          #autos-marketplace-gallery .index-footer>a:nth-of-type(1){justify-self:start}
          #autos-marketplace-gallery .index-footer>a:nth-of-type(2){grid-column:1}
        }
      `}</style>
    </main>
  );
}
