"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  trim: string | null;
  vehicleType: string;
  priceKobo: string;
  images: { url: string; altText: string | null }[];
};

const WA = "https://wa.me/2349162534308?text=";
const vehicleMessage = (message: string) => WA + encodeURIComponent("Hello You & I Autos, " + message);

export default function AutosExperiencePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activeModel, setActiveModel] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/vehicles?business=autos", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Inventory unavailable");
        return response.json();
      })
      .then((data) => { if (active) setVehicles(data.vehicles ?? []); })
      .catch(() => { if (active) setVehicles([]); });
    return () => { active = false; };
  }, []);

  const models = vehicles.slice(0, 8);
  const selectedModel = models.length ? models[activeModel % models.length] : null;
  const moveModel = (direction: number) => {
    if (!models.length) return;
    setActiveModel((current) => (current + direction + models.length) % models.length);
  };

  return (
    <main className="autos-experience">
      <header className="ae-nav">
        <Link href="/business/autos" className="ae-menu-link"><span aria-hidden="true">☰</span> Menu</Link>
        <a className="ae-search-link" href="/business/autos/vehicles">⌕ Search</a>
        <Link href="/business/autos" className="ae-wordmark" aria-label="You & I Autos home"><span>YOU <i>&amp;</i> I</span><small>AUTOS</small></Link>
        <a className="ae-contact-link" href={vehicleMessage("I would like to contact your team.")} target="_blank" rel="noreferrer">Contact</a>
        <Link className="ae-inventory-link" href="/business/autos/vehicles">View Inventory ↗</Link>
      </header>

      <section className="ae-image-panel ae-new" aria-labelledby="ae-new-title">
        <img className="ae-panel-image ae-new-image" src="/autos-media/mercedes-hero-blue-original.PNG" alt="Luxury vehicle from You & I Autos" />
        <div className="ae-panel-shade" />
        <div className="ae-panel-copy ae-new-copy">
          <h1 id="ae-new-title">New &amp; Pre-owned</h1>
          <p>Explore our curated selection of available vehicles and discover your next drive.</p>
          <Link href="/business/autos/vehicles" className="ae-pill">View Inventory <span>↗</span></Link>
        </div>
      </section>

      <section className="ae-image-panel ae-service" aria-labelledby="ae-service-title">
        <img className="ae-panel-image" src="/autos-media/IMG_9850.jpeg" alt="Premium vehicle interior and driving experience" />
        <div className="ae-panel-shade" />
        <div className="ae-panel-copy">
          <h2 id="ae-service-title">Service</h2>
          <p>From vehicle sourcing and supply to rental support, our team helps you make your next move with confidence.</p>
          <a className="ae-pill" href={vehicleMessage("I would like to schedule an appointment to discuss your services.")} target="_blank" rel="noreferrer">Schedule Appointment <span>↗</span></a>
        </div>
      </section>

      <section className="ae-financing" aria-labelledby="ae-financing-title">
        <img className="ae-panel-image" src="/autos-media/IMG_0656.jpeg" alt="Vehicle financing consultation" />
        <div className="ae-panel-shade" />
        <div className="ae-financing-copy">
          <p className="ae-small-label">YOU &amp; I AUTOS FINANCE</p>
          <h2 id="ae-financing-title">Financing</h2>
          <p>Explore flexible financing options designed to make your preferred vehicle more accessible. Get started with 40% of the agreed vehicle price, subject to confirmation and documentation.</p>
          <a className="ae-pill" href="/business/autos/services/car-financing">Apply Now <span>↗</span></a>
        </div>
      </section>

      <section className="ae-pathways" aria-label="Vehicle services">
        {[
          { title: "Sell or Trade", image: models[0]?.images?.[0]?.url || "/autos-media/mercedes-hero-blue-original.PNG", alt: "Vehicle available through You & I Autos", href: vehicleMessage("I would like to sell or trade in my vehicle.") },
          { title: "Shop by model", image: models[1]?.images?.[0]?.url || "/autos-media/mercedes-hero-fire-portrait.PNG", alt: "Vehicle from the You & I Autos collection", href: "/business/autos/vehicles" },
          { title: "Consign", image: models[2]?.images?.[0]?.url || "/autos-media/mercedes-hero-blue-portrait.webp", alt: "Vehicle from the You & I Autos collection", href: vehicleMessage("I would like to discuss consigning my vehicle.") }
        ].map((item) => (
          <a className="ae-pathway-card" href={item.href} key={item.title} target={item.href.startsWith("https://") ? "_blank" : undefined} rel={item.href.startsWith("https://") ? "noreferrer" : undefined}>
            <img src={item.image} alt={item.alt} />
            <span>{item.title}</span>
          </a>
        ))}
      </section>

      <section className="ae-offers">
        <img src="/autos-media/mercedes-hero-fire.PNG" alt="Featured vehicle from You & I Autos" />
        <div className="ae-offers-shade" />
        <div className="ae-offers-copy">
          <p className="ae-small-label">SELECTED VEHICLES • EXCLUSIVE OPPORTUNITIES</p>
          <h2>Special Offers</h2>
          <a className="ae-pill" href={vehicleMessage("Please share your current vehicle offers.")} target="_blank" rel="noreferrer">Get Offer <span>↗</span></a>
        </div>
      </section>

      <section className="ae-model-range" aria-labelledby="ae-model-title">
        <div className="ae-model-backdrop" />
        <div className="ae-model-heading"><span>YOU &amp; I AUTOS</span><h2 id="ae-model-title">Explore our vehicle<br />model range</h2></div>
        {selectedModel ? (
          <div className="ae-model-stage">
            <button className="ae-model-arrow ae-prev" onClick={() => moveModel(-1)} aria-label="Previous vehicle">‹</button>
            <img src={selectedModel.images[0]?.url || "/autos-media/mercedes-hero-blue-original.PNG"} alt={selectedModel.year + " " + selectedModel.make + " " + selectedModel.model} />
            <button className="ae-model-arrow ae-next" onClick={() => moveModel(1)} aria-label="Next vehicle">›</button>
          </div>
        ) : (
          <div className="ae-model-empty"><p>Our latest vehicle collection is being prepared.</p><Link href="/business/autos/vehicles">View Inventory ↗</Link></div>
        )}
        {selectedModel && (
          <div className="ae-model-details">
            <span className="ae-model-index">{String(activeModel + 1).padStart(2, "0")} / {String(models.length).padStart(2, "0")}</span>
            <div><h3>{selectedModel.make} {selectedModel.model}</h3><p>{selectedModel.year}{selectedModel.trim ? " • " + selectedModel.trim : ""} • {selectedModel.vehicleType}</p></div>
            <div className="ae-model-actions"><Link href={"/business/autos/vehicles/" + encodeURIComponent(selectedModel.id)}>More</Link><Link href="/business/autos/vehicles">Explore</Link></div>
          </div>
        )}
      </section>

      <footer className="ae-footer"><Link href="/business/autos">YOU &amp; I AUTOS</Link><Link href="/">YOU &amp; I GROUP OF COMPANIES</Link></footer>

      <style>{`
        .autos-experience{background:#050506;color:#fff;min-height:100vh;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .autos-experience *{box-sizing:border-box}
        .ae-nav{height:64px;position:absolute;z-index:5;top:0;left:0;width:100%;display:flex;align-items:center;gap:22px;padding:0 clamp(18px,3.2vw,48px);background:linear-gradient(180deg,rgba(0,0,0,.42),transparent);font-size:12px}
        .ae-nav a{color:#fff;text-decoration:none;white-space:nowrap}
        .ae-menu-link,.ae-search-link{display:flex;align-items:center;gap:7px}
        .ae-wordmark{position:absolute;left:50%;top:9px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;line-height:1}
        .ae-wordmark>span{font-size:17px;letter-spacing:3px;font-weight:700}
        .ae-wordmark i{font-style:normal;font-family:Georgia,serif;font-weight:400}
        .ae-wordmark small{font-size:8px;letter-spacing:4px;margin-top:5px}
        .ae-contact-link{margin-left:auto}
        .ae-inventory-link{margin-left:12px}
        .ae-image-panel,.ae-financing,.ae-offers{position:relative;min-height:690px;height:min(92vh,900px);background:#09090b;overflow:hidden}
        .ae-panel-image,.ae-offers>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
        .ae-new-image{object-position:center 44%}
        .ae-panel-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.13) 74%),linear-gradient(0deg,rgba(0,0,0,.7),transparent 65%)}
        .ae-panel-copy{position:absolute;left:clamp(28px,3.3vw,56px);bottom:clamp(45px,8vh,90px);max-width:520px}
        .ae-panel-copy h1,.ae-panel-copy h2,.ae-financing-copy h2,.ae-offers-copy h2{font-size:clamp(34px,4vw,52px);font-weight:400;letter-spacing:-1.7px;margin:0 0 12px}
        .ae-panel-copy p,.ae-financing-copy>p:not(.ae-small-label){font-size:14px;line-height:1.65;color:rgba(255,255,255,.78);max-width:420px;margin:0 0 22px}
        .ae-pill{display:inline-flex;align-items:center;gap:16px;border:1px solid rgba(255,255,255,.26);border-radius:30px;padding:11px 17px;background:rgba(142,99,68,.48);color:#fff;text-decoration:none;font-size:11px}
        .ae-pill span{font-size:14px}
        .ae-financing{min-height:560px;height:72vh}
        .ae-financing>img{object-position:center 55%}
        .ae-financing .ae-panel-shade{background:linear-gradient(90deg,rgba(0,0,0,.78),rgba(0,0,0,.1)),linear-gradient(0deg,rgba(0,0,0,.65),transparent)}
        .ae-financing-copy{position:absolute;left:clamp(28px,3.3vw,56px);bottom:58px;max-width:500px}
        .ae-small-label{font-size:10px;letter-spacing:2.2px;color:#c5a18a;margin:0 0 13px}
        .ae-pathways{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:18px 1.5vw;background:#050506}
        .ae-pathway-card{height:390px;position:relative;display:block;overflow:hidden;color:#fff;text-decoration:none;background:#171719}
        .ae-pathway-card:after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(0,0,0,.78))}
        .ae-pathway-card img{width:100%;height:100%;object-fit:cover;transition:transform .5s ease}
        .ae-pathway-card:hover img{transform:scale(1.035)}
        .ae-pathway-card span{position:absolute;z-index:1;bottom:24px;left:0;width:100%;text-align:center;font-size:clamp(19px,2vw,26px);font-weight:400}
        .ae-offers{height:680px;min-height:560px}
        .ae-offers>img{object-position:center 58%}
        .ae-offers-shade{position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,.12) 60%,rgba(0,0,0,.2))}
        .ae-offers-copy{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);width:min(90%,620px);text-align:center}
        .ae-offers-copy h2{margin-bottom:20px}
        .ae-model-range{position:relative;min-height:720px;padding:65px 22px 50px;text-align:center;background:#09090b;overflow:hidden}
        .ae-model-backdrop{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 70%,rgba(126,77,51,.24),transparent 52%),linear-gradient(180deg,#08090b,#15100e 60%,#08090b)}
        .ae-model-heading,.ae-model-stage,.ae-model-details,.ae-model-empty{position:relative;z-index:1}
        .ae-model-heading>span{font-size:10px;letter-spacing:3px;color:#b9a18f}
        .ae-model-heading h2{font-size:clamp(29px,4vw,44px);line-height:1.15;font-weight:400;margin:12px 0 20px}
        .ae-model-stage{height:390px;display:flex;align-items:center;justify-content:center;max-width:1050px;margin:0 auto}
        .ae-model-stage img{width:78%;height:100%;object-fit:contain;filter:drop-shadow(0 25px 24px rgba(0,0,0,.7))}
        .ae-model-arrow{position:absolute;top:50%;transform:translateY(-50%);width:42px;height:42px;border:1px solid rgba(255,255,255,.35);border-radius:50%;background:rgba(255,255,255,.08);color:#fff;font-size:27px;cursor:pointer}
        .ae-prev{left:2%}.ae-next{right:2%}
        .ae-model-details{display:flex;align-items:center;justify-content:center;gap:30px;margin-top:8px}
        .ae-model-index{font-size:10px;color:#bca38f;letter-spacing:2px}
        .ae-model-details h3{font-size:22px;font-weight:400;margin:0 0 6px;text-transform:uppercase}
        .ae-model-details p{font-size:11px;color:#aaa;margin:0}
        .ae-model-actions{display:flex;gap:10px}
        .ae-model-actions a,.ae-model-empty a{padding:10px 20px;border:1px solid rgba(255,255,255,.3);border-radius:24px;color:#fff;text-decoration:none;font-size:11px}
        .ae-model-actions a:last-child{background:#9c755b;border-color:#9c755b}
        .ae-model-empty{padding:95px 10px 70px;color:#ccc}.ae-model-empty p{margin-bottom:22px}
        .ae-footer{display:flex;justify-content:space-between;gap:20px;padding:28px clamp(20px,4vw,55px);border-top:1px solid rgba(255,255,255,.12);font-size:10px;letter-spacing:2px}
        .ae-footer a{color:#c8b5a7;text-decoration:none}
        @media(max-width:700px){
          .ae-nav{height:54px;padding:0 17px;gap:13px;font-size:10px}
          .ae-wordmark{top:10px}.ae-wordmark>span{font-size:13px;letter-spacing:2px}.ae-wordmark small{font-size:7px}
          .ae-contact-link{display:none}.ae-inventory-link{margin-left:auto}
          .ae-image-panel{height:74vh;min-height:590px;max-height:760px}
          .ae-new-image{object-position:53% center}
          .ae-panel-shade{background:linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,.12)),linear-gradient(0deg,rgba(0,0,0,.78),transparent 75%)}
          .ae-panel-copy{left:25px;right:22px;bottom:48px}
          .ae-panel-copy h1,.ae-panel-copy h2,.ae-financing-copy h2,.ae-offers-copy h2{font-size:36px;letter-spacing:-1px}
          .ae-panel-copy p,.ae-financing-copy>p:not(.ae-small-label){font-size:12px;max-width:360px}
          .ae-financing{height:64vh;min-height:510px;max-height:650px}
          .ae-financing-copy{left:25px;right:22px;bottom:45px}
          .ae-pathways{gap:8px;padding:14px 10px}
          .ae-pathway-card{height:220px}
          .ae-pathway-card span{font-size:14px;bottom:17px}
          .ae-offers{height:560px;min-height:500px}
          .ae-offers-copy{bottom:11%}
          .ae-model-range{min-height:610px;padding:48px 12px 40px}
          .ae-model-heading h2{font-size:29px}
          .ae-model-stage{height:300px}
          .ae-model-stage img{width:84%}
          .ae-model-arrow{width:34px;height:34px;font-size:23px}
          .ae-model-details{flex-wrap:wrap;gap:13px;margin-top:4px}
          .ae-model-details h3{font-size:18px}
          .ae-model-index{width:100%}
          .ae-model-actions{width:100%;justify-content:center}
          .ae-footer{flex-direction:column;align-items:center;text-align:center;font-size:9px}
        }
      `}</style>
    </main>
  );
}
