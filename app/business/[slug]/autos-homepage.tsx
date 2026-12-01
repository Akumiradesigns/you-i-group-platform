"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { serviceImage } from "@/lib/service-images";

const MEDIA_BASE = "https://br-gentle-king-be5d8fps.storage.c-9.us-east-2.aws.neon.tech/autos-media-public/";

type Vehicle = {
  id: string; make: string; model: string; year: number; trim: string | null;
  vehicleType: string; mileageKm: number | null; condition: string; priceKobo: string;
  description: string; transmission: string | null; fuelType: string | null;
  exteriorColor: string | null; images: { url: string; altText: string | null }[];
};

const slides = [
  {
    eyebrow: "YOU & I AUTOS  •  DRIVE YOUR DREAM WITH CONFIDENCE",
    title: <>Drive your dream.<br /><em>With confidence.</em></>,
    copy: "Find the vehicle that moves you. We make sourcing, buying and renting easier.",
    image: `${MEDIA_BASE}site/bugatti-hero.jpeg`,
    primary: "Book A Test Drive",
    primaryHref: "#autos-contact",
    secondary: "Explore Vehicles",
    secondaryHref: "#buy-vehicle"
  },
  {
    eyebrow: "YOU & I AUTOS  •  VEHICLE SOURCING, SUPPLY & RENTAL",
    title: <>Find the right car.<br /><em>Make your next move.</em></>,
    copy: "Vehicle sourcing, supply and rental services, alongside a carefully presented vehicle marketplace.",
    image: `${MEDIA_BASE}showroom-banner.jpeg`,
    primary: "Explore Services",
    primaryHref: "/business/autos/services",
    secondary: "Browse Vehicles",
    secondaryHref: "#buy-vehicle"
  }
];

const categories = ["Popular", "SUV", "Sedan", "Pickup", "EV / Hybrid"];

