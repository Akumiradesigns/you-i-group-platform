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
    image: `${MEDIA_BASE}IMG_9850.jpeg`,
    primary: "Book A Test Drive",
    primaryHref: "https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20book%20a%20test%20drive.",
    secondary: "Explore Vehicles",
    secondaryHref: "#buy-vehicle"
  },
  {
    eyebrow: "YOU & I AUTOS  •  VEHICLE SOURCING, SUPPLY & RENTAL",
    title: <>Find the right car.<br /><em>Make your next move.</em></>,
    copy: "Vehicle sourcing, supply and rental services, alongside a carefully presented vehicle marketplace.",
    image: `${MEDIA_BASE}F3A58424-632E-4F62-B7BD-EF1CBA684F42.png`,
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
    vehicleTracksRef.current?.querySelectorAll<HTMLElement>(".af-vehicle-row").forEach((track) => {
      track.scrollTo({ left: 0, behavior: "smooth" });
    });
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
    () => [0, 1, 2].map((row) => visibleVehicles.slice(row * 3, row * 3 + 3)).filter((row) => row.length > 0),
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
            <Link className="af-nav-group" href="/" onClick={() => setMenuOpen(false)}>You &amp; I Group Home ↗</Link>
          </nav>
        </div>

        <div className="af-slides">
          {slides.map((item, index) => (
            <article className={index === slide ? "af-slide active" : "af-slide"} key={item.eyebrow} aria-hidden={index !== slide}>
              <img className="af-slide-image" src={item.image} alt={index === 0 ? "Bugatti hero vehicle" : "You & I Autos luxury showroom"} />
              <div className="af-slide-shade" />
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
              <small>BRAND NEW &amp; PRE-ORDER</small>
              <strong>Be first to discover the latest arrivals and reserve your next drive</strong>
              <a className="af-market-action" href="/business/autos/vehicles?condition=BRAND_NEW">Explore New Arrivals <b aria-hidden="true">→</b></a>
            </div>
          </article>
          <article className="af-market-card">
            <div className="af-market-text">
              <small>FOREIGN &amp; NIGERIAN USED</small>
              <strong>Explore carefully selected vehicles, ready for the road</strong>
              <a className="af-market-action" href="/business/autos/vehicles?condition=USED">Explore Used Collection <b aria-hidden="true">→</b></a>
            </div>
          </article>
        </div>
  
    </section>



      <section className="af-catalogue" id="buy-vehicle">
        <div className="af-catalogue-head"><div><p className="af-eyebrow dark">THE VEHICLE MARKETPLACE</p><h2>Explore Our Full Collection</h2><p>Browse every available vehicle — brand new, pre-order, foreign-used and Nigerian-used — all in one place.</p></div><a href="#autos-contact">Need help finding a car? <b>Talk to our team ↗</b></a></div>

        <div className="af-categories" role="group" aria-label="Filter vehicles by category">{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
        {loading ? <p className="af-empty">Loading available vehicles…</p> : visibleVehicles.length ? (
          <>
            <div className="af-vehicle-rows" ref={vehicleTracksRef} aria-label="Featured vehicles">
              {vehicleRows.map((row, rowIndex) => (
                <div className="af-vehicle-row" key={`vehicle-row-${rowIndex}`} aria-label={`Vehicle row ${rowIndex + 1}`}>
                  {row.map((vehicle) => (
                    <article className="af-vehicle-card" key={vehicle.id}>
                      <div className="af-vehicle-image">{vehicle.images[0]?.url ? <><img src={vehicle.images[0].url} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; const fallback = event.currentTarget.parentElement?.querySelector(".af-no-image"); fallback?.classList.add("is-visible"); }} /><div className="af-no-image">YOU & I AUTOS</div></> : <div className="af-no-image is-visible">YOU & I AUTOS</div>}</div>
                      <div className="af-vehicle-copy">
                        <h3>{vehicle.make} {vehicle.model}</h3>
                        <p className="af-vehicle-condition">{vehicle.condition.replace(/_/g, " ")}</p>
                        <p className="af-vehicle-meta">{vehicle.year} <span>·</span> {vehicle.vehicleType}{vehicle.fuelType ? <> <span>·</span> {vehicle.fuelType}</> : null}</p>
                        <strong>₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                        <Link className="af-vehicle-details" href={`/business/autos/vehicles/${encodeURIComponent(vehicle.id)}`}>EXPLORE THIS VEHICLE <span aria-hidden="true">▸</span></Link>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            </div>
            <div className="af-see-more-wrap"><Link className="af-see-more" href="/business/autos/vehicles">View All Vehicles <span aria-hidden="true">▸</span></Link></div>
          </>
        ) : <p className="af-empty">Vehicle listings will appear here as they are added to the Autos inventory. Contact our team if you need help sourcing a particular vehicle.</p>}
      </section>

      <section className="af-video-page" id="autos-video-page">
      <section className="af-video" id="vehicle-videos">
        <div className="af-video-poster" aria-hidden="true" />
        <video ref={videoRef} className="af-video-bg" autoPlay muted loop playsInline controls={false} disablePictureInPicture disableRemotePlayback controlsList="nodownload noplaybackrate noremoteplayback" tabIndex={-1} preload="auto" aria-label="Premium AI automotive cinematic commercial showing a luxury vehicle"><source src="https://media.contra.com/video/upload/fl_progressive/q_auto%3Abest%2Cw_1300/cvqhmqhii7owr1ownvmr.mp4" type="video/mp4" /></video>
        <div className="af-video-shade" />
      </section>
      <div className="af-video-cta"><Link href="/business/autos/videos">Discover More <span>↗</span></Link></div>
      </section>

      <section className="af-service-page" id="autos-service-page">
        <div className="af-service-page-head">
          <div><p className="af-eyebrow dark">HOW WE CAN HELP</p><h2>Explore our <em>services.</em></h2></div>
          <a href="#autos-service-page">View all services <b>↗</b></a>
        </div>
        <div className="af-service-page-grid">
          {[
            { name: "Pre-Order", slug: "pre-order", label: "ORDER A VEHICLE", copy: "Tell us the car you want, and we will check availability, price and delivery details for you." },
            { name: "Vehicle Sourcing", slug: "vehicle-sourcing", label: "WE FIND IT FOR YOU", copy: "Tell us your preferred car and budget. We will help find options that match what you need." },
            { name: "Car Rentals", slug: "car-rentals", label: "HIRE A CAR", copy: "Choose the type of car and dates you need. We will confirm availability and rental cost." },
            { name: "Car Financing", slug: "car-financing", label: "YOUR DREAM CAR, MADE EASIER", copy: "Pay just 40% upfront. We process the documents, and you can drive your chosen car home." }
          ].map((service) => {
            const serviceImages: Record<string, { src: string; alt: string }> = {
              "Pre-Order": { src: `${MEDIA_BASE}IMG_0655.jpeg`, alt: "White Range Rover available for pre-order" },
              "Vehicle Sourcing": { src: `${MEDIA_BASE}IMG_0654.jpeg`, alt: "Premium showroom displaying luxury vehicles for sourcing" },
              "Car Rentals": { src: `${MEDIA_BASE}IMG_0653.jpeg`, alt: "Customer receiving a vehicle key at a luxury car rental desk" },
              "Car Financing": { src: `${MEDIA_BASE}IMG_0656.jpeg`, alt: "Couple reviewing a vehicle financing proposal with a consultant" }
            };
            const image = serviceImages[service.name];
            return (
              <Link className="af-service-page-card" href={`/business/autos/services/${service.slug}`} key={service.name}>
                <div className="af-service-page-image"><img src={image.src} alt={image.alt} loading="lazy" /></div>
                <div className="af-service-page-copy"><span className="af-service-kicker">{service.label}</span><h3>{service.name}</h3><p>{service.copy}</p><b>Explore service <span aria-hidden="true">↗</span></b></div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="af-finance" id="car-loan">
        <div className="af-finance-content">
          <p className="af-finance-eyebrow"><span /> YOU &amp; I AUTOS FINANCE</p>
          <h2>Drive Your <em>Dream Car</em> with Ease.</h2>
          <p className="af-finance-lead">Your desired car could be closer than you think. You do not have to pay the full price upfront.</p>
          <p className="af-finance-body">At You &amp; I Autos, you can get started with just 40% of the agreed vehicle price. We will process the necessary documents so you can take your chosen car home.</p>
          <p className="af-finance-close">Enjoy the freedom and comfort of owning the car you want, with a payment arrangement that makes getting behind the wheel easier.</p>
          <Link href="/business/autos/services/car-financing" className="af-finance-cta">Explore Car Financing <b>↗</b></Link>
        </div>
        <div className="af-finance-image" role="img" aria-label="Vehicle financing concept with a luxury car and finance card" />
      </section>

      <section className="af-contact-page" id="autos-contact-page">
      <section className="af-contact" id="autos-contact"><div><p className="af-eyebrow">LET’S FIND YOUR NEXT CAR</p><h2>Ready when you are.</h2><p>Speak with You & I Autos about vehicle sourcing, supply, rental or a car you would like to purchase.</p></div><a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20make%20an%20enquiry." target="_blank" rel="noreferrer">Chat with our team ↗</a></section>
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
              <nav className="af-footer-links" aria-label="Explore You & I Autos"><h3>DISCOVER</h3><Link href="/business/autos/vehicles?condition=BRAND_NEW">New &amp; Pre-Order</Link><Link href="/business/autos/vehicles?condition=USED">Foreign &amp; Nigerian Used</Link><Link href="/business/autos/vehicles">Vehicle Collection</Link><Link href="/business/autos/videos">The Video Gallery</Link></nav>
              <nav className="af-footer-links" aria-label="You & I Autos services"><h3>OUR SERVICES</h3><Link href="/business/autos/services/pre-order">Pre-Order</Link><Link href="/business/autos/services/vehicle-sourcing">Vehicle Sourcing</Link><Link href="/business/autos/services/car-rentals">Car Rentals</Link><Link href="/business/autos/services/car-financing">Car Financing</Link></nav>
            </div>

          </div>
          <div className="af-footer-bottom"><span>© {new Date().getFullYear()} YOU &amp; I AUTOS. ALL RIGHTS RESERVED.</span><Link href="/">A MEMBER OF YOU &amp; I GROUP OF COMPANIES</Link><button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button></div>
        </div>
      </footer>
      </section>

      <style jsx global>{`
        .autos-fresh{background:#090b0e;color:#f4f1eb;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .autos-fresh a{color:inherit;text-decoration:none}
        .af-hero{height:min(900px,92svh);min-height:700px;position:relative;margin-bottom:292px;background:#090b0e;color:#fff}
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
        .af-slide-image{position:absolute;z-index:0;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;display:block}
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
        
        .af-video-cta{display:flex;justify-content:center;padding:26px 20px 34px;background:#f6f6f4}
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
        @media(max-width:720px){
          .af-hero{height:min(820px,90svh);min-height:700px;margin-bottom:160px}
          .af-top{height:76px;padding:0 20px}
          .af-top img{width:118px;height:60px}
          .af-group-home{margin-left:auto;margin-right:10px;padding:9px 10px;font-size:8px;letter-spacing:.8px;gap:5px}
          .af-group-home span{font-size:15px}
          .af-nav-group{width:100%;padding:13px 14px}
          .af-menu{display:block}
          .af-nav{display:none;position:absolute;top:76px;left:0;right:0;background:#101114;padding:24px;flex-direction:column;align-items:flex-start;gap:22px}
          .af-nav.is-open{display:flex}
          .af-slide{padding:120px 25px 190px}.af-slide-image{object-position:60% center}
          .af-copy h1{font-size:clamp(43px,11vw,62px);letter-spacing:-1.8px}
          .af-description{font-size:14px;line-height:1.7}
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
        .autos-fresh{background:#fff!important;color:#202124!important}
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


        /* Vertical full-page Autos experience: each major section is a slide.
           Tall panels remain scrollable; the next panel snaps into view after them. */
        .autos-fresh{
          height:100svh!important;
          min-height:100svh!important;
          overflow-x:hidden!important;
          overflow-y:auto!important;
          overscroll-behavior-y:contain;
          scroll-snap-type:y mandatory;
          scroll-behavior:smooth;
          scrollbar-width:none;
          -webkit-overflow-scrolling:touch;
        }
        .autos-fresh::-webkit-scrollbar{display:none}
        .autos-fresh>.af-hero,
        .autos-fresh>.af-catalogue,
        .autos-fresh>.af-video-page,
        .autos-fresh>.af-service-page,
        .autos-fresh>.af-finance,
        .autos-fresh>.af-contact-page{
          scroll-snap-align:start;
          scroll-snap-stop:always;
          position:relative;
          min-height:100svh;
        }
        .autos-fresh>.af-video-page,
        .autos-fresh>.af-contact-page{
          display:flex;
          flex-direction:column;
          justify-content:center;
        }
        .autos-fresh>.af-video-page .af-video{
          flex:1 1 auto;
          min-height:calc(100svh - 96px);
          height:auto!important;
        }
        .autos-fresh>.af-video-page .af-video-cta{flex:0 0 auto}
        .autos-fresh>.af-contact-page .af-contact{min-height:36svh}
        .autos-fresh>.af-contact-page .af-footer{flex:1 0 auto}
        @media(prefers-reduced-motion:reduce){
          .autos-fresh{scroll-behavior:auto}
        }

        /* Keep the opening hero as one viewport-sized slide, with its two
           collection shortcuts contained inside the slide rather than below it. */
        .autos-fresh>.af-hero{
          height:100svh!important;
          min-height:100svh!important;
          margin-bottom:0!important;
        }
        .autos-fresh .af-market-panels{
          bottom:22px!important;
          width:min(920px,calc(100% - 44px))!important;
          grid-template-columns:repeat(2,minmax(0,1fr))!important;
          border-radius:10px!important;
        }
        .autos-fresh .af-market-card{
          min-height:112px!important;
          padding:13px 18px!important;
        }
        .autos-fresh .af-market-card+.af-market-card{
          border-top:0!important;
          border-left:1px solid #e9e9e9!important;
        }
        .autos-fresh .af-indicators{bottom:150px!important}
        @media(max-width:720px){
          .autos-fresh .af-market-panels{
            bottom:14px!important;
            width:calc(100% - 32px)!important;
          }
          .autos-fresh .af-market-card{
            min-height:108px!important;
            padding:10px 11px!important;
            gap:7px!important;
          }
          .autos-fresh .af-market-card small{font-size:8px!important;letter-spacing:1px!important}
          .autos-fresh .af-market-card strong{font-size:14px!important;line-height:1.2!important}
          .autos-fresh .af-market-card .af-market-action{
            min-width:0!important;min-height:30px!important;padding:7px 8px!important;
            gap:6px!important;font-size:8px!important;letter-spacing:0!important;
          }
          .autos-fresh .af-market-card .af-market-action b{width:20px!important;height:20px!important;font-size:13px!important}
          .autos-fresh .af-indicators{bottom:132px!important}
          .autos-fresh .af-copy{transform:translateY(-34px)}
        }

      `}
</style>
    </main>
  );
}
