"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Vehicle = {
  id: string; make: string; model: string; year: number; trim: string | null;
  vehicleType: string; mileageKm: number | null; condition: string; priceKobo: string;
  description: string; transmission: string | null; fuelType: string | null;
  exteriorColor: string | null; images: { url: string; altText: string | null }[];
};

const heroImages = [
  { src: "/autos-media/mercedes-hero-fire.PNG", alt: "Mercedes-Benz luxury sports car against a dramatic fire-lit backdrop", label: "DRIVE YOUR DREAM WITH CONFIDENCE", title: <>Drive your dream.<br /><i>With confidence.</i></>, copy: "Find the vehicle that moves you. We make sourcing, buying and renting easier." },
  { src: "/autos-media/mercedes-hero-blue-original.PNG", alt: "Luxury vehicle in a blue-lit showroom", label: "VEHICLE SOURCING, SUPPLY & RENTAL", title: <>Find the right car.<br /><i>Make your next move.</i></>, copy: "Vehicle sourcing, supply and rental services, alongside a carefully presented vehicle marketplace." }
];

const money = (kobo: string) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(kobo) / 100);

export default function TabletAutosHomepage({ vehicles, loading }: { vehicles: Vehicle[]; loading: boolean }) {
  const [hero, setHero] = useState(0);
  const [filter, setFilter] = useState("All vehicles");
  const current = heroImages[hero];
  const filtered = useMemo(() => {
    if (filter === "All vehicles") return vehicles;
    const needle = filter.toLowerCase();
    return vehicles.filter(v => (v.vehicleType || "").toLowerCase().includes(needle));
  }, [vehicles, filter]);

  return (
    <div className="autos-tablet">
      <header className="at-nav">
        <Link href="/business/autos" className="at-brand"><b>YOU <i>&amp;</i> I</b><span>AUTOS <em>•</em> LUXURY MOTORS</span></Link>
        <nav aria-label="Autos navigation"><a href="#at-home">Home</a><a href="#at-collection">Vehicles</a><a href="#at-services">Services</a><a href="#at-contact">Contact</a></nav>
        <Link href="/" className="at-group">↗ GROUP HOME</Link>
      </header>

      <section className="at-hero" id="at-home">
        <div className="at-hero-backdrop" style={{ backgroundImage: `url("${current.src}")` }} />
        <img className="at-hero-photo" src={current.src} alt={current.alt} />
        <div className="at-hero-shade" />
        <div className="at-hero-content">
          <span className="at-kicker">YOU &amp; I AUTOS <b> / </b> {current.label}</span>
          <h1>{current.title}</h1>
          <p>{current.copy}</p>
          <div className="at-hero-actions"><a className="at-red" href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20book%20a%20test%20drive.">BOOK A TEST DRIVE <b>↗</b></a><a className="at-outline" href="#at-collection">EXPLORE VEHICLES <b>↓</b></a></div>
        </div>
        <div className="at-hero-count"><span>0{hero + 1}</span><i /> 0{heroImages.length}</div>
        <div className="at-hero-switch"><button onClick={() => setHero(0)} aria-label="Show first hero image" aria-pressed={hero === 0}>01</button><button onClick={() => setHero(1)} aria-label="Show second hero image" aria-pressed={hero === 1}>02</button></div>
        <div className="at-market">
          <a href="/business/autos/vehicles/brands?condition=BRAND_NEW"><small>01 / BRAND NEW &amp; PRE-ORDER</small><strong>Be first to discover the latest arrivals.</strong><span>EXPLORE NEW ARRIVALS <b>↗</b></span></a>
          <a href="/business/autos/vehicles/brands?condition=FOREIGN_USED"><small>02 / FOREIGN USED</small><strong>Carefully selected vehicles, ready for the road.</strong><span>EXPLORE FOREIGN USED <b>↗</b></span></a>
        </div>
      </section>

      <section className="at-collection" id="at-collection">
        <div className="at-section-top"><div><span className="at-redline">THE COLLECTION / 01</span><h2>Find your next<br /><i>great drive.</i></h2></div><p>Explore our vehicle model range, thoughtfully sourced and presented by You &amp; I Autos.</p></div>
        <div className="at-filter-row">{["All vehicles", "SUV", "Sedan", "Pickup"].map(item => <button key={item} onClick={() => setFilter(item)} className={filter === item ? "active" : ""}>{item}</button>)}</div>
        {loading ? <p className="at-empty">Loading available vehicles…</p> : filtered.length ? <div className="at-vehicle-grid">{filtered.slice(0, 8).map((v, i) => {
          const name = [v.make, v.model, v.trim].filter(Boolean).join(" ");
          return <article className="at-vehicle" key={v.id}><Link href={"/business/autos/vehicles/" + encodeURIComponent(v.id)} className="at-vehicle-image">{v.images[0]?.url ? <img src={v.images[0].url} alt={v.images[0].altText || (v.year + " " + name)} loading={i > 1 ? "lazy" : "eager"} /> : <span>YOU &amp; I AUTOS</span>}<b>0{i + 1}</b></Link><div className="at-vehicle-info"><span>{v.year} / {v.vehicleType}</span><h3>{name} {v.year}</h3><strong>{money(v.priceKobo)}</strong><Link href={"/business/autos/vehicles/" + encodeURIComponent(v.id)}>VIEW VEHICLE <b>↗</b></Link></div></article>;
        })}</div> : <p className="at-empty">Our latest vehicle collection is being prepared. Contact our team if you need help sourcing a particular vehicle.</p>}
        <Link className="at-all" href="/business/autos/vehicles/brands?browse=all">VIEW THE COMPLETE COLLECTION <b>↗</b></Link>
      </section>

      <section className="at-film" id="at-films"><video autoPlay muted loop playsInline preload="metadata" poster="/autos-media/mercedes-hero-fire.PNG"><source src="https://media.contra.com/video/upload/fl_progressive/q_auto%3Abest%2Cw_1300/cvqhmqhii7owr1ownvmr.mp4" type="video/mp4" /></video><div className="at-film-shade" /><div><span>YOU &amp; I AUTOS / MOTION</span><h2>More than a drive.<br /><i>It’s a feeling.</i></h2><Link href="/business/autos/videos">DISCOVER THE FILM COLLECTION ↗</Link></div></section>

      <section className="at-feature-pair" id="at-services">
        <article className="at-feature at-new"><img src="/autos-media/new-and-pre-order.png.PNG" alt="Luxury vehicle from You & I Autos" /><div><span>02 / VEHICLE COLLECTION</span><h2>New &amp;<br /><i>Pre-owned.</i></h2><p>Explore our curated selection of available vehicles and discover your next drive.</p><Link href="/business/autos/vehicles">VIEW INVENTORY ↗</Link></div></article>
        <article className="at-feature at-service"><img src="/autos-media/services.png.PNG" alt="Premium vehicle interior and driving experience" /><div><span>03 / PERSONAL AUTOMOTIVE SERVICES</span><h2>Service that<br /><i>moves with you.</i></h2><p>From vehicle sourcing and supply to rental support, our team helps you move with confidence.</p><Link href="/business/autos/services">EXPLORE SERVICES ↗</Link></div></article>
      </section>

      <section className="at-finance"><img src="/autos-media/IMG_0656.jpeg" alt="Vehicle financing consultation" /><div><span>04 / YOU &amp; I AUTOS FINANCE</span><h2>Make your<br /><i>next move.</i></h2><p>Explore flexible financing options designed to make your preferred vehicle more accessible. Get started with 40% of the agreed vehicle price, subject to confirmation and documentation.</p><Link href="/business/autos/services/car-financing">EXPLORE FINANCING ↗</Link></div></section>

      <section className="at-pathways"><div className="at-pathways-heading"><span className="at-redline">MORE WAYS TO MOVE / 05</span><h2>Your vehicle.<br /><i>Your next chapter.</i></h2></div><div className="at-path-grid">
        <a href="/business/autos/sell-or-trade"><img src="/autos-media/sell-or-trade.png.PNG?v=20261207-2" alt="Sell or trade your vehicle" /><span>SELL OR TRADE <b>↗</b></span></a>
        <a href="/business/autos/vehicles/brands?browse=all"><img src="/autos-media/shop-by-model.png.PNG" alt="Shop vehicles by model" /><span>SHOP BY MODEL <b>↗</b></span></a>
        <a href="/business/autos/consign"><img src="/autos-media/consign.png.PNG" alt="Consign your vehicle" /><span>CONSIGN <b>↗</b></span></a>
      </div></section>

      <section className="at-offers"><img src="/autos-media/mercedes-hero-fire.PNG" alt="Featured vehicle from You & I Autos" /><div><span>SELECTED VEHICLES / EXCLUSIVE OPPORTUNITIES</span><h2>Special offers.<br /><i>Exceptional drives.</i></h2><Link href="/business/autos/special-offers">DISCOVER CURRENT OFFERS ↗</Link></div></section>

      <footer className="at-footer" id="at-contact"><div className="at-footer-top"><div><span>THE YOU &amp; I AUTOS EXPERIENCE</span><h2>Let’s talk<br /><i>cars.</i></h2><a href="https://wa.me/2349162534308" target="_blank" rel="noreferrer">WHATSAPP ENQUIRIES ↗</a><p>+234 916 253 4308</p></div><div className="at-footer-links"><div><b>DISCOVER</b><Link href="/business/autos/vehicles/brands?condition=BRAND_NEW">New &amp; Pre-Order</Link><Link href="/business/autos/vehicles/brands?condition=FOREIGN_USED">Foreign Used</Link><Link href="/business/autos/vehicles/brands?condition=NIGERIAN_USED">Nigerian Used</Link><Link href="/business/autos/vehicles">Vehicle Collection</Link><Link href="/business/autos/videos">Video Gallery</Link></div><div><b>OUR SERVICES</b><Link href="/business/autos/services/pre-order">Pre-Order</Link><Link href="/business/autos/services/vehicle-sourcing">Vehicle Sourcing</Link><Link href="/business/autos/services/car-rentals">Car Rentals</Link><Link href="/business/autos/services/car-financing">Car Financing</Link><Link href="/business/autos/support">Customer Support</Link></div></div></div><div className="at-footer-bottom"><span>© {new Date().getFullYear()} YOU &amp; I AUTOS. ALL RIGHTS RESERVED.</span><Link href="/">A MEMBER OF YOU &amp; I GROUP OF COMPANIES ↗</Link><a href="#at-home">BACK TO TOP ↑</a></div></footer>

      <style jsx global>{`
        .autos-tablet{display:none;background:#0b0c0e;color:#f5f4f1;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .autos-tablet a{color:inherit;text-decoration:none}
        .autos-tablet button{font:inherit}
        .autos-tablet .at-nav{height:86px;padding:0 5.5vw;display:flex;align-items:center;justify-content:space-between;background:#0b0c0e;border-bottom:1px solid #ffffff20;position:relative;z-index:10}
        .autos-tablet .at-brand{display:flex;flex-direction:column;gap:4px;min-width:190px}.autos-tablet .at-brand>b,.autos-tablet .at-brand b{font:500 27px Georgia,serif;letter-spacing:2px}.autos-tablet .at-brand i{color:#c72b36}.autos-tablet .at-brand span{font-size:8px;letter-spacing:3px;color:#aaa}.autos-tablet .at-brand em{color:#c72b36;font-style:normal}
        .autos-tablet .at-nav nav{display:flex;gap:clamp(20px,3vw,42px);font-size:11px;letter-spacing:1.5px;text-transform:uppercase}.autos-tablet .at-nav nav a{color:#e7e7e7}
        .autos-tablet .at-group{border:1px solid #ffffff50;padding:13px 17px;font-size:9px;letter-spacing:1.5px;color:#fff}
        .autos-tablet .at-hero{height:clamp(720px,90vh,900px);position:relative;isolation:isolate;display:flex;align-items:center;padding:75px 8vw 190px;background:#121416}
        .autos-tablet .at-hero-backdrop{position:absolute;inset:-20px;z-index:-3;background-size:cover;background-position:center 52%;filter:blur(18px) brightness(.48);transform:scale(1.06)}
        .autos-tablet .at-hero-photo{position:absolute;inset:0;width:100%;height:100%;z-index:-2;object-fit:contain;object-position:center 54%}
        .autos-tablet .at-hero-shade{position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#07090de8 0%,#07090d9c 38%,#07090d08 78%),linear-gradient(0deg,#090b0eaa 0%,transparent 45%)}
        .autos-tablet .at-hero-content{max-width:610px;position:relative;z-index:2;margin-top:-30px}.autos-tablet .at-kicker,.autos-tablet .at-redline{font-size:9px;letter-spacing:2.4px;font-weight:700;color:#e5e5e5}.autos-tablet .at-kicker b{color:#c72b36;margin:0 8px}
        .autos-tablet .at-hero h1{font:400 clamp(56px,6.4vw,82px)/.98 Georgia,serif;letter-spacing:-2px;margin:25px 0}.autos-tablet .at-hero h1 i,.autos-tablet h2 i{font-weight:400;color:#d5d1c8}
        .autos-tablet .at-hero-content>p{font-size:15px;line-height:1.8;color:#e2e2e2;max-width:420px;margin:0 0 28px}
        .autos-tablet .at-hero-actions{display:flex;gap:13px;flex-wrap:wrap}.autos-tablet .at-red,.autos-tablet .at-outline{min-height:49px;display:inline-flex;align-items:center;justify-content:space-between;gap:28px;padding:0 19px;font-size:9px;font-weight:700;letter-spacing:1.1px}.autos-tablet .at-red{background:#bd2632}.autos-tablet .at-outline{border:1px solid #ffffffa0}
        .autos-tablet .at-hero-count{position:absolute;right:6vw;bottom:190px;font-size:9px;letter-spacing:2px;color:#ddd;display:flex;align-items:center;gap:12px}.autos-tablet .at-hero-count span{font:26px Georgia,serif;color:#fff}.autos-tablet .at-hero-count i{height:1px;width:35px;background:#bd2632}
        .autos-tablet .at-hero-switch{position:absolute;right:5.5vw;top:50%;display:flex;flex-direction:column;gap:9px}.autos-tablet .at-hero-switch button{width:38px;height:38px;border:1px solid #ffffff70;background:#101214aa;color:white;font-size:10px}.autos-tablet .at-hero-switch button[aria-pressed=true]{background:#bd2632;border-color:#bd2632}
        .autos-tablet .at-market{position:absolute;bottom:0;left:6vw;right:6vw;display:grid;grid-template-columns:1fr 1fr;background:#fff;color:#17191c;z-index:3;box-shadow:0 16px 45px #0003}
        .autos-tablet .at-market>a{padding:25px 30px 24px;display:flex;flex-direction:column;gap:10px;min-height:160px}.autos-tablet .at-market>a+a{border-left:1px solid #e5e5e5}
        .autos-tablet .at-market small{font-size:9px;letter-spacing:1.8px;color:#888}.autos-tablet .at-market strong{font:400 clamp(19px,2vw,25px)/1.25 Georgia,serif;max-width:390px}.autos-tablet .at-market span{margin-top:auto;font-size:9px;letter-spacing:1px;font-weight:800;color:#b51f2a}.autos-tablet .at-market span b{font-size:15px;margin-left:10px}
        .autos-tablet .at-collection{background:#f4f3f0;color:#17191c;padding:95px 6vw 88px}.autos-tablet .at-section-top{display:flex;justify-content:space-between;align-items:end;gap:35px}.autos-tablet .at-redline{color:#b51f2a}.autos-tablet .at-section-top h2,.autos-tablet .at-pathways-heading h2{font:500 clamp(45px,5.4vw,70px)/.98 Georgia,serif;letter-spacing:-1.7px;margin:19px 0 0}.autos-tablet .at-section-top h2 i,.autos-tablet .at-pathways-heading h2 i{color:#8b8b85}
        .autos-tablet .at-section-top>p{max-width:330px;color:#686a6c;font-size:14px;line-height:1.8;margin:0 0 5px}
        .autos-tablet .at-filter-row{display:flex;gap:28px;border-bottom:1px solid #d9d8d3;margin:48px 0 30px}.autos-tablet .at-filter-row button{padding:0 0 13px;background:none;border:0;border-bottom:2px solid transparent;color:#777;font-size:12px}.autos-tablet .at-filter-row button.active{border-color:#b51f2a;color:#17191c;font-weight:700}
        .autos-tablet .at-vehicle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px}.autos-tablet .at-vehicle{background:#fff;min-width:0}.autos-tablet .at-vehicle-image{height:clamp(240px,31vw,390px);background:#fff;position:relative;display:grid;place-items:center;padding:14px}.autos-tablet .at-vehicle-image img{width:100%;height:100%;object-fit:contain}.autos-tablet .at-vehicle-image>span{color:#999;letter-spacing:3px}.autos-tablet .at-vehicle-image>b{position:absolute;left:20px;top:17px;font-size:9px;color:#777}.autos-tablet .at-vehicle-info{padding:18px 23px 24px}.autos-tablet .at-vehicle-info>span{font-size:9px;letter-spacing:1.5px;color:#888}.autos-tablet .at-vehicle-info h3{font:400 25px Georgia,serif;margin:10px 0}.autos-tablet .at-vehicle-info>strong{font-size:16px}.autos-tablet .at-vehicle-info>a{display:flex;justify-content:space-between;border-top:1px solid #e8e8e8;margin-top:18px;padding-top:15px;color:#b51f2a;font-size:9px;letter-spacing:1.3px;font-weight:800}
        .autos-tablet .at-empty{color:#686a6c;padding:25px 0}.autos-tablet .at-all{display:flex;justify-content:center;align-items:center;gap:35px;margin:38px auto 0;padding:17px 25px;width:max-content;background:#b51f2a;color:#fff;font-size:9px;letter-spacing:1.3px;font-weight:800}
        .autos-tablet .at-film{height:clamp(430px,54vw,620px);position:relative;display:flex;align-items:center;padding:7vw;overflow:hidden;background:#090b0e}.autos-tablet .at-film video,.autos-tablet .at-film-shade{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.autos-tablet .at-film-shade{background:linear-gradient(90deg,#080a0ee8,#080a0e70 55%,#080a0e12)}.autos-tablet .at-film>div:last-child{position:relative;z-index:1}.autos-tablet .at-film>div:last-child>span,.autos-tablet .at-feature>div>span,.autos-tablet .at-finance>div>span,.autos-tablet .at-offers>div>span{font-size:9px;letter-spacing:2px;color:#ddd}.autos-tablet .at-film h2{font:400 clamp(45px,5vw,67px)/1 Georgia,serif;margin:23px 0}.autos-tablet .at-film a,.autos-tablet .at-feature a,.autos-tablet .at-finance a,.autos-tablet .at-offers a{display:inline-flex;border-bottom:1px solid #c72b36;padding:0 0 12px;font-size:10px;font-weight:800;letter-spacing:1.3px}
        .autos-tablet .at-feature-pair{display:grid;grid-template-columns:1fr 1fr;background:#111}.autos-tablet .at-feature{height:clamp(470px,57vw,650px);position:relative;overflow:hidden;display:flex;align-items:end;padding:45px}.autos-tablet .at-feature>img,.autos-tablet .at-finance>img,.autos-tablet .at-offers>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.autos-tablet .at-feature:after,.autos-tablet .at-finance:after,.autos-tablet .at-offers:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#050608ed,#05060852 55%,#05060815)}.autos-tablet .at-feature>div,.autos-tablet .at-finance>div,.autos-tablet .at-offers>div{position:relative;z-index:1;max-width:430px}.autos-tablet .at-feature h2,.autos-tablet .at-finance h2,.autos-tablet .at-offers h2{font:400 clamp(38px,4.3vw,56px)/1 Georgia,serif;margin:17px 0}.autos-tablet .at-feature p,.autos-tablet .at-finance p{font-size:13px;line-height:1.8;color:#eee;max-width:390px;margin:0 0 23px}
        .autos-tablet .at-finance{min-height:530px;position:relative;display:flex;align-items:center;padding:70px 8vw;overflow:hidden}.autos-tablet .at-finance>img{object-position:center 58%;filter:brightness(.63)}.autos-tablet .at-finance:after{background:linear-gradient(90deg,#07090df0,#07090d9c 55%,#07090d20)}.autos-tablet .at-finance>div{max-width:530px}.autos-tablet .at-finance p{font-size:14px;line-height:1.85}
        .autos-tablet .at-pathways{background:#f3f2ef;color:#17191c;padding:85px 6vw}.autos-tablet .at-pathways-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:34px}.autos-tablet .at-pathways-heading h2{font-size:clamp(39px,4vw,55px)}.autos-tablet .at-path-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.autos-tablet .at-path-grid a{height:clamp(230px,29vw,350px);position:relative;overflow:hidden;background:#222}.autos-tablet .at-path-grid img{width:100%;height:100%;object-fit:cover;transition:transform .4s}.autos-tablet .at-path-grid a:after{content:"";position:absolute;inset:35% 0 0;background:linear-gradient(transparent,#000b)}.autos-tablet .at-path-grid a>span{position:absolute;z-index:1;bottom:20px;left:20px;right:20px;display:flex;justify-content:space-between;color:#fff;font-size:11px;letter-spacing:1.5px;font-weight:800}
        .autos-tablet .at-offers{height:clamp(420px,48vw,560px);position:relative;display:flex;align-items:center;padding:7vw;overflow:hidden}.autos-tablet .at-offers>img{filter:brightness(.6)}.autos-tablet .at-offers:after{background:linear-gradient(90deg,#080a0de8,#080a0d50)}.autos-tablet .at-offers h2{font-size:clamp(48px,5vw,68px)}
        .autos-tablet .at-footer{background:#080a0d;padding:65px 6vw 20px}.autos-tablet .at-footer-top{display:grid;grid-template-columns:.9fr 1.1fr;gap:50px;padding-bottom:48px}.autos-tablet .at-footer-top>div:first-child>span{font-size:9px;letter-spacing:2px;color:#aaa}.autos-tablet .at-footer h2{font:400 56px/1 Georgia,serif;margin:20px 0}.autos-tablet .at-footer h2 i{color:#c72b36}.autos-tablet .at-footer-top>div:first-child>a{font-size:10px;letter-spacing:1.4px;border-bottom:1px solid #c72b36;padding-bottom:10px}.autos-tablet .at-footer-top>div:first-child>p{color:#aaa;font-size:13px}.autos-tablet .at-footer-links{display:grid;grid-template-columns:1fr 1fr;gap:35px;padding-top:20px}.autos-tablet .at-footer-links>div{display:flex;flex-direction:column;gap:14px}.autos-tablet .at-footer-links b{font-size:9px;letter-spacing:2px;color:#c72b36;margin-bottom:7px}.autos-tablet .at-footer-links a{font-size:12px;color:#ddd}.autos-tablet .at-footer-bottom{border-top:1px solid #ffffff30;padding-top:20px;display:flex;justify-content:space-between;gap:20px;color:#999;font-size:9px;letter-spacing:.8px}
        @media (min-width:721px) and (max-width:1366px) and (hover:none) and (pointer:coarse){.autos-tablet{display:block!important}.autos-fresh{display:none!important}}
        @media (min-width:721px) and (max-width:1366px) and (hover:none) and (pointer:coarse) and (orientation:portrait){.autos-tablet .at-nav{height:78px;padding:0 4vw}.autos-tablet .at-nav nav{gap:18px;font-size:9px}.autos-tablet .at-group{padding:10px 12px;font-size:8px}.autos-tablet .at-hero{height:clamp(790px,88svh,940px);padding:80px 7vw 205px}.autos-tablet .at-hero-photo{object-position:center 55%}.autos-tablet .at-hero-content{max-width:70%;margin-top:-45px}.autos-tablet .at-hero h1{font-size:clamp(55px,7vw,76px)}.autos-tablet .at-market{left:4vw;right:4vw}.autos-tablet .at-market>a{min-height:174px;padding:22px}.autos-tablet .at-section-top{align-items:start;flex-direction:column;gap:16px}.autos-tablet .at-section-top>p{max-width:520px}.autos-tablet .at-vehicle-grid{gap:18px}.autos-tablet .at-vehicle-image{height:clamp(245px,34vw,370px)}.autos-tablet .at-feature{height:500px;padding:28px}.autos-tablet .at-finance{min-height:490px}.autos-tablet .at-pathways-heading{align-items:start;flex-direction:column;gap:15px}.autos-tablet .at-path-grid{gap:10px}.autos-tablet .at-path-grid a{height:250px}.autos-tablet .at-footer-top{gap:25px}}
        @media (min-width:721px) and (max-width:1366px) and (hover:none) and (pointer:coarse) and (orientation:landscape){.autos-tablet .at-hero{height:clamp(650px,88svh,800px)}.autos-tablet .at-hero-content{max-width:53%;margin-top:-10px}.autos-tablet .at-hero h1{font-size:clamp(48px,5vw,66px)}.autos-tablet .at-market>a{min-height:145px}.autos-tablet .at-section-top{align-items:end}.autos-tablet .at-vehicle-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.autos-tablet .at-vehicle-image{height:clamp(210px,23vw,300px)}.autos-tablet .at-feature{height:clamp(440px,52vw,570px);padding:35px}.autos-tablet .at-path-grid a{height:clamp(220px,24vw,300px)}}
        @media (prefers-reduced-motion:reduce){.autos-tablet *{scroll-behavior:auto!important;transition:none!important}}
      `}</style>
    </div>
  );
}