export default function AutosHomepage() {
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState("Popular");
  const [vehicleSegment, setVehicleSegment] = useState<"all" | "new" | "preowned">("all");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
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

  const visibleVehicles = useMemo(() => {
    const segmentVehicles = vehicles.filter((vehicle) => {
      const condition = vehicle.condition.toLowerCase();
      if (vehicleSegment === "new") return condition.includes("new");
      if (vehicleSegment === "preowned") return condition.includes("used") || condition.includes("pre-owned") || condition.includes("preowned");
      return true;
    });
    if (category === "Popular") return segmentVehicles.slice(0, 4);
    const key = category === "EV / Hybrid" ? "electric" : category.toLowerCase();
    return segmentVehicles.filter((vehicle) => {
      const type = vehicle.vehicleType.toLowerCase();
      const fuel = (vehicle.fuelType ?? "").toLowerCase();
      return category === "EV / Hybrid" ? fuel.includes("electric") || fuel.includes("hybrid") : type.includes(key);
    }).slice(0, 4);
  }, [vehicles, category, vehicleSegment]);

  return (
    <main className="autos-fresh">
      <section className="af-hero" id="autos-home">
        <div className="af-top">
          <Link href="/business/autos" aria-label="You & I Autos home"><img src="/logos/autos.svg" alt="YOU & I AUTOS" /></Link>
          <button className="af-menu" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}><span/><span/><span/></button>
          <nav className={menuOpen ? "af-nav is-open" : "af-nav"} aria-label="Main navigation">
            <a href="#autos-home" onClick={() => setMenuOpen(false)}>Home</a>
            <Link href="/business/autos/services" onClick={() => setMenuOpen(false)}>Services</Link>
            <a href="#buy-vehicle" onClick={() => setMenuOpen(false)}>Vehicles</a>
            <a href="#autos-contact" onClick={() => setMenuOpen(false)}>Contact</a>
          </nav>
        </div>

        <div className="af-slides">
          {slides.map((item, index) => (
            <article className={index === slide ? "af-slide active" : "af-slide"} key={item.eyebrow} style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.88) 0%,rgba(5,7,10,.56) 43%,rgba(5,7,10,.08) 100%),url("${item.image}")` }} aria-hidden={index !== slide}>
              <div className="af-copy">
                <p className="af-eyebrow">{item.eyebrow}</p>
                <h1>{item.title}</h1>
                <p className="af-description">{item.copy}</p>
                <div className="af-actions"><a className="af-primary" href={item.primaryHref}>{item.primary}<span>↗</span></a><a className="af-secondary" href={item.secondaryHref}>{item.secondary}<span>→</span></a></div>
              </div>
            </article>
          ))}
        </div>
        <div className="af-indicators" aria-label="Choose hero slide">
          {slides.map((item, index) => <button key={item.eyebrow} aria-label={`Show slide ${index + 1}`} aria-current={slide === index ? "true" : undefined} className={slide === index ? "selected" : ""} onClick={() => setSlide(index)} />)}
        </div>
        <div className="af-market-panels">
          <article className="af-market-card">
            <div className="af-market-text">
              <small>EXPLORE BRAND NEW CARS</small>
              <strong>Explore the full range, prices and offers</strong>
              <button type="button" onClick={() => { setVehicleSegment("new"); setCategory("Popular"); document.getElementById("buy-vehicle")?.scrollIntoView({ behavior: "smooth" }); }}>Explore New Cars <b aria-hidden="true">→</b></button>
            </div>
            {vehicles.find((vehicle) => vehicle.condition.toLowerCase().includes("new"))?.images?.[0]?.url && <img className="af-market-image" src={vehicles.find((vehicle) => vehicle.condition.toLowerCase().includes("new"))!.images[0].url} alt="New vehicle" />}
          </article>
          <article className="af-market-card">
            <div className="af-market-text">
              <small>SHOP PRE-OWNED CARS</small>
              <strong>Certified quality, ready to drive</strong>
              <button type="button" onClick={() => { setVehicleSegment("preowned"); setCategory("Popular"); document.getElementById("buy-vehicle")?.scrollIntoView({ behavior: "smooth" }); }}>View Used Cars <b aria-hidden="true">→</b></button>
            </div>
            {vehicles.find((vehicle) => { const condition = vehicle.condition.toLowerCase(); return condition.includes("used") || condition.includes("pre-owned") || condition.includes("preowned"); })?.images?.[0]?.url && <img className="af-market-image" src={vehicles.find((vehicle) => { const condition = vehicle.condition.toLowerCase(); return condition.includes("used") || condition.includes("pre-owned") || condition.includes("preowned"); })!.images[0].url} alt="Pre-owned vehicle" />}
          </article>
        </div>
  
    </section>



      <section className="af-catalogue" id="buy-vehicle">
        <div className="af-catalogue-head"><div><p className="af-eyebrow dark">THE VEHICLE MARKETPLACE</p><h2>EXPLORE NEW CARS</h2><p>Explore vehicles designed for every journey and lifestyle.</p></div><a href="#autos-contact">Need help finding a car? <b>Talk to our team ↗</b></a></div>

        <div className="af-categories" role="group" aria-label="Filter vehicles by category">{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
        {loading ? <p className="af-empty">Loading available vehicles…</p> : visibleVehicles.length ? (
          <div className="af-vehicle-row">{visibleVehicles.map((vehicle) => <article className="af-vehicle-card" key={vehicle.id}>
            <div className="af-vehicle-image">{vehicle.images[0] ? <img src={vehicle.images[0].url} alt={vehicle.images[0].altText ?? vehicle.make + " " + vehicle.model} /> : <div className="af-no-image">YOU & I AUTOS</div>}<small>{vehicle.condition}</small></div>
            <div className="af-vehicle-copy"><p>{vehicle.year} · {vehicle.vehicleType}</p><h3>{vehicle.make} {vehicle.model}</h3><strong>₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong><a href="#autos-contact">Enquire about this vehicle ↗</a></div>
          </article>)}</div>
        ) : <p className="af-empty">Vehicle listings will appear here as they are added to the Autos inventory. Contact our team if you need help sourcing a particular vehicle.</p>}
      </section>

      <section className="af-video" id="vehicle-videos">
        <video className="af-video-bg" src={`${MEDIA_BASE}site/mercedes-showcase.mov`} autoPlay muted loop playsInline preload="metadata" />
        <div className="af-video-shade" />
        <div className="af-video-copy"><p className="af-eyebrow">A CLOSER LOOK AT THE DRIVE</p><h2>Discover more.</h2><a href="#autos-contact">Make an Enquiry <span>↗</span></a></div>
      </section>

      <section className="af-service-page" id="autos-service-page">
        <div className="af-service-page-head">
          <div><p className="af-eyebrow dark">HOW WE CAN HELP</p><h2>Explore our <em>services.</em></h2></div>
          <Link href="/business/autos/services">View all services <b>↗</b></Link>
        </div>
        <div className="af-service-page-grid">
          {[
            { name: "Vehicle Purchase", label: "FIND YOUR NEXT VEHICLE", copy: "Explore available vehicles, review the details and enquire about purchasing the right car." },
            { name: "Pre-Order", label: "ORDER YOUR PREFERRED VEHICLE", copy: "Tell us the car you want and let us guide you through the pre-order enquiry." },
            { name: "Vehicle Sourcing", label: "FIND THE RIGHT VEHICLE", copy: "Share your preferred make, model and budget so we can help source the right car." },
            { name: "Vehicle Supply", label: "VEHICLE SUPPLY FOR YOUR NEEDS", copy: "Enquire about vehicle supply for personal, family or business requirements." },
            { name: "Vehicle Rental", label: "HIRE A VEHICLE", copy: "Tell us your dates and vehicle preference to enquire about a rental." },
            { name: "Car Financing", label: "EXPLORE PAYMENT OPTIONS", copy: "Discuss vehicle financing enquiries and possible payment arrangements, subject to approval." }
          ].map((service) => (
            <Link className="af-service-page-card" href="/business/autos/services" key={service.name}>
              <div className="af-service-page-image"><img src={serviceImage("autos", service.name)} alt={service.name} /><span>{service.label}</span></div>
              <div className="af-service-page-copy"><h3>{service.name}</h3><p>{service.copy}</p><b>Explore service ↗</b></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="af-finance" id="car-loan">
        <div className="af-finance-content">
          <p className="af-finance-eyebrow"><span /> YOU &amp; I AUTOS FINANCE</p>
          <h2>Drive Your Dream Car <em>Sooner.</em></h2>
          <p className="af-finance-lead">You &amp; I Autos offers you funding and the opportunity to drive home your dream car.</p>
          <p className="af-finance-body">Funding designed to reduce bank delays and stress, with preliminary audit results within 1 working day and funding targeted within 3 working days after contract signing.</p>
          <p className="af-finance-close">You can focus on choosing your next car, not stressing about how to pay for it.</p>
          <Link href="/business/autos/services/car-financing" className="af-finance-cta">Learn More <b>↗</b></Link>
        </div>
        <div className="af-finance-image" role="img" aria-label="Vehicle financing concept with a luxury car and finance card" />
      </section>

      <section className="af-contact" id="autos-contact">
        <div className="af-contact-main">
          <p className="af-eyebrow">READY FOR YOUR NEXT JOURNEY?</p>
          <h2>Let’s get you on the road.</h2>
          <p>Contact the team to discuss a vehicle purchase, vehicle sourcing, vehicle supply, rental or car financing enquiry.</p>
          <div className="af-contact-trust">
            <span><i>✓</i><b>Trusted &amp; Reliable</b></span><span><i>✓</i><b>Secure Transactions</b></span>
            <span><i>✓</i><b>Dedicated Support</b></span><span><i>✓</i><b>Customer Satisfaction</b></span>
          </div>
          <a className="af-contact-enquiry" href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20make%20an%20enquiry." target="_blank" rel="noreferrer">MAKE AN ENQUIRY <b>↗</b></a>
        </div>
      </section>
      <footer className="af-footer"><Link href="/">YOU &amp; I GROUP</Link><span>VEHICLE PURCHASE · SOURCING · SUPPLY · RENTAL · FINANCING</span><span>© {new Date().getFullYear()} You &amp; I Autos</span></footer>

      <style jsx global>{`
        .autos-fresh{background:#f6f6f4;color:#17191c;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .autos-fresh a{color:inherit;text-decoration:none}
        .af-hero{height:min(1000px,100svh);min-height:760px;position:relative;margin-bottom:185px;background:#090b0e;color:#fff}
        .af-top{position:fixed;z-index:100;top:0;left:0;right:0;height:92px;padding:0 clamp(22px,5vw,76px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff25;background:rgba(8,10,13,.94);backdrop-filter:blur(12px)}
        .af-top img{width:112px;height:64px;object-fit:contain;display:block}
        .af-nav{display:flex;gap:clamp(22px,3.4vw,52px);align-items:center;font-size:12px;letter-spacing:1.5px;text-transform:uppercase}
        .af-nav a{color:#fff!important;opacity:.9}
        .af-menu{display:none;background:none;border:0;padding:8px}
        .af-menu span{display:block;width:26px;height:2px;background:#fff;margin:5px}
        .af-slides{position:absolute;inset:0}
        .af-slide{position:absolute;inset:0;display:flex;align-items:center;padding:120px clamp(24px,10vw,150px) 115px;background-size:cover;background-position:center;opacity:0;visibility:hidden;transition:opacity 1s ease,visibility 1s}
        .af-slide.active{opacity:1;visibility:visible;animation:af-slide-in .9s cubic-bezier(.2,.7,.2,1) both}
        @keyframes af-slide-in{from{transform:translateX(8%)}to{transform:translateX(0)}}
        .af-copy{max-width:670px}
        .af-eyebrow{font-size:10px;letter-spacing:3px;font-weight:700;color:#e6e7e8;margin:0 0 23px}
        .af-eyebrow.dark{color:#b51f2a}
        .af-copy h1{font-size:clamp(46px,6.6vw,88px);line-height:.98;letter-spacing:-3px;font-weight:600;margin:0 0 25px}
        .af-copy h1 em,.af-section-head h2 em{font-family:Georgia,serif;font-weight:400}
        .af-description{max-width:490px;font-size:16px;line-height:1.8;color:#e7e7e7;margin:0 0 32px}
        .af-actions{display:flex;gap:13px;flex-wrap:wrap}
        .af-primary,.af-secondary{min-height:49px;padding:0 22px;display:inline-flex;align-items:center;gap:28px;font-size:11px;letter-spacing:1px;text-transform:uppercase}
        .af-primary{background:#b51f2a;color:#fff!important}
        .af-secondary{border:1px solid #ffffffa0;color:#fff!important}
        .af-indicators{position:absolute;z-index:4;left:clamp(24px,10vw,150px);bottom:120px;display:flex;gap:9px}
        .af-indicators button{width:34px;height:3px;padding:0;border:0;background:#ffffff70}
        .af-indicators button.selected{background:#c52631;width:58px}
        .af-market-panels{position:absolute;z-index:8;left:50%;bottom:-150px;transform:translateX(-50%);width:min(900px,calc(100% - 44px));display:grid;grid-template-columns:1fr;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 16px 38px #00000016}
        .af-market-card{min-height:150px;padding:20px 30px;display:flex;align-items:center;justify-content:space-between;gap:18px;background:#fff}
        .af-market-card+.af-market-card{border-top:1px solid #e9e9e9}
        .af-market-text{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0}
        .af-market-card small{font-size:10px;letter-spacing:1.7px;color:#999;font-weight:600}
        .af-market-card strong{font-size:clamp(18px,2vw,24px);font-weight:600;line-height:1.25;color:#17191c}
        .af-market-card button{margin-top:5px;padding:0;border:0;background:transparent;color:#17191c;font:600 16px Arial,Helvetica,sans-serif;display:inline-flex;align-items:center;gap:18px;cursor:pointer}
        .af-market-card button b{width:42px;height:42px;border:1.5px solid #17191c;border-radius:50%;display:grid;place-items:center;font-size:22px;font-weight:400}
        .af-market-image{width:min(28%,190px);height:95px;object-fit:contain;flex:0 0 auto}
        .af-showroom-banner{width:100%;background:#090b0e;line-height:0}.af-showroom-banner img{display:block;width:100%;height:auto}
        .af-service-page{padding:78px clamp(22px,8vw,120px) 82px;background:#fff}
        .af-service-page-head{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:30px}
        .af-service-page-head h2{font-size:clamp(34px,4.4vw,54px);line-height:1.05;letter-spacing:-1.5px;margin:0}
        .af-service-page-head h2 em{font-family:Georgia,serif;font-weight:400}
        .af-service-page-head>a{font-size:11px;font-weight:700;color:#b51f2a;white-space:nowrap}
        .af-service-page-head>a b{font-size:16px;margin-left:10px}
        .af-service-page-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
        .af-service-page-card{display:flex;flex-direction:column;min-width:0;background:#f6f6f4;border:1px solid #ececea;transition:transform .2s ease,box-shadow .2s ease}
        .af-service-page-card:hover{transform:translateY(-4px);box-shadow:0 14px 30px #00000012}
        .af-service-page-image{height:205px;position:relative;overflow:hidden;background:#17191c}
        .af-service-page-image:after{content:"";position:absolute;inset:35% 0 0;background:linear-gradient(transparent,#0009)}
        .af-service-page-image img{width:100%;height:100%;object-fit:cover;display:block}
        .af-service-page-image span{position:absolute;z-index:1;left:15px;right:12px;bottom:15px;color:#fff;font-size:9px;font-weight:700;letter-spacing:1.2px}
        .af-service-page-copy{padding:19px 17px 20px}
        .af-service-page-copy h3{font-size:22px;line-height:1.25;margin:0 0 11px}
        .af-service-page-copy p{font-size:15px;line-height:1.7;color:#666b70;min-height:82px;margin:0 0 18px}
        .af-service-page-copy>b{font-size:14px;color:#b51f2a}
        .af-finance{min-height:640px;position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;background:#090909;color:#fff;padding:88px clamp(24px,8vw,120px)}
        .af-finance:before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,#050505f7 0%,#101010ed 48%,#1010109c 76%,#10101050 100%)}
        .af-finance-content{position:relative;z-index:2;width:min(58%,690px)}
        .af-finance-eyebrow{display:flex;align-items:center;gap:12px;font-size:11px;letter-spacing:2.5px;font-weight:700;color:#d9dce4;margin:0 0 24px}
        .af-finance-eyebrow span{width:8px;height:8px;background:#bd2732;border-radius:50%;display:inline-block}
        .af-finance h2{font-size:clamp(44px,6vw,76px);line-height:1.08;letter-spacing:-2px;font-weight:700;margin:0 0 34px;max-width:700px}
        .af-finance h2 em{font-family:Georgia,serif;font-weight:400}
        .af-finance-lead{font-size:clamp(18px,2vw,24px);line-height:1.55;color:#f1f2f5;margin:0 0 20px;max-width:650px}
        .af-finance-body{font-size:clamp(14px,1.45vw,18px);line-height:1.75;color:#d2d8e1;margin:0 0 16px;max-width:660px}
        .af-finance-close{font-size:15px;line-height:1.7;color:#fff;margin:0 0 30px;max-width:620px}
        .af-finance-cta{min-height:54px;padding:0 24px;border:1px solid #ffffff8c;display:inline-flex;align-items:center;gap:38px;color:#fff!important;font-size:14px;transition:background .2s ease,border-color .2s ease}
        .af-finance-cta:hover{background:#b51f2a;border-color:#b51f2a}
        .af-finance-cta b{font-size:19px;font-weight:400}
        .af-finance-image{position:absolute;z-index:-2;inset:0 0 0 35%;background-image:url("https://static.arabwheels.ae/2026/02/12142237/ChatGPTImageFeb12202602_21_53P.jpeg");background-size:cover;background-position:center right;filter:grayscale(1) brightness(.48);opacity:.85}
        .af-catalogue{padding:65px clamp(22px,8vw,120px) 90px;background:#f5f5f3}
        .af-catalogue-head{display:flex;justify-content:space-between;align-items:end;gap:30px}
        .af-catalogue-head h2{font-size:clamp(34px,4.5vw,52px);letter-spacing:.5px;margin:0 0 14px}
        .af-catalogue-head p:not(.af-eyebrow){font-size:18px;line-height:1.65;color:#6d7074;margin:0}
        .af-catalogue-head>a{font-size:16px;color:#686b70;line-height:1.8}
        .af-catalogue-head>a b{display:block;color:#b51f2a;font-size:17px}
        .af-categories{display:flex;gap:30px;overflow-x:auto;border-bottom:1px solid #e6e6e6;margin:38px 0 25px;white-space:nowrap}
        .af-categories button{border:0;background:none;padding:0 0 17px;font-size:17px;color:#777;cursor:pointer}
        .af-categories button.active{color:#b51f2a;border-bottom:3px solid #b51f2a;font-weight:700}
        .af-vehicle-row{display:flex;gap:18px;overflow-x:auto;padding:0 0 15px;scroll-snap-type:x mandatory}
        .af-vehicle-card{flex:0 0 min(280px,78vw);background:#f7f7f6;scroll-snap-align:start}
        .af-vehicle-image{height:190px;position:relative;background:#e7e7e5}
        .af-vehicle-image img{width:100%;height:100%;object-fit:cover}
        .af-vehicle-image small{position:absolute;top:12px;left:12px;background:#fff;padding:7px 9px;font-size:9px;text-transform:uppercase}
        .af-no-image{height:100%;display:grid;place-items:center;color:#aaa;font-size:11px;letter-spacing:2px}
        .af-vehicle-copy{padding:17px}
        .af-vehicle-copy p{font-size:14px;color:#777;margin:0 0 10px}
        .af-vehicle-copy h3{font-size:23px;line-height:1.25;margin:0 0 12px}
        .af-vehicle-copy strong{display:block;font-size:20px;margin-bottom:17px}
        .af-vehicle-copy a{font-size:14px;color:#b51f2a;font-weight:700}
        .af-empty{font-size:17px;line-height:1.7;color:#777;padding:28px 0}
        .af-video{height:510px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#111;color:#fff}
        .af-video-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
        .af-video-shade{position:absolute;inset:0;background:#0007}
        .af-video-copy{position:relative;text-align:center}
        .af-video-copy h2{font:500 clamp(42px,6vw,72px)/1 Georgia,serif;margin:0 0 27px}
        .af-video-copy a{display:inline-flex;padding:15px 22px;border:1px solid #fff;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;gap:22px}
        .af-contact{padding:90px clamp(24px,8vw,120px);display:block;background:#090a0d;color:#fff}
        .af-contact-main{max-width:1180px;margin:0 auto}
        .af-contact .af-eyebrow{font-size:15px;letter-spacing:4px;color:#e14b56;margin-bottom:42px}
        .af-contact h2{font:700 clamp(42px,6vw,78px)/1.08 Arial,Helvetica,sans-serif;letter-spacing:-1.8px;margin:0 0 24px}
        .af-contact p:not(.af-eyebrow){font-size:clamp(19px,2.2vw,28px);line-height:1.6;color:#d0d0d2;max-width:1100px;margin:0 0 42px}
        .af-contact-trust{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:25px 70px;max-width:850px;margin:0 0 54px}
        .af-contact-trust span{display:flex;align-items:center;gap:18px;font-size:19px;color:#fff;font-weight:700}
        .af-contact-trust i{width:44px;height:44px;flex:0 0 44px;border-radius:50%;display:grid;place-items:center;background:#d7192d;color:#fff;font-style:normal;font-size:24px}
        .af-contact-enquiry{min-height:88px;min-width:420px;padding:0 38px;background:#d7192d;color:#fff!important;display:inline-flex;align-items:center;justify-content:space-between;gap:32px;font-size:22px;font-weight:700;letter-spacing:1.5px;border-radius:10px}
        .af-contact-enquiry b{font-size:30px}
        .af-footer{display:flex;justify-content:space-between;gap:15px;padding:25px clamp(22px,5vw,76px);background:#090a0c;color:#bfc0c2;font-size:10px;letter-spacing:1px}
        .af-footer a{color:#fff;font-weight:700}
        @media(max-width:720px){
          .af-hero{height:100svh;min-height:820px;margin-bottom:185px}
          .af-top{height:76px;padding:0 20px}
          .af-top img{width:94px;height:55px}
          .af-menu{display:block}
          .af-nav{display:none;position:absolute;top:76px;left:0;right:0;background:#101114;padding:24px;flex-direction:column;align-items:flex-start;gap:22px}
          .af-nav.is-open{display:flex}
          .af-slide{padding:120px 25px 190px;background-position:60% center}
          .af-copy h1{font-size:clamp(43px,11vw,62px);letter-spacing:-1.8px}
          .af-description{font-size:14px;line-height:1.7}
          .af-indicators{left:25px;bottom:178px}
          .af-market-panels{bottom:-150px;width:calc(100% - 28px);border-radius:16px}
          .af-market-card{min-height:150px;padding:18px 20px;gap:8px}
          .af-market-card strong{font-size:17px;line-height:1.3;max-width:270px}
          .af-market-card button{font-size:14px;gap:12px;margin-top:3px}
          .af-market-card button b{width:34px;height:34px}
          .af-market-image{width:30%;height:78px}
          .af-service-page{padding:65px 18px 60px}
          .af-service-page-head{align-items:flex-start}
          .af-service-page-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
          .af-service-page-image{height:155px}
          .af-service-page-copy{padding:15px 13px}
          .af-service-page-copy h3{font-size:17px}
          .af-service-page-copy p{font-size:11px;min-height:74px}
          .af-finance{min-height:790px;align-items:flex-start;padding:68px 24px 360px}
          .af-finance:before{background:linear-gradient(180deg,#050505fa 0%,#101010f0 48%,#10101075 76%,#10101035 100%)}
          .af-finance-content{width:100%}
          .af-finance-eyebrow{font-size:9px;letter-spacing:2px;margin-bottom:20px}
          .af-finance h2{font-size:clamp(42px,10vw,58px);letter-spacing:-1.5px;margin-bottom:24px}
          .af-finance-lead{font-size:18px;line-height:1.5}
          .af-finance-body{font-size:14px;line-height:1.7}
          .af-finance-close{font-size:14px}
          .af-finance-image{inset:42% 0 0;background-position:center bottom}
          .af-catalogue{padding:48px 22px 65px;background:#f5f5f3}
          .af-catalogue-head{display:block}
          .af-catalogue-head h2{font-size:clamp(32px,8.5vw,42px)}
          .af-catalogue-head p:not(.af-eyebrow){font-size:17px}
          .af-catalogue-head>a{display:block;margin-top:20px;font-size:15px}
          .af-categories{gap:24px;margin:30px 0 20px}
          .af-categories button{font-size:16px}
          .af-vehicle-card{flex-basis:86vw}
          .af-vehicle-image{height:225px}
          .af-vehicle-copy{padding:20px}
          .af-vehicle-copy p{font-size:14px}
          .af-vehicle-copy h3{font-size:23px}
          .af-vehicle-copy strong{font-size:20px}
          .af-vehicle-copy a{font-size:14px}
          .af-empty{font-size:16px;line-height:1.7}
          .af-video{height:360px}
          .af-contact{padding:62px 24px}
          .af-contact .af-eyebrow{font-size:12px;letter-spacing:3px;margin-bottom:30px}
          .af-contact h2{font-size:clamp(38px,10vw,54px);letter-spacing:-1px}
          .af-contact p:not(.af-eyebrow){font-size:19px;line-height:1.65;margin-bottom:32px}
          .af-contact-trust{grid-template-columns:1fr;gap:20px;margin-bottom:38px}
          .af-contact-trust span{font-size:17px}
          .af-contact-enquiry{min-width:0;width:100%;min-height:74px;padding:0 24px;font-size:18px}
          .af-service-page-copy h3{font-size:19px}
          .af-service-page-copy p{font-size:14px;min-height:100px}
          .af-service-page-copy>b{font-size:13px}
          .af-footer{flex-direction:column;text-align:center;align-items:center}
        }
      `}</style>
    </main>
  );
}
