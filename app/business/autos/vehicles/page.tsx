"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Vehicle = {
  id: string; make: string; model: string; year: number; vehicleType: string;
  condition: string; bodyType?: string | null; priceKobo: string; trim?: string | null; mileageKm?: number | null;
  transmission?: string | null; fuelType?: string | null;
  images: { url: string; altText: string | null }[];
};
function formatPrice(value: string) {
  const amount = Number(value) / 100;
  return Number.isFinite(amount) ? "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 }) : "Contact for price";
}
function facet(value: string) { return value.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, ""); }
function titleCaseLabel(value: string) {
  return value.trim().replace(/[_-]+/g, " ").toLocaleLowerCase().split(" ").filter(Boolean).map(word => word.charAt(0).toLocaleUpperCase() + word.slice(1)).join(" ");
}
function conditionLabel(value: string) {
  const key = value.trim().toLocaleUpperCase().replaceAll(" ", "_").replaceAll("-", "_");
  const labels: Record<string, string> = {
    BRAND_NEW: "Brand New",
    FOREIGN_USED: "Foreign Used",\n    FAIRLY_USED: "Foreign Used",
    NIGERIAN_USED: "Nigerian Used",
  };
  return labels[key] ?? titleCaseLabel(value);
}
function bodyTypeLabel(value: string) {
  const key = facet(value);
  const labels: Record<string, string> = {
    car: "Passenger Car",
    suv: "Sport Utility Vehicle (SUV)",
    truck: "Pickup Truck",
    pickup: "Pickup Truck",
    van: "Passenger Van",
    minivan: "Minivan",
    coupe: "Coupe",
    sedan: "Sedan",
    convertible: "Convertible",
    hatchback: "Hatchback",
    wagon: "Wagon / Estate",
    crossover: "Crossover",
    sports: "Sports Car",
  };
  return labels[key] ?? titleCaseLabel(value);
}

