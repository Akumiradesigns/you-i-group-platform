"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Vehicle = {
  id: string; make: string; model: string; year: number; trim?: string | null;
  vehicleType?: string; mileageKm?: number | null; condition: string; priceKobo: string;
  fuelType?: string | null; transmission?: string | null; images: { url: string; altText?: string | null }[];
};

type Props = { mode?: "home" | "new" | "used" };

const PHONE = "2349162534308";
const LOCATION = "Federal Housing Estate, opposite Asaba International Airport, Asaba, Delta State, Nigeria";
const money = (value: string) => "₦" + (Number(value) / 100).toLocaleString("en-NG");
const isUsed = (v: Vehicle) => /used|pre.?owned|foreign.?used|tokunbo/i.test(v.condition);

export default function AutosExperience({ mode = "home" }: Props) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [video, setVideo] = useState("");
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState("");
  const [query, setQuery] = useState("");
  const [make, setMake] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    fetch("/api/vehicles?business=autos", { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("Inventory unavailable"); return r.json(); })
      .then(data => { if (live) setVehicles(data.vehicles ?? []); })
      .catch(() => { if (live) setVehicles([]); })
      .finally(() => { if (live) setLoading(false); });
    fetch("/api/autos-showcase", { cache: "no-store" })
      .then(r => r.json()).then(data => { if (live) setVideo(data.url ?? ""); }).catch(() => {});
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (mode !== "home") return;
    const timer = window.setInterval(() => setSlide(s => (s + 1) % 2), 6500);
    return () => window.clearInterval(timer);
  }, [mode]);

  const newCars = useMemo(() => vehicles.filter(v => !isUsed(v)), [vehicles]);
  const usedCars = useMemo(() => vehicles.filter(isUsed), [vehicles]);
  const shown = mode === "new" ? newCars : mode === "used" ? usedCars : vehicles;
  const filtered = shown.filter(v => (v.make + " " + v.model + " " + (v.trim ?? "")).toLowerCase().includes(query.toLowerCase()) && (!make || v.make === make));
  const makes = Array.from(new Set(shown.map(v => v.make))).sort();
  const featured = ["Mercedes-Benz", "Lexus", "Toyota"];
  const featuredCars = featured.map(brand => vehicles.find(v => v.make.toLowerCase().includes(brand.toLowerCase()) || (brand === "Mercedes-Benz" && /mercedes/i.test(v.make)))).filter(Boolean) as Vehicle[];
  const gallery = vehicles.filter(v => v.images?.[0]?.url).slice(0, 4);
  const firstImage = vehicles.find(v => v.images?.[0]?.url)?.images[0]?.url;
  const heroImage = firstImage;
  const whatsapp = (message: string) => `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;

  if (mode !== "home") return (
    <main className="autos-site autos-catalog-page">
      <header className="autos-header">
        <Link href="/business/autos" className="autos-wordmark"><img src="/logos/autos.svg" alt="You & I Autos" /></Link>
        <button className="autos-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open navigation">☰</button>
      </header>
      <section className="autos-catalog-hero">
        <p className="autos-kicker">YOU &amp; I AUTOS COLLECTION</p>
        <h1>{mode === "new" ? "Discover New Cars" : "Explore Pre-Owned Cars"}</h1>
        <p>Browse our available inventory and enquire directly about a vehicle.</p>
      </section>
      <section className="autos-catalog-content">
        <div className="autos-catalog-tools">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search make or model" aria-label="Search vehicles" />
          <select value={make} onChange={e => setMake(e.target.value)} aria-label="Filter by make"><option value="">All makes</option>{makes.map(m => <option key={m}>{m}</option>)}</select>
        </div>
        {loading ? <p>Loading vehicles…</p> : filtered.length ? <div className="autos-catalog-grid">{filtered.map(v => <article className="autos-catalog-card" key={v.id}>
          {v.images?.[0]?.url ? <img src={v.images[0].url} alt={v.images[0].altText ?? v.make + " " + v.model} /> : <div className="autos-no-photo">Vehicle image coming soon</div>}
          <div><small>{v.condition.replaceAll("_", " ")}</small><h2>{v.year} {v.make} {v.model}</h2><p>{v.trim ?? ""} · {v.vehicleType ?? "Vehicle"} · {v.mileageKm == null ? "Mileage not listed" : v.mileageKm.toLocaleString("en-NG") + " km"}</p><strong>{money(v.priceKobo)}</strong><a href={whatsapp(`Hello, I am interested in the ${v.year} ${v.make} ${v.model}. Please share more details.`)} target="_blank" rel="noreferrer">Enquire about this car ↗</a></div>
        </article>)}</div> : <p>{loading ? "" : "No vehicles are currently listed in this collection. Please check back soon or contact our team."}</p>}
      </section>
      <footer className="autos-footer autos-footer-full"><div><strong>YOU &amp; I AUTOS</strong><p>{LOCATION}</p><a href={whatsapp("Hello, I would like to enquire about your vehicles.")}>WhatsApp 09162534308</a></div><Link href="/business/autos">Back to homepage ↑</Link></footer>
      {menuOpen && <div className="autos-menu-overlay"><button onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button><Link href="/business/autos/new-cars">New Cars</Link><Link href="/business/autos/pre-owned-cars">Pre-Owned Cars</Link><a href="/business/autos#autos-services">Services</a><a href="/business/autos#car-financing">Financing</a><a href="/business/autos#autos-about">About Us</a><a href={whatsapp("I would like to book a test drive.")}>Book A Test Drive</a></div>}
    </main>
  );

  return (
    <main className="autos-site autos-home">
      <header className="autos-header">
        <Link href="/business/autos" className="autos-wordmark" aria-label="You & I Autos home"><img src="/logos/autos.svg" alt="You & I Autos" /></Link>
        <nav><a href="#autos-home">Home</a><a href="#featured-models">Featured Cars</a><a href="#autos-video-showcase">Videos</a><a href="#autos-gallery">Gallery</a><a href="#car-financing">Finance</a></nav>
        <button className="autos-menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
      </header>

      <section className="autos-hero autos-hero-carousel" id="autos-home">
        <div className="autos-hero-slides" style={{ transform: `translateX(-${slide * 100}%)` }}>
          <article className="autos-hero-slide" style={heroImage ? { backgroundImage: `linear-gradient(90deg,#050505e8 0%,#0505057a 54%,#05050518 100%),url("${heroImage}")` } : undefined}>
            <div className="autos-hero-copy"><p className="autos-kicker">YOU &amp; I AUTOS · DRIVE WITH CONFIDENCE</p><h1>Find Your Next Car.<br/><em>Drive Your Ambition.</em></h1><p>Discover quality vehicles, dependable automotive support and a straightforward way to make your next move.</p><div className="autos-hero-actions"><Link className="autos-primary-btn" href="/business/autos/new-cars">Explore New Cars ↗</Link><Link className="autos-secondary-btn" href="/business/autos/pre-owned-cars">Explore Pre-Owned ↗</Link></div></div>
          </article>
          <article className="autos-hero-slide autos-hero-slide-two"><div className="autos-hero-copy"><p className="autos-kicker">THE RIGHT CAR. THE RIGHT SUPPORT.</p><h1>Quality Cars.<br/><em>Confidence on Every Journey.</em></h1><p>Explore our collection, view vehicle showcases and speak directly with the You &amp; I Autos team.</p><div className="autos-hero-actions"><a className="autos-primary-btn" href={whatsapp("Hello, I would like to make a vehicle enquiry.")}>Speak to Our Team ↗</a><a className="autos-secondary-btn" href="#featured-models">Explore Collection ↓</a></div></div></article>
        </div>
        <div className="autos-hero-dots"><button className={slide === 0 ? "active" : ""} onClick={() => setSlide(0)} aria-label="Show first hero slide"/><button className={slide === 1 ? "active" : ""} onClick={() => setSlide(1)} aria-label="Show second hero slide"/></div>
        <div className="autos-category-panels"><Link href="/business/autos/new-cars"><span>NEW INVENTORY</span><strong>Explore New Cars</strong><b>Discover collection ↗</b></Link><Link href="/business/autos/pre-owned-cars"><span>PRE-OWNED COLLECTION</span><strong>Shop Pre-Owned Cars</strong><b>Discover collection ↗</b></Link></div>
      </section>

      <section className="autos-featured-section autos-reveal" id="featured-models"><div className="autos-section-intro"><p className="autos-kicker dark">EXPLORE OUR COLLECTION</p><h2>Featured <em>Vehicles</em></h2><p>Discover selected vehicles from the makes our customers know and trust.</p></div><div className="autos-featured-grid">
        {featured.map((brand, i) => { const car = vehicles.find(v => v.make.toLowerCase().includes(brand.toLowerCase()) || (brand === "Mercedes-Benz" && /mercedes/i.test(v.make))); return <article className="autos-featured-card" key={brand}>{car?.images?.[0]?.url ? <img src={car.images[0].url} alt={car.make + " " + car.model}/> : <div className="autos-featured-placeholder"><span>{["M","L","T"][i]}</span></div>}<div><small>FEATURED MAKE</small><h3>{brand}</h3><p>{car ? `${car.year} ${car.make} ${car.model}` : "Explore available models and enquire with our team."}</p><Link href={brand === "Mercedes-Benz" ? "/business/autos/new-cars" : "/business/autos/new-cars"}>Discover Cars ↗</Link></div></article>; })}
      </div><Link className="autos-view-all-models" href="/business/autos/new-cars">View All Models <span>↗</span></Link></section>

      <section className="autos-video-feature autos-reveal" id="autos-video-showcase"><div className="autos-video-copy"><p className="autos-kicker">YOU &amp; I AUTOS SHOWCASE</p><h2>Discover the <em>Drive.</em></h2><p>Watch our vehicle videos and take a closer look at the cars in our collection.</p><Link href="/business/autos/new-cars" className="autos-discover-button">Discover <span>↗</span></Link></div><div className="autos-video-frame">{video ? <video src={video} controls playsInline preload="metadata" /> : <div className="autos-video-empty">Vehicle showcase video will appear here</div>}</div></section>

      <section className="autos-gallery-section autos-reveal" id="autos-gallery"><div className="autos-section-intro"><p className="autos-kicker dark">INSIDE THE COLLECTION</p><h2>Explore Our <em>Car Gallery</em></h2></div><div className="autos-gallery-four">{[0,1,2,3].map((n) => { const car = gallery[n]; return <Link href="/business/autos/new-cars" key={n} className="autos-gallery-tile">{car?.images?.[0]?.url ? <img src={car.images[0].url} alt={car.make + " " + car.model}/> : <div className="autos-gallery-empty">YOU &amp; I AUTOS</div>}<span>{car ? car.make + " " + car.model : ["Vehicle Collection","Premium Selection","Pre-Owned Range","Your Next Drive"][n]}</span></Link>; })}</div><Link href="/business/autos/new-cars" className="autos-discover-button autos-gallery-button">Discover More <span>↗</span></Link></section>

      <section className="autos-finance-feature autos-reveal" id="car-financing"><div className="autos-finance-copy"><p className="autos-kicker">YOU &amp; I AUTOS FINANCE</p><h2>Drive Your Next Car <em>Sooner.</em></h2><p>Speak with our team about vehicle financing enquiries, the information required and the available next steps. Terms and approval depend on the finance provider.</p><Link className="autos-discover-button" href="/business/autos/services/car-financing">Discover More <span>↗</span></Link></div><div className="autos-finance-visual">{firstImage ? <img src={firstImage} alt="Featured vehicle"/> : <div className="autos-video-empty">You &amp; I Autos financing</div>}</div></section>

      <section className="autos-about-section autos-reveal" id="autos-about"><div><p className="autos-kicker dark">ABOUT YOU &amp; I AUTOS</p><h2>Quality Cars For <em>Everyone.</em></h2><p>From choosing your next car to finding the right support, You &amp; I Autos is here to help you every step of the way.</p><div className="autos-final-actions"><a className="autos-primary-btn" href={whatsapp("Hello, I would like to book a test drive.")}>Book A Test Drive</a><a className="autos-secondary-btn" href={whatsapp("Hello, I would like to chat with You & I Autos.")}>Chat On WhatsApp</a></div></div></section>
      <footer className="autos-footer autos-footer-full"><div><strong>YOU &amp; I AUTOS</strong><p>{LOCATION}</p><p><a href="tel:+2349162534308">09162534308</a> · <a href={whatsapp("Hello, I would like to make an enquiry.")}>Chat on WhatsApp</a></p><nav><Link href="/business/autos/new-cars">New Cars</Link><Link href="/business/autos/pre-owned-cars">Pre-Owned Cars</Link><a href="#autos-gallery">Gallery</a><a href="#car-financing">Financing</a><a href="#autos-about">About Us</a></nav><small>© {new Date().getFullYear()} You &amp; I Autos. All rights reserved.</small></div><a href="#autos-home" className="autos-back-top">Back to top ↑</a></footer>

      {menuOpen && <div className="autos-menu-overlay"><div className="autos-menu-head"><Link href="/business/autos"><img src="/logos/autos.svg" alt="You & I Autos"/></Link><button onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button></div><div className="autos-menu-items">{[["New Cars","new"],["Pre-Owned Cars","used"],["You & I Care","care"],["Services","services"],["About Us","about"]].map(([label,key]) => <div className="autos-menu-item" key={key}><button onClick={() => setExpanded(expanded === key ? "" : key)}>{label}<span>{expanded === key ? "−" : "⌄"}</span></button>{expanded === key && <div className="autos-menu-sub">{key === "new" ? <Link href="/business/autos/new-cars">Discover New Cars</Link> : key === "used" ? <Link href="/business/autos/pre-owned-cars">Explore Pre-Owned Cars</Link> : key === "care" ? <a href="#autos-about" onClick={() => setMenuOpen(false)}>Customer Care</a> : key === "services" ? <a href="/business/autos/services/car-financing">Financing &amp; Services</a> : <a href="#autos-about" onClick={() => setMenuOpen(false)}>About You &amp; I Autos</a>}</div>}</div>)}<a className="autos-menu-book" href={whatsapp("Hello, I would like to book a test drive.")}>Book A Test Drive</a></div></div>}
    </main>
  );
}
