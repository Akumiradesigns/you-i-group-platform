"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const MEDIA_BASE = "/autos-media/";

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
    image: `${MEDIA_BASE}mercedes-hero-fire.PNG`,
    primary: "Book A Test Drive",
    primaryHref: "https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20book%20a%20test%20drive.",
    secondary: "Explore Vehicles",
    secondaryHref: "#buy-vehicle"
  },
  {
    eyebrow: "YOU & I AUTOS  •  VEHICLE SOURCING, SUPPLY & RENTAL",
    title: <>Find the right car.<br /><em>Make your next move.</em></>,
    copy: "Vehicle sourcing, supply and rental services, alongside a carefully presented vehicle marketplace.",
    image: `${MEDIA_BASE}mercedes-hero-blue-original.PNG`,
    primary: "Explore Services",
    primaryHref: "#autos-service-page",
    secondary: "Browse Vehicles",
    secondaryHref: "#buy-vehicle"
  }
];

const categories = ["Popular", "SUV", "Sedan", "Pickup", "EV / Hybrid"];

export default function AutosHomepage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState("Popular");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const vehicleTracksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    vehicleTracksRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [category]);

  useEffect(() => {
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let isVisible = false;
    let disposed = false;

    // Safari only reliably starts inline autoplay when the muted video is
    // actually visible. Retry on entry into view instead of showing a player.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const startPlayback = () => {
      if (disposed || !isVisible || document.visibilityState === "hidden") return;
      video.muted = true;
      video.defaultMuted = true;
      const attempt = video.play();
      if (attempt && typeof attempt.then === "function") {
        attempt.then(() => {
          if (!disposed && !video.paused) video.classList.add("is-playing");
        }).catch(() => {
          // Keep the poster visible when autoplay is denied; never expose
          // the browser's native play overlay as part of the page design.
          video.classList.remove("is-playing");
        });
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) startPlayback();
    }, { threshold: 0.15 });

    const onPlaying = () => video.classList.add("is-playing");
    const onPause = () => video.classList.remove("is-playing");
    const onError = () => video.classList.remove("is-playing");
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") startPlayback();
    };

    observer.observe(video);
    video.addEventListener("loadedmetadata", startPlayback);
    video.addEventListener("loadeddata", startPlayback);
    video.addEventListener("canplay", startPlayback);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("error", onError);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pageshow", startPlayback);

    return () => {
      disposed = true;
      observer.disconnect();
      video.removeEventListener("loadedmetadata", startPlayback);
      video.removeEventListener("loadeddata", startPlayback);
      video.removeEventListener("canplay", startPlayback);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pageshow", startPlayback);
    };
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
    if (category === "Popular") return vehicles;
    const key = category === "EV / Hybrid" ? "electric" : category.toLowerCase();
    return vehicles.filter((vehicle) => {
      const type = vehicle.vehicleType.toLowerCase();
      const fuel = (vehicle.fuelType ?? "").toLowerCase();
      return category === "EV / Hybrid" ? fuel.includes("electric") || fuel.includes("hybrid") : type.includes(key);
    });
  }, [vehicles, category]);

  const vehicleRows = useMemo(
    () => Array.from({ length: Math.ceil(visibleVehicles.length / 3) }, (_, row) => visibleVehicles.slice(row * 3, row * 3 + 3)),
    [visibleVehicles]
  );

  return (
    <main className="autos-fresh">
      <section className="af-hero" id="autos-home">
        <div className="af-top">
          <Link className="af-wordmark" href="/business/autos" aria-label="You & I Autos home"><span className="af-wordmark-main">YOU <i>&amp;</i> I</span><span className="af-wordmark-sub">AUTOS <b>•</b> LUXURY MOTORS</span></Link>
          <Link className="af-group-home" href="/" aria-label="Go to You & I Group home"><span aria-hidden="true">⌂</span><b>GROUP HOME</b></Link>
          <button className="af-menu" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}><span/><span/><span/></button>
          <nav className={menuOpen ? "af-nav is-open" : "af-nav"} aria-label="Main navigation">
            <a href="#autos-home" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#autos-service-page" onClick={() => setMenuOpen(false)}>Services</a>
            <a href="#buy-vehicle" onClick={() => setMenuOpen(false)}>Vehicles</a>
            <a href="#autos-contact" onClick={() => setMenuOpen(false)}>Contact</a>
            <Link href="/business/autos/support" onClick={() => setMenuOpen(false)}>Customer Support</Link>
            <Link className="af-nav-group" href="/" onClick={() => setMenuOpen(false)}>You &amp; I Group Home ↗</Link>
          </nav>
        </div>

        <div className="af-slides">
          {slides.map((item, index) => (
            <article className={`${index === slide ? "af-slide active" : "af-slide"}${index === 0 ? " af-slide-first" : ""}`} key={item.eyebrow} aria-hidden={index !== slide}>
<picture className={index === 0 ? "af-slide-picture af-slide-picture-first" : "af-slide-picture"}>
                {index === 0 && <source media="(max-width: 720px)" srcSet={`${MEDIA_BASE}mercedes-hero-fire-portrait.PNG`} />}
                <img className={index === 0 ? "af-slide-image af-slide-image-first" : "af-slide-image af-slide-image-second"} src={item.image} alt={index === 0 ? "Mercedes-Benz luxury sports car against a dramatic fire-lit backdrop" : "Luxury vehicle in a blue-lit showroom"} />
              </picture>
              {index === 0 ? (
                <>
                  <div className="af-slide-shade" />
                  <div className="af-copy">
                    <p className="af-eyebrow">{item.eyebrow}</p>
                    <h1>{item.title}</h1>
                    <p className="af-description">{item.copy}</p>
                    <div className="af-actions"><a className="af-primary" href={item.primaryHref}>{item.primary}<span>↗</span></a><a className="af-secondary" href={item.secondaryHref}>{item.secondary}<span>→</span></a></div>
                  </div>
                </>
              ) : null}
            </article>
          ))}
        </div>
        <div className="af-indicators" aria-label="Choose hero slide">
          {slides.map((item, index) => <button key={item.eyebrow} aria-label={`Show slide ${index + 1}`} aria-current={slide === index ? "true" : undefined} className={slide === index ? "selected" : ""} onClick={() => setSlide(index)} />)}
        </div>
        <div className="af-market-panels">
          <article className="af-market-card">
            <div className="af-market-text">
              <small>BRAND NEW &amp; PRE-ORDER</small>
              <strong>Be first to discover the latest arrivals and reserve your next drive</strong>
              <a className="af-market-action" href="/business/autos/vehicles/brands?condition=BRAND_NEW">Explore New Arrivals <b aria-hidden="true">→</b></a>
            </div>
          </article>
          <article className="af-market-card">
            <div className="af-market-text">
              <small>FOREIGN USED</small>
              <strong>Explore carefully selected foreign-used vehicles, ready for the road</strong>
              <a className="af-market-action" href="/business/autos/vehicles/brands?condition=FOREIGN_USED">Explore Foreign Used <b aria-hidden="true">→</b></a>
            </div>
          </article>
        </div>
  
    </section>



      <section className="af-catalogue" id="buy-vehicle" aria-labelledby="af-catalogue-title">
        <div className="af-model-heading">
          <span>YOU &amp; I AUTOS</span>
          <h2 id="af-catalogue-title">Explore our vehicle<br />model range</h2>

        </div>
        {loading ? <p className="af-empty">Loading available vehicles…</p> : visibleVehicles.length ? (
          <div className="af-catalogue-carousel" ref={vehicleTracksRef} aria-label="Swipe through available vehicles">
            {visibleVehicles.map((vehicle, index) => {
              const vehicleName = [vehicle.make, vehicle.model, vehicle.trim]
                .filter((part) => part != null && part.trim() !== String(vehicle.year))
                .join(" ")
                .replace(new RegExp("\\s+" + vehicle.year + "$"), "");
              return (
                <article className="af-catalogue-slide" key={vehicle.id}>
                  <div className="af-catalogue-image">
                    {vehicle.images[0]?.url ? (
                      <img src={vehicle.images[0].url} alt={vehicle.images[0].altText || (vehicle.year + " " + vehicleName)} loading={index > 1 ? "lazy" : "eager"} />
                    ) : <div className="af-catalogue-no-image">YOU &amp; I AUTOS</div>}
                    <button className="af-catalogue-arrow af-catalogue-prev" type="button" onClick={() => {
                      const track = vehicleTracksRef.current;
                      const first = track?.querySelector<HTMLElement>(".af-catalogue-slide");
                      if (track && first) track.scrollBy({ left: -(first.offsetWidth), behavior: "smooth" });
                    }} aria-label="Previous vehicle">‹</button>
                    <button className="af-catalogue-arrow af-catalogue-next" type="button" onClick={() => {
                      const track = vehicleTracksRef.current;
                      const first = track?.querySelector<HTMLElement>(".af-catalogue-slide");
                      if (track && first) track.scrollBy({ left: first.offsetWidth, behavior: "smooth" });
                    }} aria-label="Next vehicle">›</button>
                  </div>
                  <div className="af-catalogue-details">
                    <span className="af-catalogue-index">{String(index + 1).padStart(2, "0")} / {String(visibleVehicles.length).padStart(2, "0")}</span>
                    <h3>{vehicleName} {vehicle.year}</h3>
                    <p>{vehicle.year} • {vehicle.vehicleType}</p>
                    <strong className="af-catalogue-price">{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(vehicle.priceKobo) / 100)}</strong>
                    <div className="af-catalogue-actions">
                      <Link href={"/business/autos/vehicles/" + encodeURIComponent(vehicle.id)}>More</Link>
                      <Link href={"/business/autos/vehicles/brands?condition=" + (vehicle.condition.toLowerCase().includes("foreign") ? "FOREIGN_USED" : vehicle.condition.toLowerCase().includes("nigerian") ? "NIGERIAN_USED" : "BRAND_NEW")}>Explore</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : <p className="af-empty">Our latest vehicle collection is being prepared. Contact our team if you need help sourcing a particular vehicle.</p>}
        <Link className="af-model-explore-more" href="/business/autos/vehicles/brands?browse=all">Explore More <span>→</span></Link>
      </section>

      <section className="af-video" id="vehicle-videos">
        <div className="af-video-poster" aria-hidden="true" />
        <video ref={videoRef} className="af-video-bg" autoPlay muted loop playsInline controls={false} disablePictureInPicture disableRemotePlayback controlsList="nodownload noplaybackrate noremoteplayback" tabIndex={-1} preload="auto" aria-label="Premium AI automotive cinematic commercial showing a luxury vehicle"><source src="https://media.contra.com/video/upload/fl_progressive/q_auto%3Abest%2Cw_1300/cvqhmqhii7owr1ownvmr.mp4" type="video/mp4" /></video>
        <div className="af-video-shade" />
      </section>
      <div className="af-video-cta"><Link href="/business/autos/videos">Discover More <span>↗</span></Link></div>

      <section className="ae-image-panel ae-new" aria-labelledby="ae-new-title">
        <img className="ae-panel-image ae-new-image" src="/autos-media/new-and-pre-order.png.PNG" alt="Luxury vehicle from You & I Autos" />
        <div className="ae-panel-shade" />
        <div className="ae-panel-copy ae-new-copy">
          <h2 id="ae-new-title">New &amp; Pre-owned</h2>
          <p>Explore our curated selection of available vehicles and discover your next drive.</p>
          <Link href="/business/autos/vehicles" className="ae-pill">View Inventory <span>↗</span></Link>
        </div>
      </section>

      <section className="ae-image-panel ae-service" aria-labelledby="ae-service-title">
        <img className="ae-panel-image" src="/autos-media/services.png.PNG" alt="Premium vehicle interior and driving experience" />
        <div className="ae-panel-shade" />
        <div className="ae-panel-copy">
          <h2 id="ae-service-title">Service</h2>
          <p>From vehicle sourcing and supply to rental support, our team helps you make your next move with confidence.</p>
          <Link className="ae-pill" href="/business/autos/services">Explore Our Services <span>↗</span></Link>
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
          { title: "Sell or Trade", image: "/autos-media/sell-or-trade.png.PNG?v=20261207-2", alt: "Vehicle available through You & I Autos", href: "/business/autos/sell-or-trade" },
          { title: "Shop by model", image: "/autos-media/shop-by-model.png.PNG", alt: "Vehicle from the You & I Autos collection", href: "/business/autos/vehicles/brands?browse=all" },
          { title: "Consign", image: "/autos-media/consign.png.PNG", alt: "Vehicle from the You & I Autos collection", href: "/business/autos/consign" }
        ].map((item) => (
          <a className={item.title === "Consign" ? "ae-pathway-card ae-pathway-card-consign" : "ae-pathway-card"} href={item.href} key={item.title} target={item.href.startsWith("https://") ? "_blank" : undefined} rel={item.href.startsWith("https://") ? "noreferrer" : undefined}>
            <img src={item.image} alt={item.alt} className={item.title === "Consign" ? "ae-consign-image" : undefined} />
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
          <a className="ae-pill" href="/business/autos/special-offers" target="_blank" rel="noreferrer">Get Offer <span>↗</span></a>
        </div>
      </section>

      <footer className="af-footer" id="autos-footer">
        <div className="af-footer-shell">
          <div className="af-footer-topline"><span>THE YOU &amp; I AUTOS EXPERIENCE</span><span>DRIVE WITH CONFIDENCE <i>—</i> ARRIVE IN STYLE</span></div>
          <div className="af-footer-main">
            <div className="af-footer-brand af-footer-assistance">
              <span className="af-footer-contact-kicker">PERSONAL ASSISTANCE</span>
              <h3>LET’S TALK CARS.</h3>
              <p className="af-footer-intro">Have a vehicle in mind? Let’s find the right one for you.</p>
              <a className="af-footer-phone" href="tel:+2349162534308">+234 916 253 4308</a>
              <a className="af-footer-contact-link" href="https://wa.me/2349162534308" target="_blank" rel="noreferrer"><span className="af-footer-whatsapp-dot">↗</span> WhatsApp enquiries</a>
            </div>
            <div className="af-footer-directory">
              <nav className="af-footer-links" aria-label="Explore You & I Autos"><h3>DISCOVER</h3><Link href="/business/autos/vehicles/brands?condition=BRAND_NEW">New &amp; Pre-Order</Link><Link href="/business/autos/vehicles/brands?condition=FOREIGN_USED">Foreign Used</Link><Link href="/business/autos/vehicles/brands?condition=NIGERIAN_USED">Nigerian Used</Link><Link href="/business/autos/vehicles">Vehicle Collection</Link><Link href="/business/autos/videos">The Video Gallery</Link></nav>
              <nav className="af-footer-links" aria-label="You & I Autos services"><h3>OUR SERVICES</h3><Link href="/business/autos/services/pre-order">Pre-Order</Link><Link href="/business/autos/services/vehicle-sourcing">Vehicle Sourcing</Link><Link href="/business/autos/services/car-rentals">Car Rentals</Link><Link href="/business/autos/services/car-financing">Car Financing</Link></nav>
            </div>

          </div>
          <div className="af-footer-bottom"><span>© {new Date().getFullYear()} YOU &amp; I AUTOS. ALL RIGHTS RESERVED.</span><Link href="/">A MEMBER OF YOU &amp; I GROUP OF COMPANIES</Link><button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button></div>
        </div>
      </footer>

      <style jsx global>{`
        .autos-fresh{background:#090b0e;color:#f4f1eb;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .autos-fresh a{color:inherit;text-decoration:none}
        .af-hero{height:min(900px,92svh);min-height:700px;position:relative;margin-bottom:132px;background:#090b0e;color:#fff}
        .af-top{position:fixed;z-index:100;top:0;left:0;right:0;height:92px;padding:0 clamp(22px,5vw,76px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff25;background:rgba(8,10,13,.94);backdrop-filter:blur(12px)}
        .af-top img{width:142px;height:70px;object-fit:contain;display:block;filter:drop-shadow(0 5px 14px #0008)}
        .af-group-home{display:inline-flex;align-items:center;gap:8px;margin-left:auto;margin-right:clamp(18px,3vw,38px);padding:11px 15px;border:1px solid #c9a65c99;color:#f2d99f!important;background:linear-gradient(135deg,#ffffff0c,#ffffff03);font-size:10px;font-weight:800;letter-spacing:1.4px;white-space:nowrap;transition:background .2s ease,border-color .2s ease}
        .af-group-home span{font-size:18px;line-height:1}
        .af-group-home:hover{background:#c9a65c1c;border-color:#d7b86f}
        .af-nav-group{padding:10px 14px;border:1px solid #c9a65c88;color:#f2d99f!important}
        .af-nav{display:flex;gap:clamp(22px,3.4vw,52px);align-items:center;font-size:12px;letter-spacing:1.5px;text-transform:uppercase}
        .af-nav a{color:#fff!important;opacity:.9}
        .af-menu{display:none;background:none;border:0;padding:8px}
        .af-menu span{display:block;width:26px;height:2px;background:#fff;margin:5px}
        .af-slides{position:absolute;inset:0}
        .af-slide{position:absolute;inset:0;display:flex;align-items:center;padding:120px clamp(24px,10vw,150px) 115px;overflow:hidden;opacity:0;visibility:hidden;transition:opacity 1s ease,visibility 1s}
        .af-slide-image{position:absolute;z-index:0;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;display:block}.af-slide-image-first{object-fit:contain;object-position:center center;background:#050505}
        .af-slide-shade{position:absolute;z-index:1;inset:0;background:linear-gradient(90deg,rgba(5,7,10,.88) 0%,rgba(5,7,10,.56) 43%,rgba(5,7,10,.08) 100%)}
        .af-slide.active{opacity:1;visibility:visible;animation:af-slide-in .9s cubic-bezier(.2,.7,.2,1) both}
        .af-copy{position:relative;z-index:2}
        @keyframes af-slide-in{from{transform:translateX(8%)}to{transform:translateX(0)}}
        .af-copy{max-width:670px}
        .af-eyebrow{font-size:10px;letter-spacing:3px;font-weight:700;color:#e6e7e8;margin:0 0 23px}
        .af-eyebrow.dark{color:#b51f2a}
        .af-copy h1{font-family:Didot,"Bodoni MT","Times New Roman",serif;font-size:clamp(46px,6.6vw,88px);line-height:1.02;letter-spacing:-1.7px;font-weight:400;margin:0 0 25px}
        .af-copy h1 em,.af-section-head h2 em{font-family:Georgia,serif;font-weight:400}
        .af-description{max-width:490px;font-size:16px;line-height:1.8;color:#e7e7e7;margin:0 0 32px}
        .af-actions{display:flex;gap:13px;flex-wrap:wrap}
        .af-primary,.af-secondary{min-height:49px;padding:0 22px;display:inline-flex;align-items:center;gap:28px;font-size:11px;letter-spacing:1px;text-transform:uppercase}
        .af-primary{background:#b51f2a;color:#fff!important}
        .af-secondary{border:1px solid #ffffffa0;color:#fff!important}
        .af-indicators{position:absolute;z-index:4;left:clamp(24px,10vw,150px);bottom:120px;display:flex;gap:9px}
        .af-indicators button{width:34px;height:3px;padding:0;border:0;background:#ffffff70}
        .af-indicators button.selected{background:#c52631;width:58px}
        .af-market-panels{position:absolute;z-index:8;left:50%;top:auto;bottom:-132px;transform:translateX(-50%);width:min(760px,calc(100% - 44px));display:grid;grid-template-columns:1fr;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 12px 28px #00000012}
        .af-market-card{min-height:116px;padding:15px 24px;display:flex;align-items:center;justify-content:space-between;gap:14px;background:#fff}
        .af-market-card+.af-market-card{border-top:1px solid #e9e9e9}
        .af-market-text{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0}
        .af-market-card small{font-size:10px;letter-spacing:1.7px;color:#999;font-weight:600}
        .af-market-card strong{font-family:Didot,"Bodoni MT","Times New Roman",serif;font-size:clamp(18px,1.7vw,21px);font-weight:400;letter-spacing:-.2px;line-height:1.28;color:#17191c}
        .af-market-card button{margin-top:5px;padding:0;border:0;background:transparent;color:#17191c;font:600 16px Arial,Helvetica,sans-serif;display:inline-flex;align-items:center;gap:18px;cursor:pointer}
        .af-market-card .af-market-action{margin-top:8px;padding:10px 15px;border:0;background:#b51f2a;color:#fff;font:700 11px Arial,Helvetica,sans-serif;letter-spacing:.55px;display:inline-flex;align-items:center;justify-content:space-between;gap:16px;text-decoration:none;cursor:pointer;min-width:190px;min-height:40px;box-shadow:0 4px 10px #b51f2a18;transition:background .2s ease,transform .2s ease}.af-market-card .af-market-action:hover{background:#8f1720;transform:translateY(-1px)}.af-market-card .af-market-action b{width:27px;height:27px;border:1px solid #ffffff99;border-radius:50%;display:grid;place-items:center;font-size:17px;font-weight:400;flex:0 0 auto}
        .af-market-card button b{width:42px;height:42px;border:1.5px solid #17191c;border-radius:50%;display:grid;place-items:center;font-size:22px;font-weight:400}
        .af-market-image{width:min(28%,190px);height:95px;object-fit:contain;flex:0 0 auto}
        .af-showroom-banner{width:100%;background:#090b0e;line-height:0}.af-showroom-banner img{display:block;width:100%;height:auto}
        .af-service-page{padding:88px clamp(22px,8vw,120px) 92px;background:#f3f2ef}
        .af-service-page-head{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:34px}
        .af-service-page-head h2{font-size:clamp(36px,4.6vw,58px);line-height:1.02;letter-spacing:-1.8px;margin:0;max-width:520px}
        .af-service-page-head h2 em{font-family:Georgia,serif;font-weight:400}
        .af-service-page-head>a{font-size:12px;font-weight:700;color:#a91e29;white-space:nowrap;border-bottom:1px solid #a91e29;padding-bottom:8px}
        .af-service-page-head>a b{font-size:16px;margin-left:10px}
        .af-service-page-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
        .af-service-page-card{display:flex;flex-direction:column;min-width:0;background:#fff;border:1px solid #e5e2dd;transition:transform .25s ease,box-shadow .25s ease}
        .af-service-page-card:hover{transform:translateY(-5px);box-shadow:0 18px 36px #17191c16}
        .af-service-page-image{height:218px;position:relative;overflow:hidden;background:#111}
        .af-service-page-image img{width:100%;height:100%;object-fit:cover;object-position:center;display:block;transition:transform .5s ease}
        .af-service-page-card:hover .af-service-page-image img{transform:scale(1.045)}
        .af-service-page-copy{padding:22px 19px 23px;display:flex;flex:1;flex-direction:column;align-items:flex-start}
        .af-service-kicker{font-size:9px;line-height:1.5;letter-spacing:1.35px;font-weight:700;color:#a91e29;margin-bottom:12px}
        .af-service-page-copy h3{font-size:20px;line-height:1.2;letter-spacing:-.35px;margin:0 0 11px}
        .af-service-page-copy p{font-size:13px;line-height:1.7;color:#666b70;min-height:88px;margin:0 0 20px}
        .af-service-page-copy>b{margin-top:auto;display:inline-flex;align-items:center;gap:9px;font-size:11px;letter-spacing:.35px;color:#a91e29}
        .af-service-page-copy>b span{font-size:16px}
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
        .af-catalogue{padding:76px clamp(22px,8vw,120px) 96px;background:#f5f5f3}
        .af-catalogue-head{display:flex;justify-content:space-between;align-items:end;gap:30px}
        .af-catalogue-head h2{font-size:clamp(34px,4vw,50px);line-height:1.08;letter-spacing:.5px;margin:0 0 14px;font-weight:750}
        .af-catalogue-head p:not(.af-eyebrow){font-size:18px;line-height:1.65;color:#555b61;margin:0}
        .af-catalogue-head>a{font-size:16px;color:#555b61;line-height:1.8}
        .af-catalogue-head>a b{display:block;color:#b51f2a;font-size:16px}
        .af-categories{display:flex;gap:32px;overflow-x:auto;border-bottom:1px solid #dedfdf;margin:42px 0 30px;white-space:nowrap}
        .af-categories button{border:0;background:none;padding:0 0 17px;font-size:17px;font-weight:600;color:#62676c;cursor:pointer}
        .af-categories button.active{color:#b51f2a;border-bottom:3px solid #b51f2a;font-weight:750}
        .af-vehicle-row{display:flex;gap:20px;overflow-x:auto;overflow-y:hidden;padding:0 0 12px;scroll-snap-type:x mandatory;scroll-behavior:smooth;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;touch-action:pan-x}.af-vehicle-row::-webkit-scrollbar{height:6px}.af-vehicle-row::-webkit-scrollbar-thumb{background:#b51f2a;border-radius:8px}
        .af-carousel-controls{display:flex;align-items:center;justify-content:center;gap:22px;margin:22px auto 0}.af-carousel-hint{font-size:13px;color:#777}
        .af-carousel-arrow{width:42px;height:42px;border:1px solid #17191c;background:transparent;border-radius:50%;font-size:22px;cursor:pointer}
        .af-carousel-steps{display:flex;align-items:center;gap:10px}
        .af-carousel-steps button{width:34px;height:34px;border:1px solid #c9c9c5;border-radius:50%;background:transparent;color:#34383c;cursor:pointer;font-size:13px}
        .af-carousel-steps button.active{background:#17191c;border-color:#17191c;color:#fff}
        .af-see-more-wrap{display:flex;justify-content:center;margin-top:34px}
        .af-see-more{display:inline-flex;align-items:center;gap:24px;padding:16px 28px;border:0;background:#b51f2a;color:#fff!important;font-size:13px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;cursor:pointer}
        .af-see-more span{font-size:18px;line-height:1}
        .af-see-more-wrap{display:flex;justify-content:center;margin-top:34px}
        .af-see-more{display:inline-flex;align-items:center;gap:24px;padding:16px 28px;border:0;background:#b51f2a;color:#fff;font-size:13px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;cursor:pointer}
        .af-see-more span{font-size:18px;line-height:1}
        .af-vehicle-card{flex:0 0 calc((100% - 60px)/4);min-width:0;background:#fff;border:1px solid #e6e6e3;box-shadow:0 8px 24px #1616160a;scroll-snap-align:start}
        .af-vehicle-image{height:clamp(280px,30vw,420px);position:relative;background:#fff;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:12px}
        .af-vehicle-image img{width:100%;height:100%;object-fit:contain;object-position:center;display:block}
        .af-vehicle-image small{position:absolute;top:14px;left:14px;background:#fff;padding:8px 11px;font-size:11px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
        .af-no-image{position:absolute;inset:0;display:none;place-items:center;color:#888;font-size:14px;font-weight:700;letter-spacing:2px;background:#f2f2f0}.af-no-image.is-visible{display:grid}
        .af-vehicle-copy{padding:22px;display:flex;flex-direction:column;align-items:flex-start}
        .af-vehicle-copy p.af-vehicle-meta{font-size:14px;line-height:1.5;color:#777;margin:0 0 10px}
        .af-vehicle-meta span{padding:0 4px;color:#b51f2a}
        .af-vehicle-copy h3{font-size:clamp(21px,2vw,27px);line-height:1.25;margin:0 0 12px;font-weight:700;min-height:2.5em}
        .af-vehicle-copy strong{display:block;font-size:22px;line-height:1.3;margin:0 0 20px}
        .af-vehicle-copy .af-vehicle-details{width:100%;min-height:52px;padding:12px 16px;background:#090909;color:#fff!important;display:flex;align-items:center;justify-content:center;gap:16px;font-size:15px;line-height:1.3;font-weight:600;text-align:center;transition:background .2s ease}
        .af-vehicle-copy .af-vehicle-details:hover{background:#b51f2a}
        .af-vehicle-details span{font-size:18px}
        .af-empty{font-size:18px;line-height:1.7;color:#555b61;padding:30px 0}
        .af-video{height:510px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#111;color:#fff}
        .af-video-poster{position:absolute;z-index:1;inset:0;background-image:url("/autos-media/IMG_9850.jpeg");background-size:cover;background-position:center}
        .af-video-bg{position:absolute;z-index:2;inset:0;width:100%;height:100%;transform:none;border:0;pointer-events:none;object-fit:cover;opacity:0;transition:opacity .35s ease}
        .af-video-bg.is-playing{opacity:1}
        .af-video-bg::-webkit-media-controls,.af-video-bg::-webkit-media-controls-enclosure,.af-video-bg::-webkit-media-controls-panel,.af-video-bg::-webkit-media-controls-start-playback-button,.af-video-bg::-webkit-media-controls-overlay-play-button,.af-video-bg::-webkit-media-controls-play-button,.af-video-bg::-webkit-media-controls-timeline,.af-video-bg::-webkit-media-controls-current-time-display,.af-video-bg::-webkit-media-controls-time-remaining-display{display:none!important;-webkit-appearance:none!important;opacity:0!important;visibility:hidden!important;width:0!important;height:0!important}
        .af-video-bg::-webkit-media-controls{visibility:hidden!important;display:none!important}
        .af-video-bg{appearance:none;-webkit-appearance:none;outline:0;pointer-events:none!important}
        .af-video-bg::-moz-media-controls{display:none!important}
        .af-video-shade{position:absolute;z-index:3;inset:0;background:#0002;pointer-events:none}
        
        .af-video-cta{display:flex;justify-content:center;padding:26px 20px 34px;background:#09090b}
        .af-video-cta a{display:inline-flex;align-items:center;gap:22px;padding:15px 24px;background:#b51f2a;color:#fff!important;font-size:11px;letter-spacing:1.2px;text-transform:uppercase}
        .af-contact{padding:70px clamp(22px,8vw,120px);display:flex;align-items:center;justify-content:space-between;gap:30px;background:#17191c;color:#fff}
        .af-contact h2{font:500 clamp(34px,4.2vw,52px)/1.08 Georgia,serif;margin:0 0 12px}
        .af-contact p:not(.af-eyebrow){font-size:13px;line-height:1.7;color:#c5c5c5;max-width:540px}
        .af-contact>a{background:#b51f2a;padding:17px 24px;color:#fff;white-space:nowrap;font-size:11px}
        .af-footer{position:relative;overflow:hidden;padding:76px clamp(22px,6vw,96px) 24px;background:#fff;color:#202329;border-top:1px solid #e9e7e3}
        .af-footer:before{content:"";position:absolute;left:0;top:0;width:100%;height:4px;background:linear-gradient(90deg,#a91624 0%,#d94b50 42%,#e9e6e0 100%)}
        .af-footer-shell{max-width:1440px;margin:0 auto}
        .af-footer-main{display:grid;grid-template-columns:1.15fr 1.55fr 1fr;gap:clamp(30px,5vw,76px);align-items:start;padding:0 0 58px}
        .af-footer-brand img{display:block;width:230px;height:94px;object-fit:contain;object-position:left center}
        .af-footer-brand .af-footer-tagline{margin:15px 0 10px;color:#a91624;font-size:10px;font-weight:800;letter-spacing:2px}
        .af-footer-brand .af-footer-intro{max-width:340px;color:#656970;font-size:15px;line-height:1.8;margin:0 0 24px}
        .af-footer-whatsapp{display:inline-flex;align-items:center;gap:28px;padding:15px 19px;background:#a91624;border:1px solid #a91624;color:#fff!important;font-size:11px;font-weight:800;letter-spacing:1.1px;box-shadow:0 8px 20px #a9162422;transition:background .2s ease,transform .2s ease}
        .af-footer-whatsapp:hover{background:#86131d;transform:translateY(-2px)}
        .af-footer-directory{display:grid;grid-template-columns:1fr 1fr;gap:clamp(22px,3vw,48px);padding-top:18px}
        .af-footer-links,.af-footer-contact{display:flex;flex-direction:column;align-items:flex-start;gap:17px}
        .af-footer-links h3{margin:0 0 9px;color:#a91624;font-size:11px;font-weight:800;letter-spacing:1.8px}
        .af-footer-links a{color:#4d5259;font-size:14px;line-height:1.45;transition:color .2s ease}
        .af-footer-links a:hover{color:#a91624}
        .af-footer-contact{padding:25px 25px 27px;background:#f7f6f4;border:1px solid #ebe8e3;border-left:3px solid #a91624}
        .af-footer-contact-kicker{color:#9a9da2;font-size:9px;font-weight:800;letter-spacing:1.7px}
        .af-footer-contact h3{margin:0;color:#202329;font-size:22px;letter-spacing:-.3px}
        .af-footer-contact p{max-width:260px;margin:0;color:#666b72;font-size:14px;line-height:1.7}
        .af-footer-contact .af-footer-phone{margin-top:4px;color:#202329;font-size:21px;font-weight:800;letter-spacing:-.4px}
        .af-footer-contact-link{display:inline-flex;align-items:center;gap:10px;color:#a91624;font-size:13px;font-weight:700}
        .af-footer-whatsapp-dot{width:27px;height:27px;display:grid;place-items:center;border:1px solid #a9162466;border-radius:50%;font-size:15px}
        .af-footer-bottom{border-top:1px solid #e8e6e2;padding-top:20px;display:grid;grid-template-columns:1fr 1fr auto;align-items:center;gap:18px;color:#8a8d92;font-size:10px;letter-spacing:.7px}
        .af-footer-bottom a{color:#555a61;text-align:center}
        .af-footer-bottom button{width:44px;height:44px;border:1px solid #c9c5bd;border-radius:50%;background:#fff;color:#a91624;font-size:23px;cursor:pointer;transition:all .2s ease}
        .af-footer-bottom button:hover{background:#a91624;border-color:#a91624;color:#fff}

        @media(min-width:721px){
          .af-hero{height:min(900px,calc(100svh - 92px));min-height:680px;margin-bottom:108px;overflow:visible}
          .af-slides{inset:0;overflow:hidden}
          .af-slide{padding:138px clamp(40px,9vw,138px) 145px}
          .af-slide-image{object-fit:cover;object-position:center center}
          .af-slide-image-first{object-fit:cover;object-position:center 48%;background:#090b0e}
          .af-slide-shade{background:linear-gradient(90deg,rgba(5,7,10,.84) 0%,rgba(5,7,10,.55) 45%,rgba(5,7,10,.10) 100%)}
          .af-copy{max-width:720px}
          .af-copy h1{font-size:clamp(58px,6.2vw,88px);line-height:1.02}
          .af-market-panels{width:min(1040px,calc(100% - 96px));grid-template-columns:1fr 1fr;bottom:-108px;border-radius:4px}
          .af-market-card{min-height:152px;padding:22px 28px}
          .af-market-card+.af-market-card{border-top:0;border-left:1px solid #e9e9e9}
          .af-market-card strong{max-width:390px;font-size:clamp(18px,1.6vw,22px)}
        }
        @media(max-width:720px){
          .af-hero{height:min(820px,90svh);min-height:700px;margin-bottom:148px}
          .af-top{height:76px;padding:0 20px}
          .af-top img{width:118px;height:60px}
          .af-group-home{margin-left:auto;margin-right:10px;padding:9px 10px;font-size:8px;letter-spacing:.8px;gap:5px}
          .af-group-home span{font-size:15px}
          .af-nav-group{width:100%;padding:13px 14px}
          .af-menu{display:block}
          .af-nav{display:none;position:absolute;top:76px;left:0;right:0;background:#101114;padding:24px;flex-direction:column;align-items:flex-start;gap:22px}
          .af-nav.is-open{display:flex}
          .af-slide{padding:112px 25px 190px;align-items:flex-start}
          .af-slide-image{object-position:center center}
          .af-slide-image-first{z-index:0!important;object-fit:contain!important;object-position:center center!important}
          .af-slide-shade{z-index:1;background:linear-gradient(180deg,rgba(5,7,10,.58) 0%,rgba(5,7,10,.28) 48%,rgba(5,7,10,.12) 100%)}
          .af-copy{z-index:3;max-width:470px}
          .af-slide-first .af-copy{transform:translateY(42px)}
          .af-eyebrow{font-size:9px;line-height:1.6;letter-spacing:2px;margin:0 0 17px}
          .af-copy h1{font-size:clamp(38px,9.2vw,48px);line-height:1.08;letter-spacing:-1.1px;margin:0 0 17px}
          .af-description{max-width:340px;font-size:14px;line-height:1.65;margin:0 0 22px}
          .af-actions{gap:11px;max-width:330px}
          .af-primary,.af-secondary{min-height:46px;padding:0 17px;justify-content:space-between;gap:14px;font-size:10px}
          .af-indicators{left:25px;bottom:178px}
          .af-market-panels{top:auto;bottom:-148px;width:min(560px,calc(100% - 52px));border-radius:14px}
          .af-market-card{min-height:112px;padding:14px 18px;gap:8px}
          .af-market-card strong{font-size:15px;line-height:1.28;max-width:290px}
          .af-market-card button{font-size:13px;gap:12px;margin-top:3px}
          .af-market-card button b{width:34px;height:34px}
          .af-market-image{width:30%;height:78px}
          .af-service-page{padding:66px 20px 68px}
          .af-service-page-head{align-items:flex-start;margin-bottom:25px}
          .af-service-page-head h2{font-size:clamp(36px,9vw,48px)}
          .af-service-page-grid{grid-template-columns:1fr;gap:14px}
          .af-service-page-card{display:grid;grid-template-columns:40% minmax(0,1fr);min-height:230px}
          .af-service-page-image{height:100%;min-height:230px}
          .af-service-page-copy{padding:20px 18px;min-width:0}
          .af-service-kicker{font-size:10px;line-height:1.4;letter-spacing:1px;margin-bottom:10px}
          .af-service-page-copy h3{font-size:22px;line-height:1.2;margin-bottom:10px}
          .af-service-page-copy p{font-size:16px;line-height:1.55;min-height:0;margin-bottom:16px}
          .af-service-page-copy>b{font-size:14px;line-height:1.4}
          .af-finance{min-height:790px;align-items:flex-start;padding:68px 24px 360px}
          .af-finance:before{background:linear-gradient(180deg,#050505fa 0%,#101010f0 48%,#10101075 76%,#10101035 100%)}
          .af-finance-content{width:100%}
          .af-finance-eyebrow{font-size:9px;letter-spacing:2px;margin-bottom:20px}
          .af-finance h2{font-size:clamp(42px,10vw,58px);letter-spacing:-1.5px;margin-bottom:24px}
          .af-finance-lead{font-size:18px;line-height:1.5}
          .af-finance-body{font-size:14px;line-height:1.7}
          .af-finance-close{font-size:14px}
          .af-finance-image{inset:42% 0 0;background-position:center bottom}
          .af-catalogue{padding:58px 20px 72px;background:#f5f5f3}
          .af-catalogue-head{display:block}
          .af-catalogue-head h2{font-size:clamp(31px,8vw,40px);line-height:1.12}
          .af-catalogue-head p:not(.af-eyebrow){font-size:16px;line-height:1.65}
          .af-catalogue-head>a{display:block;margin-top:20px;font-size:15px}
          .af-categories{gap:24px;margin:32px 0 24px}
          .af-categories button{font-size:16px;padding-bottom:15px}
          .af-vehicle-row{gap:14px;padding-bottom:10px}
          .af-vehicle-card{flex:0 0 82%;min-width:0}
          .af-vehicle-image{height:clamp(170px,38vw,230px);padding:10px}
          .af-vehicle-image small{top:8px;left:8px;padding:6px 7px;font-size:10px}
          .af-vehicle-copy{padding:14px;min-height:0}
          .af-vehicle-copy p.af-vehicle-meta{font-size:14px}
          .af-vehicle-copy h3{font-size:17px;line-height:1.25;min-height:0;margin-bottom:10px}
          .af-vehicle-copy strong{font-size:17px;margin-bottom:14px}
          .af-vehicle-copy .af-vehicle-details{font-size:13px;min-height:46px;margin-top:0;padding:10px}
          .af-empty{font-size:16px;line-height:1.65}
          .af-video{height:360px}
          .af-video-bg{inset:0;width:100%;height:100%;transform:none}
          .af-video-cta{padding:22px 18px 28px}
          .af-contact{padding:55px 22px;display:block}
          .af-contact>a{display:inline-flex;margin-top:16px}
          .af-footer{padding:54px 22px 20px}
          .af-footer-main{grid-template-columns:1fr;gap:34px;padding-bottom:36px}
          .af-footer-brand img{width:210px;height:84px}
          .af-footer-brand .af-footer-intro{font-size:14px;margin-bottom:20px}
          .af-footer-directory{grid-template-columns:1fr 1fr;gap:18px;padding-top:0}
          .af-footer-links{gap:14px}
          .af-footer-links h3{font-size:10px;letter-spacing:1.3px;margin-bottom:7px}
          .af-footer-links a{font-size:13px;line-height:1.5}
          .af-footer-contact{padding:22px 20px;gap:13px}
          .af-footer-contact h3{font-size:22px}
          .af-footer-contact p{font-size:13px}
          .af-footer-contact .af-footer-phone{font-size:20px}
          .af-footer-whatsapp{padding:14px 16px;font-size:10px;gap:18px}
          .af-footer-bottom{grid-template-columns:1fr auto;gap:12px;font-size:9px;line-height:1.6}
          .af-footer-bottom span{grid-column:1/-1}
          .af-footer-bottom a{grid-column:1;grid-row:2;text-align:left;font-size:9px}
          .af-footer-bottom button{grid-column:2;grid-row:1/3;width:40px;height:40px}
        }
        /* Luxury wordmark: typography replaces the broken raster logo artwork. */
        .af-wordmark{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:166px;color:#fff!important;text-decoration:none}
        .af-wordmark-main{font-family:Georgia,'Times New Roman',serif;font-size:29px;line-height:.9;font-weight:500;letter-spacing:1.1px;color:#fff}
        .af-wordmark-main i{font-style:normal;color:#c5a36a;font-size:.88em}
        .af-wordmark-sub{font-size:8px;line-height:1.2;font-weight:700;letter-spacing:2.25px;color:#e7e2d8;white-space:nowrap}
        .af-wordmark-sub b{color:#b51f2a;padding:0 3px}
        .af-top .af-wordmark{flex:0 0 auto}
        .af-footer{padding-top:58px;background:#fff}
        .af-footer-topline{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:0 0 18px;border-bottom:1px solid #e8e4dd;color:#85817a;font-size:9px;font-weight:700;letter-spacing:2px}
        .af-footer-topline i{font-style:normal;color:#a91624;padding:0 5px}
        .af-footer-main{grid-template-columns:minmax(260px,.9fr) minmax(320px,1.1fr);gap:clamp(28px,5vw,76px);padding:38px 0 48px}
        .af-footer-assistance{display:flex;flex-direction:column;align-items:flex-start;gap:15px;padding:8px 0 0}
        .af-footer-assistance .af-footer-contact-kicker{font-size:9px;letter-spacing:2.2px;color:#918b82;font-weight:800}
        .af-footer-assistance h3{margin:0;color:#202329;font-family:Georgia,'Times New Roman',serif;font-size:clamp(30px,3vw,40px);font-weight:500;letter-spacing:-.5px}
        .af-footer-assistance .af-footer-intro{max-width:330px;margin:0;color:#656970;font-size:14px;line-height:1.8}
        .af-footer-assistance .af-footer-phone{margin-top:5px;color:#202329;font-size:21px;font-weight:800;letter-spacing:.1px}
        .af-footer-assistance .af-footer-contact-link{display:inline-flex;align-items:center;gap:10px;color:#a91624;font-size:13px;font-weight:700}
        .af-footer-editorial{max-width:300px;margin:0 0 22px;color:#202329;font-family:Georgia,'Times New Roman',serif;font-size:clamp(25px,2.5vw,34px);line-height:1.2;letter-spacing:-.4px}
        .af-footer-brand .af-footer-tagline{margin:23px 0 11px;font-size:9px;letter-spacing:2.1px}
        .af-footer-brand .af-footer-intro{max-width:315px;font-size:14px;line-height:1.85}
        .af-footer-directory{padding-top:12px;gap:clamp(20px,2.7vw,42px)}
        .af-footer-links{gap:16px}
        .af-footer-links h3{font-size:10px;letter-spacing:2px;margin-bottom:12px}
        .af-footer-links a{font-size:13px;color:#5d6064}
        .af-footer-contact{padding:28px 25px 30px;background:#f8f7f5;border:1px solid #e9e5de;border-top:2px solid #a91624;border-left:1px solid #e9e5de;gap:16px}
        .af-footer-contact-kicker{font-size:9px;letter-spacing:2px;color:#918b82}
        .af-footer-contact h3{font-family:Georgia,serif;font-size:26px;font-weight:500;letter-spacing:0}
        .af-footer-contact p{font-size:13px;line-height:1.8}
        .af-footer-contact .af-footer-phone{font-size:20px;letter-spacing:.1px}
        .af-footer-bottom{padding-top:19px;font-size:9px;letter-spacing:1px}
        @media(max-width:720px){
          .af-wordmark{min-width:128px;gap:4px}
          .af-wordmark-main{font-size:24px}
          .af-wordmark-sub{font-size:7px;letter-spacing:1.65px}
          .af-footer{padding:45px 22px 20px}
          .af-footer-topline{align-items:flex-start;flex-direction:column;gap:8px;font-size:8px;letter-spacing:1.5px}
          .af-footer-main{gap:32px;padding:30px 0 34px}
          .af-footer-brand .af-footer-tagline{margin-top:18px}
          .af-footer-directory{padding-top:0;gap:16px}
          .af-footer-links{gap:13px}
          .af-footer-links a{font-size:13px}
          .af-footer-contact{padding:23px 20px;gap:13px}
          .af-footer-bottom{grid-template-columns:1fr auto;gap:12px}
        }

        /* Refined luxury typography: lighter weights, editorial casing and calmer scale. */
        .autos-fresh{font-family:var(--font-dm-sans),sans-serif!important}
        .autos-fresh .af-copy h1,
        .autos-fresh .af-section-head h2,
        .autos-fresh .af-service-page-head h2,
        .autos-fresh .af-finance h2,
        .autos-fresh .af-catalogue-head h2,
        .autos-fresh .af-contact h2{
          font-family:var(--font-bodoni-moda),Didot,"Bodoni MT",serif!important;
          font-weight:400!important;
          letter-spacing:.012em!important;
          line-height:1.1!important;
          text-transform:none!important;
        }
        .autos-fresh .af-copy h1{font-size:clamp(48px,6.2vw,82px)!important;letter-spacing:.005em!important}
        .autos-fresh .af-catalogue-head h2{font-size:clamp(38px,4.4vw,56px)!important}
        .autos-fresh .af-service-page-head h2,
        .autos-fresh .af-finance h2{font-size:clamp(40px,4.8vw,62px)!important}
        .autos-fresh .af-vehicle-copy h3,
        .autos-fresh .af-service-page-copy h3{
          font-family:var(--font-barlow-condensed),sans-serif!important;
          font-weight:500!important;
          letter-spacing:.045em!important;
          text-transform:uppercase;
        }
        /* Isolated typography refinement: only the two text headings in the white marketplace banner. */
        .autos-fresh .af-market-card strong{
          font-family:Didot,"Bodoni MT","Times New Roman",serif!important;
          font-size:clamp(18px,1.7vw,21px)!important;
          font-weight:400!important;
          letter-spacing:-.02em!important;
          line-height:1.28!important;
          text-transform:none!important;
        }
        .autos-fresh .af-vehicle-copy h3{font-size:clamp(24px,2.1vw,29px)!important;line-height:1.12!important}
        .autos-fresh .af-vehicle-copy strong,
        .autos-fresh .af-footer-phone,
        .autos-fresh .af-market-card button{
          font-family:var(--font-space-grotesk),sans-serif!important;
          font-weight:500!important;letter-spacing:-.015em!important;
        }
        .autos-fresh .af-vehicle-copy strong{font-size:22px!important}
        .autos-fresh .af-nav,
        .autos-fresh .af-group-home,
        .autos-fresh .af-primary,
        .autos-fresh .af-secondary,
        .autos-fresh .af-categories button,
        .autos-fresh .af-see-more,
        .autos-fresh .af-vehicle-details,
        .autos-fresh .af-video-cta a,
        .autos-fresh .af-contact>a,
        .autos-fresh .af-footer-whatsapp{
          font-family:var(--font-space-grotesk),sans-serif!important;
          font-weight:500!important;letter-spacing:.045em!important;
        }
        .autos-fresh .af-description,
        .autos-fresh .af-catalogue-head p:not(.af-eyebrow),
        .autos-fresh .af-service-page-copy p,
        .autos-fresh .af-finance-lead,
        .autos-fresh .af-finance-body,
        .autos-fresh .af-finance-close,
        .autos-fresh .af-footer-intro,
        .autos-fresh .af-footer-links a{
          font-family:var(--font-dm-sans),sans-serif!important;
          font-weight:400!important;letter-spacing:0!important;
        }
        .autos-fresh .af-eyebrow,
        .autos-fresh .af-service-kicker,
        .autos-fresh .af-finance-eyebrow,
        .autos-fresh .af-footer-tagline,
        .autos-fresh .af-footer-links h3{
          font-family:var(--font-space-grotesk),sans-serif!important;
          font-weight:500!important;letter-spacing:.16em!important;
        }
        .autos-fresh .af-contact h2{font-size:clamp(36px,4.2vw,52px)!important}

        /* Refined service-card titles: understated luxury serif, lighter and smaller. */
        .autos-fresh .af-service-page-copy h3{
          font-family:"Bodoni Moda",Didot,"Bodoni MT",serif!important;
          font-size:clamp(19px,1.55vw,23px)!important;
          font-weight:400!important;
          letter-spacing:.005em!important;
          line-height:1.16!important;
          text-transform:none!important;
        }
        @media(max-width:720px){
          .autos-fresh .af-service-page-copy h3{
            font-size:20px!important;
            line-height:1.18!important;
            font-weight:400!important;
          }
        }
        @media(max-width:720px){
          .autos-fresh .af-copy h1{font-size:clamp(44px,10.5vw,60px)!important}
          .autos-fresh .af-catalogue-head h2{font-size:clamp(34px,8vw,44px)!important}
          .autos-fresh .af-vehicle-copy h3{font-size:23px!important}
          .autos-fresh .af-vehicle-copy strong{font-size:19px!important}
        }

        /* Autos homepage: restrained, borderless 3-by-4 vehicle preview. */
        .af-vehicle-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px 18px;overflow:visible;padding:0;scroll-snap-type:none;touch-action:auto}
        .af-vehicle-card{min-width:0;flex:none;background:transparent;border:0;box-shadow:none;scroll-snap-align:none}
        .af-vehicle-image{height:auto;aspect-ratio:4/3;padding:0;background:transparent;display:block}
        .af-vehicle-image img{width:100%;height:100%;object-fit:contain;object-position:center;display:block}
        .af-vehicle-image small{top:7px;left:7px;padding:5px 7px;font-size:8px;letter-spacing:.4px}
        .af-vehicle-copy{padding:9px 0 0;display:flex;flex-direction:column;align-items:flex-start}
        .af-vehicle-copy p.af-vehicle-meta{font-size:10px;margin:0 0 5px}
        .af-vehicle-copy h3{font-size:clamp(12px,1.25vw,17px);line-height:1.2;min-height:0;margin:0 0 6px;font-weight:600}
        .af-vehicle-copy strong{font-size:clamp(11px,1.2vw,16px);margin:0 0 8px}
        .af-vehicle-copy .af-vehicle-details{width:auto;min-height:0;padding:0;background:transparent;color:#a91e29!important;justify-content:flex-start;gap:6px;font-size:10px;font-weight:700}
        .af-vehicle-copy .af-vehicle-details:hover{background:transparent;text-decoration:underline}
        .af-see-more-wrap{margin-top:26px}
        .af-see-more{padding:11px 18px;gap:12px;font-size:10px;letter-spacing:.5px}
        @media(max-width:720px){
          .af-vehicle-row{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 10px}
          .af-vehicle-image{height:auto;aspect-ratio:4/3;padding:0}
          .af-vehicle-copy{padding:7px 0 0}
          .af-vehicle-copy p.af-vehicle-meta{font-size:9px}
          .af-vehicle-copy h3{font-size:11px;line-height:1.2;margin-bottom:5px}
          .af-vehicle-copy strong{font-size:10px;margin-bottom:6px}
          .af-vehicle-copy .af-vehicle-details{font-size:9px;min-height:0;padding:0}
          .af-vehicle-image small{top:4px;left:4px;padding:4px 5px;font-size:7px}
          .af-see-more-wrap{margin-top:22px}
          .af-see-more{padding:10px 14px;font-size:9px}
        }
        /* Foreign-used preview: dark editorial automotive treatment, no card frames. */
        .autos-fresh .af-catalogue{background:#0b0c0e!important;color:#f4f1eb!important}
        .autos-fresh .af-catalogue-head h2{color:#f4f1eb!important}
        .autos-fresh .af-catalogue-head p:not(.af-eyebrow){color:#aaa9a5!important}
        .autos-fresh .af-catalogue-head>a{color:#c9a96e!important}
        .autos-fresh .af-vehicle-row{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:clamp(12px,2vw,24px)!important}
        .autos-fresh .af-vehicle-card{background:transparent!important;border:0!important;box-shadow:none!important}
        .autos-fresh .af-vehicle-image{background:transparent!important;aspect-ratio:4/3!important}
        .autos-fresh .af-vehicle-image img,.autos-fresh .af-vehicle-image video{object-fit:contain!important}
        .autos-fresh .af-vehicle-copy p.af-vehicle-meta{color:#aaa69e!important}
        .autos-fresh .af-vehicle-copy h3{color:#f1eee8!important}
        .autos-fresh .af-vehicle-copy strong{color:#d2b47b!important}
        .autos-fresh .af-vehicle-copy .af-vehicle-details{color:#d2b47b!important;border-color:#6c5b3d!important}
        .autos-fresh .af-see-more{background:transparent!important;color:#d2b47b!important;border:1px solid #8a7046!important}
        .autos-fresh .af-see-more:hover{background:#d2b47b!important;color:#101010!important}
        @media(max-width:720px){
          .autos-fresh .af-vehicle-row{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:18px 10px!important}
          .autos-fresh .af-vehicle-image{aspect-ratio:4/3!important}
          .autos-fresh .af-vehicle-copy h3{font-size:11px!important;line-height:1.18!important}
          .autos-fresh .af-vehicle-copy strong{font-size:10px!important}
        }


        /* White Autos session refresh: restore a coherent, light luxury page. */
        .autos-fresh{background:#09090b!important;color:#f4f1eb!important}
        .autos-fresh .af-service-page{background:#fff!important;padding:54px clamp(22px,6vw,90px) 62px!important}
        .autos-fresh .af-service-page-head{margin-bottom:22px!important;align-items:flex-end!important}
        .autos-fresh .af-service-page-head .af-eyebrow{color:#a91e29!important}
        .autos-fresh .af-service-page-head h2{color:#202124!important;font-size:clamp(32px,4vw,48px)!important}
        .autos-fresh .af-service-page-head>a{color:#a91e29!important}
        .autos-fresh .af-service-page-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important}
        .autos-fresh .af-service-page-card{background:#fff!important;border:1px solid #e8e6e2!important;box-shadow:0 5px 18px rgba(25,25,25,.045)!important;min-height:0!important}
        .autos-fresh .af-service-page-image{height:190px!important;min-height:0!important;background:#f5f4f1!important}
        .autos-fresh .af-service-page-image img{object-fit:cover!important}
        .autos-fresh .af-service-page-copy{padding:18px 18px 20px!important}
        .autos-fresh .af-service-kicker{color:#a91e29!important;font-size:9px!important;letter-spacing:1.25px!important;margin-bottom:8px!important}
        .autos-fresh .af-service-page-copy h3{color:#202124!important;font-size:clamp(19px,1.8vw,24px)!important;margin:0 0 8px!important}
        .autos-fresh .af-service-page-copy p{color:#666b70!important;font-size:13px!important;line-height:1.55!important;min-height:0!important;margin:0 0 14px!important}
        .autos-fresh .af-service-page-copy>b{color:#a91e29!important;font-size:11px!important}
        .autos-fresh .af-video{height:clamp(340px,52vw,560px)!important;min-height:340px!important;background:#111!important}
        .autos-fresh .af-catalogue{background:#fff!important;color:#202124!important}
        .autos-fresh .af-catalogue-head h2{color:#202124!important}
        .autos-fresh .af-catalogue-head p:not(.af-eyebrow){color:#60656b!important}
        .autos-fresh .af-categories{border-color:#e7e4df!important}
        .autos-fresh .af-categories button{color:#62676c!important}
        .autos-fresh .af-categories button.active{color:#a91e29!important;border-color:#a91e29!important}
        .autos-fresh .af-vehicle-copy h3{color:#202124!important}
        .autos-fresh .af-vehicle-copy p.af-vehicle-meta{color:#74777a!important}
        .autos-fresh .af-vehicle-copy strong{color:#a91e29!important}
        .autos-fresh .af-vehicle-copy .af-vehicle-details{color:#a91e29!important;border:0!important}
        .autos-fresh .af-see-more{background:#a91e29!important;color:#fff!important;border:0!important}
        @media(max-width:720px){
          .autos-fresh .af-service-page{padding:38px 18px 46px!important}
          .autos-fresh .af-service-page-head{margin-bottom:18px!important;gap:12px!important}
          .autos-fresh .af-service-page-head h2{font-size:clamp(30px,8vw,39px)!important}
          .autos-fresh .af-service-page-head>a{font-size:10px!important;padding-bottom:5px!important}
          .autos-fresh .af-service-page-grid{grid-template-columns:1fr!important;gap:12px!important}
          .autos-fresh .af-service-page-card{display:grid!important;grid-template-columns:38% minmax(0,1fr)!important;min-height:0!important;align-items:stretch!important}
          .autos-fresh .af-service-page-image{height:100%!important;min-height:174px!important}
          .autos-fresh .af-service-page-copy{padding:14px 13px 14px!important;min-width:0!important}
          .autos-fresh .af-service-kicker{font-size:8px!important;line-height:1.35!important;letter-spacing:.8px!important;margin-bottom:7px!important}
          .autos-fresh .af-service-page-copy h3{font-size:18px!important;line-height:1.15!important;margin-bottom:7px!important;color:#202124!important}
          .autos-fresh .af-service-page-copy p{font-size:12px!important;line-height:1.45!important;margin-bottom:10px!important}
          .autos-fresh .af-service-page-copy>b{font-size:10px!important}
          .autos-fresh .af-catalogue{padding:48px 18px 58px!important}
          .autos-fresh .af-catalogue-head{align-items:flex-start!important;gap:12px!important}
          .autos-fresh .af-catalogue-head h2{font-size:clamp(31px,8vw,40px)!important}
          .autos-fresh .af-catalogue-head p:not(.af-eyebrow){font-size:13px!important;line-height:1.55!important}
        }


        /* Homepage vehicle preview: 3 columns across and up to 4 rows, with compact details. */
        .autos-fresh .af-vehicle-row{
          display:grid!important;
          grid-template-columns:repeat(3,minmax(0,1fr))!important;
          gap:22px 18px!important;
          overflow:visible!important;
          padding:0!important;
          scroll-snap-type:none!important;
          touch-action:auto!important;
        }
        .autos-fresh .af-vehicle-card{
          min-width:0!important;
          flex:none!important;
          background:transparent!important;
          border:0!important;
          box-shadow:none!important;
          scroll-snap-align:none!important;
        }
        .autos-fresh .af-vehicle-image{
          width:100%!important;
          height:auto!important;
          aspect-ratio:4/3!important;
          padding:0!important;
          background:transparent!important;
        }
        .autos-fresh .af-vehicle-image img{
          width:100%!important;
          height:100%!important;
          object-fit:contain!important;
          object-position:center!important;
          display:block!important;
        }
        .autos-fresh .af-vehicle-copy{
          padding:8px 0 0!important;
          display:flex!important;
          flex-direction:column!important;
          align-items:flex-start!important;
        }
        .autos-fresh .af-vehicle-copy p.af-vehicle-meta{
          font-size:10px!important;
          line-height:1.3!important;
          margin:0 0 3px!important;
          color:#74777a!important;
        }
        .autos-fresh .af-vehicle-copy p.af-vehicle-condition{
          font-size:9px!important;
          line-height:1.25!important;
          letter-spacing:.07em!important;
          text-transform:uppercase!important;
          color:#8b8b8b!important;
          margin:0 0 4px!important;
        }
        .autos-fresh .af-vehicle-copy h3{
          font-size:15px!important;
          line-height:1.2!important;
          min-height:0!important;
          margin:0 0 5px!important;
          font-weight:500!important;
        }
        .autos-fresh .af-vehicle-copy strong{
          font-size:13px!important;
          line-height:1.25!important;
          margin:0 0 6px!important;
          font-weight:500!important;
        }
        .autos-fresh .af-vehicle-copy .af-vehicle-details{
          width:auto!important;
          min-height:0!important;
          padding:0!important;
          background:transparent!important;
          color:#a91e29!important;
          justify-content:flex-start!important;
          gap:5px!important;
          font-size:10px!important;
          font-weight:500!important;
        }
        .autos-fresh .af-vehicle-copy .af-vehicle-details:hover{
          background:transparent!important;
          text-decoration:underline!important;
        }
        .autos-fresh .af-see-more-wrap{margin-top:26px!important}
        .autos-fresh .af-see-more{padding:11px 18px!important;font-size:10px!important}
        @media(max-width:720px){
          .autos-fresh .af-vehicle-row{
            grid-template-columns:repeat(2,minmax(0,1fr))!important;
            gap:22px 14px!important;
          }
          .autos-fresh .af-vehicle-card{min-width:0!important}
          .autos-fresh .af-vehicle-image{
            width:100%!important;
            aspect-ratio:5/4!important;
            height:auto!important;
          }
          .autos-fresh .af-vehicle-image img{
            width:100%!important;
            height:100%!important;
            object-fit:contain!important;
            object-position:center!important;
          }
          .autos-fresh .af-vehicle-copy{padding:8px 0 0!important}
          .autos-fresh .af-vehicle-copy p.af-vehicle-meta{font-size:9px!important;line-height:1.3!important;margin-bottom:3px!important}
          .autos-fresh .af-vehicle-copy p.af-vehicle-condition{font-size:8px!important;line-height:1.25!important;margin-bottom:4px!important}
          .autos-fresh .af-vehicle-copy h3{font-size:12px!important;line-height:1.2!important;margin-bottom:4px!important}
          .autos-fresh .af-vehicle-copy strong{font-size:11px!important;line-height:1.25!important;margin-bottom:5px!important}
          .autos-fresh .af-vehicle-copy .af-vehicle-details{font-size:9px!important}
          .autos-fresh .af-see-more-wrap{margin-top:22px!important}
          .autos-fresh .af-see-more{padding:10px 14px!important;font-size:9px!important}
        }


        /* Three mobile-first vehicle carousel rows: three listings per row, with the next card peeking. */
        .autos-fresh .af-vehicle-rows{display:flex!important;flex-direction:column!important;gap:22px!important;width:100%!important}
        .autos-fresh .af-vehicle-row{
          display:flex!important;flex-flow:row nowrap!important;gap:14px!important;
          width:100%!important;overflow-x:auto!important;overflow-y:hidden!important;
          padding:0 18px 8px!important;box-sizing:border-box!important;
          scroll-snap-type:x mandatory!important;scroll-padding-left:18px!important;
          -webkit-overflow-scrolling:touch!important;scrollbar-width:none!important;
          touch-action:pan-x!important;
        }
        .autos-fresh .af-vehicle-row::-webkit-scrollbar{display:none!important}
        .autos-fresh .af-vehicle-card{
          display:flex!important;flex:0 0 74vw!important;width:74vw!important;max-width:300px!important;
          min-width:0!important;box-sizing:border-box!important;flex-direction:column!important;
          padding:18px!important;background:#fff!important;border:1px solid #ebebeb!important;
          border-radius:8px!important;box-shadow:none!important;scroll-snap-align:start!important;
        }
        .autos-fresh .af-vehicle-image{
          width:100%!important;height:155px!important;min-height:155px!important;
          aspect-ratio:auto!important;padding:0!important;margin:0 0 14px!important;
          display:flex!important;align-items:center!important;justify-content:center!important;
          background:#fff!important;overflow:hidden!important;
        }
        .autos-fresh .af-vehicle-image img{
          display:block!important;width:100%!important;height:100%!important;
          object-fit:contain!important;object-position:center!important;
        }
        .autos-fresh .af-vehicle-image .af-no-image{
          display:none;align-items:center;justify-content:center;width:100%;height:100%;
          color:#858585;font-size:10px;letter-spacing:2px;background:#f7f7f7;
        }
        .autos-fresh .af-vehicle-image .af-no-image.is-visible{display:flex!important}
        .autos-fresh .af-vehicle-copy{
          display:flex!important;flex:1 1 auto!important;flex-direction:column!important;
          align-items:stretch!important;min-height:0!important;padding:0!important;
        }
        .autos-fresh .af-vehicle-copy h3{
          margin:0 0 5px!important;color:#141414!important;
          font-family:var(--font-space-grotesk),Arial,sans-serif!important;
          font-size:17px!important;font-weight:700!important;line-height:1.2!important;
          letter-spacing:.015em!important;text-transform:uppercase!important;
        }
        .autos-fresh .af-vehicle-copy p.af-vehicle-condition{
          margin:0 0 7px!important;color:#828282!important;font-size:13px!important;
          font-weight:400!important;line-height:1.35!important;letter-spacing:0!important;
        }
        .autos-fresh .af-vehicle-copy p.af-vehicle-meta{
          margin:0 0 9px!important;color:#141414!important;font-size:13px!important;
          font-weight:600!important;line-height:1.35!important;
        }
        .autos-fresh .af-vehicle-copy p.af-vehicle-meta span{padding:0 3px;color:#828282!important}
        .autos-fresh .af-vehicle-copy strong{
          margin:0 0 13px!important;color:#141414!important;font-size:16px!important;
          font-family:var(--font-space-grotesk),Arial,sans-serif!important;font-weight:700!important;
          line-height:1.25!important;
        }
        .autos-fresh .af-vehicle-copy .af-vehicle-details{
          display:flex!important;align-items:center!important;justify-content:center!important;
          width:100%!important;min-height:44px!important;height:44px!important;
          margin-top:auto!important;padding:0 12px!important;box-sizing:border-box!important;
          background:#141414!important;border:0!important;border-radius:4px!important;
          color:#fff!important;font-size:11px!important;font-weight:600!important;
          letter-spacing:.07em!important;text-align:center!important;
        }
        .autos-fresh .af-vehicle-copy .af-vehicle-details:hover{background:#303030!important;text-decoration:none!important}
        .autos-fresh .af-see-more-wrap{display:flex!important;justify-content:flex-end!important;margin:4px 18px 0!important}
        .autos-fresh .af-see-more{
          display:inline-flex!important;align-items:center!important;gap:7px!important;
          padding:0!important;background:transparent!important;border:0!important;
          color:#141414!important;font-size:13.5px!important;font-weight:600!important;
          letter-spacing:0!important;
        }
        .autos-fresh .af-see-more:hover{background:transparent!important;text-decoration:underline!important}
        .autos-fresh .af-categories{
          display:flex!important;flex-wrap:nowrap!important;gap:10px!important;
          overflow-x:auto!important;overflow-y:hidden!important;white-space:nowrap!important;
          margin:26px 0 20px!important;padding:0 18px 4px!important;
          border:0!important;scrollbar-width:none!important;
        }
        .autos-fresh .af-categories::-webkit-scrollbar{display:none!important}
        .autos-fresh .af-categories button{
          flex:0 0 auto!important;padding:7px 14px!important;border:0!important;
          border-radius:5px!important;background:transparent!important;
          color:#141414!important;font-size:13px!important;font-weight:500!important;
          line-height:1.2!important;letter-spacing:0!important;
        }
        .autos-fresh .af-categories button.active{
          background:#1c1c1c!important;color:#fff!important;border:0!important;
        }
        @media(max-width:720px){
          .autos-fresh .af-vehicle-rows{gap:18px!important}
          .autos-fresh .af-vehicle-row{padding-left:18px!important;padding-right:18px!important}
          .autos-fresh .af-vehicle-card{flex-basis:74vw!important;width:74vw!important;max-width:300px!important}
          .autos-fresh .af-vehicle-image{height:155px!important;min-height:155px!important}
          .autos-fresh .af-vehicle-copy h3{font-size:17px!important}
          .autos-fresh .af-vehicle-copy p.af-vehicle-condition,
          .autos-fresh .af-vehicle-copy p.af-vehicle-meta{font-size:13px!important}
          .autos-fresh .af-vehicle-copy strong{font-size:16px!important}
          .autos-fresh .af-vehicle-copy .af-vehicle-details{height:44px!important;min-height:44px!important}
          .autos-fresh .af-categories{margin-top:22px!important;margin-bottom:18px!important}
        }

        /* Second hero slide: show the supplied blue-lit vehicle image in full, without copy or a dark overlay. */
        .autos-fresh .af-slide:has(.af-slide-image-second){padding:0!important;background:#080b10!important}
        .autos-fresh .af-slide-image-second{
          inset:0!important;width:100%!important;height:100%!important;
          object-fit:contain!important;object-position:center center!important;
          background:#080b10!important;
        }

        /* Approved luxury vehicle catalogue: three vehicles per row, all inventory rows retained */
        .autos-fresh .af-catalogue{background:#08090b!important;color:#fff!important;padding:72px clamp(18px,5vw,76px) 82px!important}
        .autos-fresh .af-catalogue-head h2{color:#fff!important;font-family:Georgia,serif;font-weight:400!important;letter-spacing:-.8px}
        .autos-fresh .af-catalogue-head p:not(.af-eyebrow){color:#b9b4af!important;font-size:15px!important}
        .autos-fresh .af-catalogue-head>a{color:#c9c1ba!important}
        .autos-fresh .af-catalogue-head>a b{color:#c49a7d!important}
        .autos-fresh .af-categories{border-color:#393633!important}
        .autos-fresh .af-categories button{color:#bdb6af!important}
        .autos-fresh .af-categories button.active{color:#d1ad92!important;border-color:#c49a7d!important}
        .autos-fresh .af-vehicle-rows{display:flex!important;flex-direction:column!important;gap:20px!important;width:100%!important}
        .autos-fresh .af-vehicle-row{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:18px!important;width:100%!important;overflow:visible!important;padding:0!important;scroll-snap-type:none!important}
        .autos-fresh .af-vehicle-card{display:flex!important;flex-direction:column!important;min-width:0!important;width:auto!important;max-width:none!important;flex:initial!important;background:#111214!important;border:1px solid #302c29!important;border-radius:2px!important;box-shadow:0 14px 34px rgba(0,0,0,.28)!important;scroll-snap-align:none!important}
        .autos-fresh .af-vehicle-image{height:clamp(145px,19vw,260px)!important;min-height:0!important;margin:0!important;padding:10px!important;background:#fff!important}
        .autos-fresh .af-vehicle-image img{width:100%!important;height:100%!important;object-fit:contain!important}
        .autos-fresh .af-vehicle-copy{padding:17px 17px 19px!important;align-items:flex-start!important}
        .autos-fresh .af-vehicle-copy h3{font-family:Georgia,serif!important;font-size:clamp(15px,1.45vw,21px)!important;line-height:1.25!important;font-weight:400!important;color:#f5f1ed!important;min-height:0!important;margin-bottom:8px!important}
        .autos-fresh .af-vehicle-copy .af-vehicle-condition{font-size:9px!important;letter-spacing:1.1px!important;color:#c49a7d!important;text-transform:uppercase!important;margin:0 0 7px!important}
        .autos-fresh .af-vehicle-copy p.af-vehicle-meta{font-size:11px!important;color:#aaa39d!important;margin:0 0 12px!important}
        .autos-fresh .af-vehicle-meta span{color:#c49a7d!important}
        .autos-fresh .af-vehicle-copy strong{font-size:15px!important;color:#f1e9e2!important;margin:0 0 15px!important}
        .autos-fresh .af-vehicle-copy .af-vehicle-details{min-height:40px!important;padding:10px 12px!important;background:#9c755b!important;color:#fff!important;font-size:9px!important;letter-spacing:1px!important}
        .autos-fresh .af-see-more{background:#9c755b!important}
        .autos-fresh .af-empty{color:#c8c1ba!important}
        @media(max-width:700px){
          .autos-fresh .af-catalogue{padding:48px 12px 58px!important}
          .autos-fresh .af-catalogue-head{display:block!important}
          .autos-fresh .af-catalogue-head h2{font-size:32px!important}
          .autos-fresh .af-catalogue-head p:not(.af-eyebrow){font-size:13px!important}
          .autos-fresh .af-categories{gap:20px!important;margin:28px 0 22px!important}
          .autos-fresh .af-categories button{font-size:13px!important}
          .autos-fresh .af-vehicle-row{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px!important}
          .autos-fresh .af-vehicle-image{height:90px!important;padding:4px!important}
          .autos-fresh .af-vehicle-copy{padding:9px 7px 10px!important}
          .autos-fresh .af-vehicle-copy h3{font-size:11px!important;overflow-wrap:anywhere!important}
          .autos-fresh .af-vehicle-copy .af-vehicle-condition{font-size:7px!important;letter-spacing:.4px!important}
          .autos-fresh .af-vehicle-copy p.af-vehicle-meta{font-size:8px!important}
          .autos-fresh .af-vehicle-copy strong{font-size:9px!important;margin-bottom:9px!important}
          .autos-fresh .af-vehicle-copy .af-vehicle-details{font-size:7px!important;letter-spacing:.3px!important;padding:7px 3px!important;min-height:30px!important;gap:3px!important}
          .autos-fresh .ae-pathways{gap:8px!important;padding:14px 10px!important}
          .autos-fresh .ae-pathway-card{height:220px!important}
        }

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
      
        /* Match the approved reference carousel without redesigning it */
        .autos-fresh .af-catalogue{position:relative;min-height:0;padding:65px 0 42px;text-align:center;background:#09090b;color:#fff;overflow:hidden}
        .autos-fresh .af-catalogue:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 70%,rgba(126,77,51,.24),transparent 52%),linear-gradient(180deg,#08090b,#15100e 60%,#08090b);pointer-events:none}
        .autos-fresh .af-model-heading{position:relative;z-index:1;margin:0 18px 72px}
        .autos-fresh .af-model-heading>span{font-size:10px;letter-spacing:3px;color:#b9a18f}
        .autos-fresh .af-model-heading h2{font-family:Georgia,"Times New Roman",serif;font-size:clamp(29px,4vw,44px);line-height:1.15;font-weight:400;margin:12px 0 0;color:#fff}
        .autos-fresh .af-model-explore-more{display:inline-flex;align-items:center;gap:18px;margin-top:22px;padding:12px 20px;border:1px solid rgba(201,177,143,.75);color:#e4cfb2;font-size:10px;letter-spacing:1.2px;text-transform:uppercase;transition:background .2s,color .2s}
        .autos-fresh .af-model-explore-more:hover{background:#c9b18f;color:#17120e}
        .autos-fresh .af-model-explore-more span{font-size:16px}
        .autos-fresh .af-catalogue-carousel{position:relative;z-index:1;display:flex;gap:28px;width:100vw;max-width:100vw;margin-left:calc((100% - 100vw)/2);overflow-x:auto;overflow-y:hidden;padding:0 7vw 8px;scroll-snap-type:x mandatory;scroll-behavior:smooth;overscroll-behavior-x:contain;overscroll-behavior-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;touch-action:pan-x pan-y}
        .autos-fresh .af-catalogue-carousel::-webkit-scrollbar{display:none}
        .autos-fresh .af-catalogue-slide{position:relative;flex:0 0 min(86vw,1100px);min-width:0;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center}
        .autos-fresh .af-catalogue-image{position:relative;width:100%;aspect-ratio:1.4;display:flex;align-items:center;justify-content:center;background:#fff;overflow:visible}
        .autos-fresh .af-catalogue-image img{display:block;width:100%;height:100%;object-fit:contain;object-position:center;background:#fff}
        .autos-fresh .af-catalogue-no-image{width:100%;height:100%;display:grid;place-items:center;background:#fff;color:#888;letter-spacing:3px;font-size:12px}
        .autos-fresh .af-catalogue-arrow{position:absolute;top:50%;transform:translateY(-50%);width:42px;height:54px;border:1px solid rgba(255,255,255,.45);border-radius:28px;background:rgba(20,20,20,.45);color:#fff;font-size:27px;line-height:1;cursor:pointer;z-index:2}
        .autos-fresh .af-catalogue-prev{left:-20px}
        .autos-fresh .af-catalogue-next{right:-20px}
        .autos-fresh .af-catalogue-details{width:100%;padding:46px 8px 0;display:flex;flex-direction:column;align-items:center;text-align:center}
        .autos-fresh .af-catalogue-index{font-size:10px;letter-spacing:2px;color:#bca38f;margin-bottom:24px}
        .autos-fresh .af-catalogue-details h3{font-family:Georgia,"Times New Roman",serif;font-size:clamp(19px,2.1vw,25px);line-height:1.25;font-weight:400;color:#fff;text-transform:uppercase;margin:0 0 8px}
        .autos-fresh .af-catalogue-details p{font-size:12px;color:#aaa;margin:0 0 12px}
        .autos-fresh .af-catalogue-price{font-size:15px;font-weight:600;color:#fff;margin:0 0 24px}
        .autos-fresh .af-catalogue-actions{display:flex;align-items:center;justify-content:center;gap:14px}
        .autos-fresh .af-catalogue-actions a{min-width:108px;padding:14px 23px;border:1px solid rgba(255,255,255,.35);border-radius:28px;color:#fff!important;font-size:12px;text-align:center}
        .autos-fresh .af-catalogue-actions a:last-child{background:#9c755b;border-color:#9c755b}
        @media(max-width:700px){
          .autos-fresh .af-catalogue{padding:48px 0 38px}
          .autos-fresh .af-model-heading{margin:0 18px 72px}
          .autos-fresh .af-model-heading h2{font-size:29px}
          .autos-fresh .af-catalogue-carousel{width:100vw;max-width:100vw;margin-left:calc((100% - 100vw)/2);gap:20px;padding:0 7vw 6px}
          .autos-fresh .af-catalogue-slide{flex-basis:86vw;scroll-snap-align:center}
          .autos-fresh .af-catalogue-image{aspect-ratio:1.4;height:auto}
          .autos-fresh .af-catalogue-details{padding:46px 5px 0}
          .autos-fresh .af-catalogue-index{margin-bottom:24px}
          .autos-fresh .af-catalogue-details h3{font-size:18px}
          .autos-fresh .af-catalogue-details p{font-size:11px;margin-bottom:12px}
          .autos-fresh .af-catalogue-price{font-size:14px;margin-bottom:22px}
          .autos-fresh .af-catalogue-actions a{min-width:108px;padding:12px 19px}
          .autos-fresh .af-catalogue-arrow{width:40px;height:52px}
          .autos-fresh .af-catalogue-prev{left:-19px}
          .autos-fresh .af-catalogue-next{right:-19px}
        }
        /* Dedicated tablet system: independently compose portrait and landscape.
           All rules are tablet-scoped; mobile and desktop styles remain untouched. */
        @media (min-width:721px) and (max-width:1366px) and (hover:none) and (pointer:coarse) {
          .autos-fresh { overflow-x:hidden!important; }
          .autos-fresh .af-top {
            position:fixed!important; height:82px!important; padding:0 30px!important;
            display:flex!important; align-items:center!important; gap:20px!important;
          }
          .autos-fresh .af-wordmark-main { font-size:26px!important; }
          .autos-fresh .af-wordmark-sub { font-size:7px!important; letter-spacing:2px!important; }
          .autos-fresh .af-nav { gap:clamp(12px,1.8vw,20px)!important; font-size:10px!important; letter-spacing:1px!important; }
          .autos-fresh .af-group-home { padding:9px 10px!important; margin:0!important; font-size:9px!important; letter-spacing:.8px!important; }
          .autos-fresh .af-hero {
            position:relative!important; height:clamp(700px,calc(100svh - 82px),850px)!important;
            min-height:700px!important; margin:0 0 0!important; padding:0!important;
            overflow:visible!important; isolation:isolate!important; background:#090b0e!important;
          }
          .autos-fresh .af-slides { position:absolute!important; inset:0!important; overflow:hidden!important; background:#090b0e!important; }
          .autos-fresh .af-slide {
            position:absolute!important; inset:0!important; display:flex!important; align-items:center!important;
            padding:125px 7vw 205px!important; overflow:hidden!important; background:transparent!important;
          }
          .autos-fresh .af-slide-picture,
          .autos-fresh .af-slide-picture-first {
            position:absolute!important; inset:0!important; display:block!important;
            width:100%!important; height:100%!important; overflow:hidden!important; z-index:0!important;
          }
          .autos-fresh .af-slide-image,
          .autos-fresh .af-slide-image-first,
          .autos-fresh .af-slide-image-second {
            position:absolute!important; inset:0!important; display:block!important;
            width:100%!important; height:100%!important; max-width:none!important; max-height:none!important;
            object-fit:cover!important; object-position:center 48%!important; background:transparent!important;
          }
          .autos-fresh .af-slide-shade { position:absolute!important; inset:0!important; z-index:1!important; }
          .autos-fresh .af-copy { z-index:2!important; max-width:58vw!important; }
          .autos-fresh .af-eyebrow { font-size:9px!important; letter-spacing:2px!important; margin-bottom:18px!important; }
          .autos-fresh .af-copy h1 { font-size:clamp(48px,6vw,68px)!important; line-height:1.04!important; margin-bottom:18px!important; }
          .autos-fresh .af-description { max-width:430px!important; font-size:14px!important; line-height:1.65!important; margin-bottom:24px!important; }
          .autos-fresh .af-primary,.autos-fresh .af-secondary { min-height:46px!important; padding:0 17px!important; gap:16px!important; font-size:10px!important; }
          .autos-fresh .af-indicators { left:7vw!important; bottom:190px!important; z-index:5!important; }
          .autos-fresh .af-market-panels {
            position:absolute!important; z-index:8!important; left:50%!important; right:auto!important;
            top:auto!important; bottom:0!important; transform:translateX(-50%)!important;
            width:calc(100% - 9vw)!important; max-width:1040px!important;
            display:grid!important; grid-template-columns:repeat(2,minmax(0,1fr))!important;
            border-radius:3px!important; overflow:hidden!important; background:#fff!important;
            box-shadow:0 12px 34px #0002!important; margin:0!important;
          }
          .autos-fresh .af-market-card {
            min-width:0!important; min-height:150px!important; padding:20px 22px!important;
            display:flex!important; align-items:center!important; justify-content:center!important;
            background:#fff!important; backdrop-filter:none!important;
          }
          .autos-fresh .af-market-card+.af-market-card { border-top:0!important; border-left:1px solid #e7e7e7!important; }
          .autos-fresh .af-market-text { gap:9px!important; width:100%!important; }
          .autos-fresh .af-market-card small { font-size:9px!important; letter-spacing:1.4px!important; }
          .autos-fresh .af-market-card strong { font-size:clamp(16px,1.7vw,20px)!important; line-height:1.3!important; }
          .autos-fresh .af-market-action { min-width:0!important; min-height:36px!important; padding:8px 11px!important; font-size:10px!important; }
          .autos-fresh .af-catalogue { padding:68px 5vw 60px!important; }
          .autos-fresh .af-model-heading { margin:0 0 48px!important; }
          .autos-fresh .af-model-heading h2 { font-size:clamp(34px,4vw,46px)!important; }
          .autos-fresh .af-catalogue-carousel { gap:22px!important; padding:0 5vw 12px!important; }
          .autos-fresh .af-catalogue-slide { flex:0 0 min(82vw,900px)!important; }
          .autos-fresh .af-catalogue-image { aspect-ratio:1.55!important; }
          .autos-fresh .af-catalogue-details { padding:30px 12px 0!important; }
          .autos-fresh .af-catalogue-details h3 { font-size:23px!important; }
          .autos-fresh .af-video { height:clamp(390px,52vw,540px)!important; }
          .autos-fresh .ae-image-panel { height:clamp(520px,66vw,700px)!important; min-height:520px!important; }
          .autos-fresh .ae-panel-copy { left:6vw!important; bottom:7vw!important; max-width:48vw!important; }
          .autos-fresh .ae-panel-copy h2 { font-size:clamp(38px,4.5vw,54px)!important; }
          .autos-fresh .ae-financing { height:clamp(500px,60vw,650px)!important; min-height:500px!important; }
          .autos-fresh .ae-financing-copy { left:6vw!important; bottom:6vw!important; max-width:48vw!important; }
          .autos-fresh .ae-pathways { grid-template-columns:repeat(3,minmax(0,1fr))!important; gap:12px!important; padding:16px 2vw!important; }
          .autos-fresh .ae-pathway-card { height:clamp(250px,34vw,360px)!important; }
          .autos-fresh .ae-offers { height:clamp(500px,62vw,650px)!important; min-height:500px!important; }
          .autos-fresh .af-footer { padding:54px 5vw 22px!important; }
          .autos-fresh .af-footer-main { grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)!important; gap:34px!important; }
          .autos-fresh .af-footer-directory { gap:22px!important; }
          .autos-fresh .af-footer-links a { font-size:13px!important; }
        }
        @media (min-width:721px) and (max-width:1366px) and (hover:none) and (pointer:coarse) and (orientation:portrait) {
          .autos-fresh .ae-pathways {
            grid-template-columns:repeat(2,minmax(0,1fr))!important;
            gap:12px!important;
            padding:16px 2vw!important;
          }
          .autos-fresh .ae-pathway-card { height:clamp(220px,30vw,280px)!important; }
          .autos-fresh .ae-pathway-card:last-child {
            grid-column:1 / -1!important;
            height:clamp(230px,31vw,300px)!important;
          }
          .autos-fresh .ae-pathway-card-consign {
            display:grid!important;
            grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)!important;
            align-items:stretch!important;
            background:#111!important;
          }
          .autos-fresh .ae-pathway-card-consign:after { display:none!important; }
          .autos-fresh .ae-pathway-card-consign img.ae-consign-image {
            display:block!important;
            grid-column:1!important;
            grid-row:1!important;
            width:100%!important;
            height:100%!important;
            min-width:0!important;
            object-fit:cover!important;
            object-position:center!important;
            transform:none!important;
          }
          .autos-fresh .ae-pathway-card-consign span {
            position:relative!important;
            z-index:1!important;
            grid-column:2!important;
            grid-row:1!important;
            align-self:center!important;
            width:auto!important;
            left:auto!important;
            bottom:auto!important;
            padding:24px clamp(18px,3vw,42px)!important;
            transform:none!important;
            text-align:left!important;
            font-family:Georgia,"Times New Roman",serif!important;
            font-size:clamp(24px,3.3vw,40px)!important;
            line-height:1.15!important;
            letter-spacing:.02em!important;
            color:#fff!important;
          }
          .autos-fresh .af-hero { height:clamp(760px,92svh,900px)!important; min-height:760px!important; }
          .autos-fresh .af-slide { padding:135px 6vw 220px!important; align-items:flex-start!important; }
          .autos-fresh .af-copy { max-width:70vw!important; margin-top:7vh!important; }
          .autos-fresh .af-copy h1 { font-size:clamp(48px,7.2vw,66px)!important; }
          .autos-fresh .af-market-panels { width:calc(100% - 7vw)!important; }
          .autos-fresh .af-market-card { min-height:164px!important; padding:18px!important; }
          .autos-fresh .af-catalogue-slide { flex-basis:88vw!important; }
          .autos-fresh .ae-pathways { grid-template-columns:1fr 1fr!important; }
          .autos-fresh .ae-pathway-card:last-child { grid-column:1 / -1!important; height:300px!important; }
        }
        @media (min-width:721px) and (max-width:1366px) and (hover:none) and (pointer:coarse) and (orientation:landscape) {
          .autos-fresh .af-hero { height:clamp(650px,calc(100svh - 82px),760px)!important; min-height:650px!important; }
          .autos-fresh .af-slide { padding:112px 6vw 190px!important; }
          .autos-fresh .af-copy { max-width:52vw!important; }
          .autos-fresh .af-copy h1 { font-size:clamp(44px,5vw,60px)!important; }
          .autos-fresh .af-market-panels { width:calc(100% - 8vw)!important; }
          .autos-fresh .af-market-card { min-height:132px!important; padding:16px 20px!important; }
          .autos-fresh .af-catalogue-slide { flex-basis:78vw!important; }
          .autos-fresh .ae-pathways { grid-template-columns:repeat(3,minmax(0,1fr))!important; }
        }
        /* Keep the already-approved mobile presentation unchanged. */
        @media(max-width:720px){
          .autos-fresh .af-hero{
            padding-bottom:0!important;
            margin-bottom:148px!important;
            background:#0b0c0e!important;
          }
          .autos-fresh .af-slides,
          .autos-fresh .af-slide{background:transparent!important}
          .autos-fresh .af-slide:has(.af-slide-image-second){padding:0!important}
          .autos-fresh .af-market-panels{
            bottom:-148px!important;
            margin-bottom:0!important;
          }
          .autos-fresh .af-slide-image-first,
          .autos-fresh .af-slide-image-second{
            object-fit:contain!important;
            object-position:center center!important;
            background:transparent!important;
          }
        }

        /* Autos header refinement: align desktop navigation and give the mobile menu a clean, deliberate control and dropdown. */
        .autos-fresh .af-top{gap:clamp(14px,2vw,30px)}
        .autos-fresh .af-wordmark{flex:0 0 auto;display:flex;flex-direction:column;gap:3px;line-height:1}
        .autos-fresh .af-wordmark-main{font-family:Georgia,"Times New Roman",serif;font-size:clamp(23px,2vw,29px);letter-spacing:2px;color:#fff}
        .autos-fresh .af-wordmark-main i{color:#c9a65c;font-style:normal}
        .autos-fresh .af-wordmark-sub{font-size:8px;letter-spacing:2.5px;font-weight:700;color:#d8d8d8}
        .autos-fresh .af-nav{gap:clamp(16px,2.1vw,30px);white-space:nowrap}
        .autos-fresh .af-nav a{transition:color .2s ease,opacity .2s ease}
        .autos-fresh .af-nav a:hover{color:#e2c17b!important;opacity:1}
        @media(min-width:721px){
          .autos-fresh .af-wordmark{order:1}
          .autos-fresh .af-nav{order:2;margin-left:auto}
          .autos-fresh .af-group-home{order:3;margin-left:0;margin-right:0;flex:0 0 auto}
          .autos-fresh .af-menu{display:none!important}
          .autos-fresh .af-nav-group{padding:9px 12px}
        }
        @media(max-width:720px){
          .autos-fresh .af-top{gap:10px}
          .autos-fresh .af-wordmark{min-width:0}
          .autos-fresh .af-wordmark-main{font-size:24px;letter-spacing:1.7px}
          .autos-fresh .af-wordmark-sub{font-size:7px;letter-spacing:1.8px}
          .autos-fresh .af-group-home{margin-left:auto;margin-right:0;min-height:38px;display:inline-flex;align-items:center}
          .autos-fresh .af-menu{width:42px;height:42px;flex:0 0 42px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:0;border:1px solid #c9a65c88;border-radius:2px;background:#ffffff08;cursor:pointer}
          .autos-fresh .af-menu span{width:19px;height:1.5px;margin:0;background:#f5f1e8;transition:transform .2s ease,opacity .2s ease}
          .autos-fresh .af-nav{top:76px;left:12px;right:12px;padding:12px 18px;gap:0;border:1px solid #c9a65c55;border-top:2px solid #c9a65c;background:rgba(10,12,15,.98);box-shadow:0 18px 38px #0009;backdrop-filter:blur(14px);z-index:120}
          .autos-fresh .af-nav a{width:100%;padding:15px 2px;border-bottom:1px solid #ffffff18;font-size:11px;letter-spacing:1.4px}
          .autos-fresh .af-nav a:last-child{border-bottom:0}
          .autos-fresh .af-nav .af-nav-group{width:100%;margin-top:10px;padding:13px 12px;border:1px solid #c9a65c88;color:#f2d99f!important}
        }

`}</style>
    </main>
  );
}