export default function AutosVehicleGalleryPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [make, setMake] = useState("All makes");
  const [bodyType, setBodyType] = useState("All body types");
  const [year, setYear] = useState("All years");
  const [conditionFilter, setConditionFilter] = useState("");

  const allCatalogueMakes = [
    "AVATR", "Audi", "Bentley", "BMW", "Bugatti", "Ferrari", "Honda",
    "Hyundai", "Jetour", "Kia", "Lamborghini", "Lexus", "Mercedes-Benz",
    "Mitsubishi", "Nissan", "Porsche", "Range Rover", "Rolls-Royce", "Toyota",
  ];
  const makes = useMemo(() => ["All makes", ...allCatalogueMakes], []);
  const bodyTypes = [
    "All body types", "Sedan", "SUV", "Coupe", "Convertible", "Hatchback",
    "Wagon", "Crossover", "Pickup Truck", "Van", "Minivan", "Sports Car", "Other",
  ];
  // Keep the year selector catalogue-wide so future and preorder model years are selectable.
  const years = ["All years", ...Array.from({ length: 2035 - 1990 + 1 }, (_, i) => String(2035 - i))];
  const conditions = [
    { value: "BRAND_NEW", label: "Brand New" },
    { value: "PRE_ORDER", label: "Pre-order" },
    { value: "FOREIGN_USED", label: "Foreign Used" },
    { value: "NIGERIAN_USED", label: "Nigerian Used" },
  ];

  useEffect(() => {
    let active = true;
    fetch("/api/vehicles?business=autos", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("Inventory unavailable"); return response.json(); })
      .then(data => { if (active) setVehicles(data.vehicles ?? []); })
      .catch(() => { if (active) setVehicles([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const advanceVehicleImage = (id: string) => setImageIndexes(current => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
  const filtered = useMemo(() => vehicles.filter(vehicle => {
    const q = search.trim().toLocaleLowerCase();
    const matchesSearch = !q || [vehicle.make, vehicle.model, vehicle.trim ?? "", vehicle.bodyType ?? "", vehicle.vehicleType, String(vehicle.year)].join(" ").toLocaleLowerCase().includes(q);
    const matchesMake = make === "All makes" || facet(vehicle.make) === facet(make);
    const bodyAliases: Record<string, string[]> = {
      sedan: ["sedan"], suv: ["suv", "sport utility vehicle"], coupe: ["coupe"],
      convertible: ["convertible"], hatchback: ["hatchback"], wagon: ["wagon", "estate"],
      crossover: ["crossover"], pickuptruck: ["pickup", "truck", "pickup truck"],
      van: ["van"], minivan: ["minivan"], sportscar: ["sports", "sports car"],
      other: ["other"],
    };
    const selectedBody = facet(bodyType);
    const matchesBody = bodyType === "All body types" ||
      (bodyAliases[selectedBody] ?? [selectedBody]).some(alias => facet(vehicle.bodyType ?? vehicle.vehicleType) === facet(alias));
    const matchesYear = year === "All years" || String(vehicle.year) === year;
    const requested = conditionFilter.toLocaleLowerCase().replace(/[^a-z]/g, "");
    const actual = vehicle.condition.toLocaleLowerCase().replace(/[^a-z]/g, "");
    const matchesCondition = !requested || actual === requested ||
      (requested === "brandnew" && actual.includes("brandnew")) ||
      (requested === "preorder" && actual.includes("preorder")) ||\n      (requested === "foreignused" && actual === "fairlyused");
    return matchesSearch && matchesMake && matchesBody && matchesYear && matchesCondition;
  }), [vehicles, search, make, bodyType, year, conditionFilter]);
  const resetFilters = () => { setSearch(""); setMake("All makes"); setBodyType("All body types"); setYear("All years"); setConditionFilter(""); };
  const heading = conditionFilter.toLowerCase().replace(/_/g, "") === "brandnew" ? "New arrivals" : conditionFilter.toLowerCase() === "used" ? "Pre-owned vehicles" : "The vehicle collection";

  return (
    <main id="autos-showroom">
      <header className="showroom-header">
        <Link href="/business/autos" className="back-link"><span>←</span> YOU &amp; I AUTOS</Link>
        <Link href="/business/autos" className="showroom-wordmark">YOU &amp; I <i>AUTOMOTIVE</i></Link>
        <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20need%20help%20finding%20a%20vehicle." target="_blank" rel="noreferrer" className="header-contact">PERSONAL ASSISTANCE ↗</a>
      </header>
      <section className="showroom-intro">
        <div><p className="eyebrow"><span /> THE YOU &amp; I COLLECTION</p><h1>{heading}</h1><p className="intro-copy">Exceptional vehicles. Carefully selected. Ready for their next owner.</p></div>
        <div className="inventory-total"><strong>{loading ? "—" : String(filtered.length).padStart(2, "0")}</strong><span>VEHICLES<br/>AVAILABLE</span></div>
      </section>
      <section className="inventory-section" id="amg-inventory">
        <div className="filter-heading"><div><span className="section-index">01</span><span>EXPLORE INVENTORY</span></div><span className="result-count">{loading ? "LOADING COLLECTION" : String(filtered.length) + " VEHICLES"}</span></div>
        <div className="filter-bar">
          <label className="search-field"><span>SEARCH VEHICLES</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Make, model or keyword" aria-label="Search vehicles"/></label>
          <label className="filter-field"><span>MAKE</span><select value={make} onChange={e => setMake(e.target.value)} aria-label="Filter by make">{makes.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
          <label className="filter-field"><span>BODY TYPE</span><select value={bodyType} onChange={e => setBodyType(e.target.value)} aria-label="Filter by body type">{bodyTypes.map(v => <option key={v} value={v}>{v === "All body types" ? v : bodyTypeLabel(v)}</option>)}</select></label>
          <label className="filter-field"><span>YEAR</span><select value={year} onChange={e => setYear(e.target.value)} aria-label="Filter by year">{years.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
          <label className="filter-field"><span>CONDITION</span><select value={conditionFilter} onChange={e => setConditionFilter(e.target.value)} aria-label="Filter by condition"><option value="">All conditions</option>{conditions.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}</select></label>
          <button type="button" className="reset-button" onClick={resetFilters}>CLEAR ALL <span>↺</span></button>
        </div>
        {loading ? (
          <div className="vehicle-grid" aria-label="Loading vehicles">{Array.from({length:4}).map((_,i)=><div className="vehicle-skeleton" key={i}><div/><span/><span/></div>)}</div>
        ) : filtered.length ? (
          <div className="vehicle-grid">{filtered.map((vehicle,index) => {
            const imageIndex = imageIndexes[vehicle.id] ?? 0; const image = vehicle.images?.[imageIndex];
            const detailHref = "/business/autos/vehicles/" + encodeURIComponent(vehicle.id);
            return (
              <article className="vehicle-entry" key={vehicle.id}>
                <Link className="vehicle-photo" href={detailHref} aria-label={"View " + vehicle.year + " " + vehicle.make + " " + vehicle.model}>
                  {image?.url ? <img src={image.url} alt={image.altText ?? (vehicle.year + " " + vehicle.make + " " + vehicle.model)} loading={index < 4 ? "eager" : "lazy"} onError={() => advanceVehicleImage(vehicle.id)}/> : <div className="photo-placeholder">YOU &amp; I AUTOS</div>}
                  <span className="photo-index">{String(index+1).padStart(2,"0")} <i>/</i> {String(filtered.length).padStart(2,"0")}</span>
                  {vehicle.images?.length > 1 && <span className="photo-count">{vehicle.images.length} PHOTOGRAPHS</span>}
                  <span className="photo-open">VIEW <b>↗</b></span>
                </Link>
                <div className="vehicle-details">
                  <div className="vehicle-title"><p>{vehicle.year} <span>•</span> {vehicle.bodyType || bodyTypeLabel(vehicle.vehicleType)}</p><h2>{vehicle.make} {vehicle.model}</h2>{vehicle.trim && <small>{vehicle.trim}</small>}</div>
                  <div className="vehicle-price"><span>PRICE</span><strong>{formatPrice(vehicle.priceKobo)}</strong></div>
                  <div className="vehicle-specs">{vehicle.condition && <span>{conditionLabel(vehicle.condition)}</span>}{vehicle.mileageKm != null && <span>{vehicle.mileageKm.toLocaleString("en-NG")} KM</span>}{vehicle.transmission && <span>{vehicle.transmission}</span>}{vehicle.fuelType && <span>{vehicle.fuelType}</span>}</div>
                  <Link href={detailHref} className="vehicle-more">EXPLORE THIS VEHICLE <span>↗</span></Link>
                </div>
              </article>
            );
          })}</div>
        ) : (
          <div className="empty-state"><span>NO VEHICLES FOUND</span><h2>{vehicles.length ? "Try another search." : "Our collection is being updated."}</h2><p>{vehicles.length ? "Adjust your filters or clear them to see the full collection." : "New listings will appear here as soon as they are published."}</p></div>
        )}
      </section>
      <footer className="showroom-footer">
        <div><span>YOU &amp; I AUTOS</span><h2>Find the vehicle<br/><em>that moves you.</em></h2></div>
        <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20need%20help%20finding%20a%20vehicle." target="_blank" rel="noreferrer">SPEAK WITH OUR TEAM <b>↗</b></a>
        <Link href="/business/autos">BACK TO AUTOS HOME</Link>
      </footer>
      <style jsx global>{`
        #autos-showroom{min-height:100vh;background:#fff;color:#171918;font-family:"Avenir Next","Montserrat","Helvetica Neue",sans-serif}
        #autos-showroom *{box-sizing:border-box}
        #autos-showroom a{text-decoration:none}
        #autos-showroom .showroom-header{height:68px;padding:0 clamp(20px,5.5vw,84px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;border-bottom:1px solid #e5e5e2}
        #autos-showroom .back-link{font-size:11px;letter-spacing:1.5px;color:#666d68;font-weight:600}
        #autos-showroom .back-link span{font-size:15px;margin-right:8px;color:#a17b48}
        #autos-showroom .showroom-wordmark{font-size:15px;letter-spacing:3px;font-weight:800;color:#171918;white-space:nowrap}
        #autos-showroom .showroom-wordmark i{font-style:normal;font-weight:400;letter-spacing:1.5px;margin-left:5px}
        #autos-showroom .header-contact{justify-self:end;font-size:10px;letter-spacing:1.5px;color:#8a6b43;font-weight:700}
        #autos-showroom .showroom-intro{padding:clamp(34px,5vw,64px) clamp(20px,8vw,120px) 38px;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;border-bottom:1px solid #e5e5e2}
        #autos-showroom .eyebrow{display:flex;align-items:center;gap:10px;margin:0 0 15px;color:#947448;font-size:10px;font-weight:700;letter-spacing:2px}
        #autos-showroom .eyebrow span{width:22px;height:1px;background:#a17b48}
        #autos-showroom .showroom-intro h1{font-family:"Didot","Bodoni 72","Baskerville",serif;font-size:clamp(46px,5.8vw,76px);font-weight:400;letter-spacing:-1.8px;line-height:1.02;margin:0}
        #autos-showroom .intro-copy{margin:13px 0 0;color:#777d78;font-size:15px;line-height:1.7}
        #autos-showroom .inventory-total{display:flex;align-items:flex-end;gap:10px;flex-shrink:0;padding-bottom:3px}
        #autos-showroom .inventory-total strong{font-size:49px;line-height:.8;font-weight:300;letter-spacing:-3px}
        #autos-showroom .inventory-total span{font-size:10px;line-height:1.6;letter-spacing:1.3px;color:#777d78}
        #autos-showroom .inventory-section{max-width:1600px;margin:0 auto;padding:0 clamp(20px,5.5vw,84px) 76px}
        #autos-showroom .filter-heading{display:flex;align-items:center;justify-content:space-between;padding:26px 0 15px;color:#303632;font-size:10px;font-weight:700;letter-spacing:1.55px}
        #autos-showroom .filter-heading>div{display:flex;align-items:center;gap:11px}
        #autos-showroom .section-index{color:#a17b48;font-family:Georgia,serif;font-size:16px;font-weight:400}
        #autos-showroom .result-count{color:#858b86;font-weight:500}
        #autos-showroom .filter-bar{display:grid;grid-template-columns:minmax(190px,1.7fr) repeat(4,minmax(105px,1fr)) auto;gap:0;border-top:1px solid #dcded9;border-bottom:1px solid #dcded9;margin-bottom:27px}
        #autos-showroom .search-field,#autos-showroom .filter-field{display:flex;flex-direction:column;justify-content:center;gap:7px;min-width:0;padding:12px 15px;border-right:1px solid #e8e9e6}
        #autos-showroom .search-field{padding-left:0}
        #autos-showroom .search-field>span,#autos-showroom .filter-field>span{font-size:9px;letter-spacing:1.35px;color:#898f8a;font-weight:700}
        #autos-showroom .search-field input,#autos-showroom .filter-field select{width:100%;height:22px;border:0;border-radius:0;padding:0;background:transparent;color:#242a26;font-size:13px;outline-offset:3px;min-width:0}
        #autos-showroom .search-field input::placeholder{color:#a3a8a3}
        #autos-showroom .filter-field select{cursor:pointer}
        #autos-showroom .filter-field select option{background:#fff;color:#171918}
        #autos-showroom .search-field input:focus-visible,#autos-showroom .filter-field select:focus-visible{outline:1px solid #a17b48}
        #autos-showroom .reset-button{border:0;background:transparent;padding:0 0 0 15px;color:#947448;font-size:9px;letter-spacing:1px;font-weight:700;cursor:pointer;white-space:nowrap}
        #autos-showroom .reset-button span{font-size:14px;margin-left:4px}
        #autos-showroom .vehicle-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:34px}
        #autos-showroom .vehicle-entry{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(280px,.85fr);align-items:stretch;min-width:0;background:#171916;border:1px solid #343832;color:#f7f5ef;overflow:hidden}
        #autos-showroom .vehicle-photo{aspect-ratio:1.7;background:#10120f;min-height:280px}
        #autos-showroom .vehicle-photo img{object-fit:contain;padding:16px}
        #autos-showroom .photo-index{color:#d5c6ad}
        #autos-showroom .photo-count{background:rgba(24,27,23,.88);color:#e7dfd1}
        #autos-showroom .photo-open{color:#e6d9c6}
        #autos-showroom .photo-open b{background:#a98a65;color:#fff}
        #autos-showroom .vehicle-details{display:flex;flex-direction:column;justify-content:center;gap:16px;padding:clamp(22px,4vw,48px);background:linear-gradient(145deg,#20231e,#151713)}
        #autos-showroom .vehicle-title p{color:#c3ad8d}
        #autos-showroom .vehicle-title h2{color:#f8f5ed;font-family:"Didot","Bodoni 72","Baskerville",serif;font-size:clamp(25px,3vw,39px);font-weight:400;letter-spacing:-.4px;line-height:1.12}
        #autos-showroom .vehicle-title small{color:#b8b9b1;font-size:12px}
        #autos-showroom .vehicle-price{align-items:flex-start;padding:15px 0;border-top:1px solid #45483f;border-bottom:1px solid #45483f}
        #autos-showroom .vehicle-price span{color:#c3ad8d;letter-spacing:1.5px}
        #autos-showroom .vehicle-price strong{color:#fff;font-size:clamp(20px,2vw,27px)}
        #autos-showroom .vehicle-specs{border-color:#45483f;color:#d0d0c8;font-size:10px;padding:13px 0}
        #autos-showroom .vehicle-more{color:#d5b58d;padding-top:4px}
        #autos-showroom .vehicle-photo:hover img{transform:scale(1.02)}
        #autos-showroom .vehicle-skeleton div{aspect-ratio:1.7}
        #autos-showroom .vehicle-entry{min-width:0}
        #autos-showroom .vehicle-photo{display:block;position:relative;overflow:hidden;aspect-ratio:1.48;background:#f1f2f0}
        #autos-showroom .vehicle-photo img{display:block;width:100%;height:100%;object-fit:contain;transition:transform .45s ease}
        #autos-showroom .vehicle-entry:hover .vehicle-photo img{transform:scale(1.025)}
        #autos-showroom .photo-index{position:absolute;top:13px;left:14px;color:#606862;font-size:8px;letter-spacing:1.3px}
        #autos-showroom .photo-index i{font-style:normal;color:#b1b6b1;padding:0 4px}
        #autos-showroom .photo-count{position:absolute;left:14px;bottom:13px;background:rgba(255,255,255,.9);padding:6px 8px;color:#505852;font-size:7px;letter-spacing:1px}
        #autos-showroom .photo-open{position:absolute;right:14px;bottom:13px;color:#555e58;font-size:7px;letter-spacing:1.1px;display:flex;align-items:center;gap:8px}
        #autos-showroom .photo-open b{width:26px;height:26px;display:grid;place-items:center;background:#202722;color:white;font-size:16px;font-weight:400}
        #autos-showroom .photo-placeholder{width:100%;height:100%;display:grid;place-items:center;color:#9aa19b;font-size:9px;letter-spacing:2px}
        #autos-showroom .vehicle-details{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px 14px;padding-top:14px}
        #autos-showroom .vehicle-title p{margin:0 0 6px;color:#d5c7b1;font-size:10px;letter-spacing:1.1px;text-transform:uppercase}
        #autos-showroom .vehicle-title p span{color:#a17b48;padding:0 3px}
        #autos-showroom .vehicle-title h2{margin:0;color:#fff;font-size:clamp(19px,1.9vw,24px);font-weight:600;letter-spacing:-.45px;line-height:1.15}
        #autos-showroom .vehicle-title small{display:block;margin-top:5px;color:#d0d1ca;font-size:10px}
        #autos-showroom .vehicle-price{display:flex;flex-direction:column;align-items:flex-end;gap:5px;padding-top:2px}
        #autos-showroom .vehicle-price span{font-size:9px;letter-spacing:1.2px;color:#d5c7b1}
        #autos-showroom .vehicle-price strong{font-size:clamp(20px,1.8vw,25px);font-weight:700;color:#fff;white-space:nowrap}
        #autos-showroom .vehicle-specs{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:7px 15px;padding:11px 0;border-top:1px solid #555a50;border-bottom:1px solid #555a50;color:#e0e0d9;font-size:10px;letter-spacing:.7px;text-transform:uppercase}
        #autos-showroom .vehicle-more{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;color:#e0bd91;font-size:10px;font-weight:700;letter-spacing:1.2px;padding-top:1px}
        #autos-showroom .vehicle-more span{font-size:15px;transition:transform .2s}
        #autos-showroom .vehicle-more:hover span{transform:translate(3px,-2px)}
        #autos-showroom .vehicle-skeleton{min-width:0}
        #autos-showroom .vehicle-skeleton div{aspect-ratio:1.48;background:linear-gradient(100deg,#eff0ed 20%,#f7f8f6 40%,#eff0ed 60%);background-size:200% 100%;animation:showroom-shimmer 1.4s infinite}
        #autos-showroom .vehicle-skeleton span{display:block;width:54%;height:8px;background:#eceeeb;margin-top:14px}
        #autos-showroom .vehicle-skeleton span+span{width:30%;margin-top:8px}
        @keyframes showroom-shimmer{to{background-position:-200% 0}}
        #autos-showroom .empty-state{padding:72px 0 85px}
        #autos-showroom .empty-state>span{color:#a17b48;font-size:10px;letter-spacing:1.7px;font-weight:700}
        #autos-showroom .empty-state h2{font-family:Georgia,serif;font-size:30px;font-weight:400;margin:12px 0 7px}
        #autos-showroom .empty-state p{font-size:14px;color:#7b827c}
        #autos-showroom .showroom-footer{display:grid;grid-template-columns:1fr auto;align-items:end;gap:24px;padding:42px clamp(20px,8vw,120px);background:#202722;color:#fff}
        #autos-showroom .showroom-footer>div>span{font-size:10px;letter-spacing:2px;color:#c1ad91}
        #autos-showroom .showroom-footer h2{font-family:Georgia,serif;font-size:clamp(28px,4vw,43px);font-weight:400;line-height:1.04;letter-spacing:-.8px;margin:11px 0 0}
        #autos-showroom .showroom-footer h2 em{color:#c9b18f;font-weight:400}
        #autos-showroom .showroom-footer>a:nth-of-type(1){border:1px solid #a58b68;padding:14px 17px;color:#fff;font-size:10px;letter-spacing:1.1px}
        #autos-showroom .showroom-footer>a:nth-of-type(1) b{margin-left:18px;font-size:16px;font-weight:400}
        #autos-showroom .showroom-footer>a:nth-of-type(2){grid-column:1/-1;border-top:1px solid #48524b;padding-top:14px;color:#c7cec8;font-size:10px;letter-spacing:1.2px}
        @media(max-width:900px){
          #autos-showroom .filter-bar{grid-template-columns:repeat(4,minmax(0,1fr))}
          #autos-showroom .search-field{grid-column:1/-1;border-right:0;border-bottom:1px solid #e8e9e6;padding:12px 0}
          #autos-showroom .filter-field{padding:11px 9px}
          #autos-showroom .filter-field:nth-of-type(2){padding-left:0}
          #autos-showroom .reset-button{padding-left:8px}
        }
        @media(max-width:600px){
          #autos-showroom .showroom-header{height:56px;padding:0 14px;grid-template-columns:1fr auto}
          #autos-showroom .back-link{font-size:10px;letter-spacing:.7px}
          #autos-showroom .back-link span{margin-right:4px}
          #autos-showroom .showroom-wordmark{font-size:11px;letter-spacing:1.2px}
          #autos-showroom .showroom-wordmark i{font-size:9px;letter-spacing:.5px;margin-left:2px}
          #autos-showroom .header-contact{display:none}
          #autos-showroom .showroom-intro{padding:30px 17px 24px;gap:10px}
          #autos-showroom .eyebrow{font-size:10px;letter-spacing:1px;margin-bottom:12px}
          #autos-showroom .showroom-intro h1{font-size:clamp(36px,9vw,48px);letter-spacing:-1.2px}
          #autos-showroom .intro-copy{font-size:13px;max-width:250px;margin-top:9px}
          #autos-showroom .inventory-total{gap:6px}
          #autos-showroom .inventory-total strong{font-size:37px}
          #autos-showroom .inventory-total span{font-size:9px;letter-spacing:.5px}
          #autos-showroom .inventory-section{padding:0 13px 45px}
          #autos-showroom .filter-heading{padding:20px 0 12px;font-size:11px;letter-spacing:.8px}
          #autos-showroom .filter-bar{grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:19px}
          #autos-showroom .search-field{padding:10px 0}
          #autos-showroom .search-field>span,#autos-showroom .filter-field>span{font-size:11px;letter-spacing:.5px}
          #autos-showroom .search-field input,#autos-showroom .filter-field select{font-size:14px}
          #autos-showroom .filter-field{padding:9px 5px}
          #autos-showroom .filter-field:nth-of-type(2){padding-left:0}
          #autos-showroom .reset-button{grid-column:1/-1;justify-self:end;padding:8px 0 0;font-size:10px}
          #autos-showroom .vehicle-grid{grid-template-columns:minmax(0,1fr);gap:22px}
          #autos-showroom .vehicle-entry{grid-template-columns:minmax(0,1fr)}
          #autos-showroom .vehicle-photo{aspect-ratio:1.35;min-height:0}
          #autos-showroom .vehicle-photo img{padding:10px}
          #autos-showroom .vehicle-details{padding:20px 18px;gap:13px}
          #autos-showroom .vehicle-title h2{font-size:27px}
          #autos-showroom .vehicle-price{padding:11px 0}
          #autos-showroom .vehicle-price strong{font-size:21px}
          #autos-showroom .photo-index{top:8px;left:8px;font-size:10px;letter-spacing:.5px}
          #autos-showroom .photo-count{left:7px;bottom:7px;padding:5px 6px;font-size:10px;letter-spacing:.3px}
          #autos-showroom .photo-open{right:7px;bottom:7px;font-size:10px;gap:5px}
          #autos-showroom .photo-open b{width:22px;height:22px;font-size:13px}
          #autos-showroom .vehicle-details{grid-template-columns:minmax(0,1fr);gap:6px;padding-top:8px}
          #autos-showroom .vehicle-title p{font-size:10px;letter-spacing:.4px;margin-bottom:5px}
          #autos-showroom .vehicle-title h2{font-size:17px;letter-spacing:-.25px;line-height:1.2}
          #autos-showroom .vehicle-title small{font-size:11px;margin-top:4px}
          #autos-showroom .vehicle-price{align-items:flex-start;gap:3px;padding-top:0}
          #autos-showroom .vehicle-price span{font-size:11px;color:#d5c7b1}
          #autos-showroom .vehicle-price strong{font-size:20px}
          #autos-showroom .vehicle-specs{gap:6px 8px;padding:8px 0;font-size:10px;letter-spacing:.2px;color:#e0e0d9;border-color:#555a50}
          #autos-showroom .vehicle-more{font-size:10px;letter-spacing:.5px}
          #autos-showroom .vehicle-more span{font-size:12px}
          #autos-showroom .showroom-footer{grid-template-columns:1fr;padding:30px 17px;gap:18px}
          #autos-showroom .showroom-footer h2{font-size:31px}
          #autos-showroom .showroom-footer>a:nth-of-type(1){justify-self:start}
          #autos-showroom .showroom-footer>a:nth-of-type(2){grid-column:1}
        }

        /* Mobile inventory filters: distinct, evenly aligned controls */
        @media(max-width:600px){
          #autos-showroom .filter-bar{
            display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);
            align-items:stretch;border-top:1px solid #d9ddd8;border-left:1px solid #d9ddd8;
            border-bottom:0;margin-bottom:20px;
          }
          #autos-showroom .search-field{
            grid-column:1/-1;min-height:78px;padding:13px 12px;
            border-right:1px solid #d9ddd8;border-bottom:1px solid #d9ddd8;background:#fafbf9;
          }
          #autos-showroom .filter-field,#autos-showroom .filter-field:nth-of-type(2){
            display:flex;flex-direction:column;justify-content:center;align-items:stretch;
            gap:9px;min-height:82px;padding:13px 11px;
            border-right:1px solid #d9ddd8;border-bottom:1px solid #d9ddd8;background:#fff;
          }
          #autos-showroom .filter-field>span{
            display:block;color:#747c75;font-size:10px;line-height:1.2;
            font-weight:700;letter-spacing:1.1px;
          }
          #autos-showroom .filter-field select{
            display:block;width:100%;min-width:0;height:25px;padding:0 20px 0 0;margin:0;
            color:#202722;background-color:transparent;font-size:14px;line-height:1.3;
            border:0;border-radius:0;appearance:auto;
          }
          #autos-showroom .reset-button{
            grid-column:1/-1;justify-self:end;min-height:42px;padding:10px 12px;
            border-right:1px solid #d9ddd8;border-bottom:1px solid #d9ddd8;
            background:#fafbf9;font-size:10px;
          }
        }
      `}</style>
    </main>
  );
}
