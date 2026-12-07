import Link from "next/link";
import MainMenuLink from "@/components/main-menu-link";
import { serviceImage } from "@/lib/service-images";
import { serviceSlug } from "@/lib/service-content";

const services = [
  {
    name: "Pre-Order",
    description: "Have a particular vehicle in mind? Tell us the make, model, year and preferred specification. We will check sourcing options and share the price, estimated delivery and order details for your consideration.",
    detail: "For the vehicle you have in mind",
    image: serviceImage("autos", "Pre-Order"),
  },
  {
    name: "Vehicle Sourcing",
    description: "Looking for a vehicle that is not currently in our collection? Share your preferred make, model, year and budget. We will help identify suitable options and guide you through the details.",
    detail: "Find the right vehicle",
    image: serviceImage("autos", "Vehicle Sourcing"),
  },
  {
    name: "Car Rentals",
    description: "Whether you need a vehicle for a day, a few days or a longer period, tell us what you need and when. Our team will confirm available options, rental rates and booking requirements.",
    detail: "A vehicle when you need one",
    image: serviceImage("autos", "Car Rentals"),
  },
  {
    name: "Car Financing",
    description: "Explore a more flexible way to own your preferred vehicle. You & I Autos offers an arrangement starting with 40% of the agreed vehicle price upfront, with the remaining balance paid over time under agreed terms.",
    detail: "A considered route to ownership",
    image: serviceImage("autos", "Car Financing"),
  },
];

export default function AutosServicesPage() {
  return (
    <main className="autos-services-page">
      <header className="as-nav">
        <Link href="/business/autos" className="as-wordmark" aria-label="You & I Autos home">YOU <i>&amp;</i> I <span>AUTOS</span></Link>
        <nav aria-label="Autos navigation">
          <MainMenuLink className="as-nav-link">Group Home</MainMenuLink>
          <Link className="as-nav-link" href="/business/autos">Autos Home</Link>
        </nav>
      </header>
      <section className="as-hero">
        <div className="as-hero-image" /><div className="as-hero-shade" />
        <div className="as-hero-copy">
          <p className="as-eyebrow">YOU &amp; I AUTOS <span>—</span> SERVICES</p>
          <h1>Move with confidence.</h1>
          <p>From finding the right vehicle to arranging a rental or exploring a more flexible route to ownership, discover how our team can help with your next move.</p>
          <a className="as-hero-link" href="#our-services">Discover our services <span>↓</span></a>
        </div>
        <span className="as-hero-index">YOU &amp; I AUTOS · 01</span>
      </section>
      <section className="as-intro" id="our-services">
        <div><p className="as-section-label">A SERVICE FOR EVERY NEXT MOVE</p><h2>Find the support<br />that fits your journey.</h2></div>
        <p className="as-intro-copy">Every vehicle journey is different. Whether you know exactly what you want or need guidance along the way, explore our services and choose the one that suits your plans.</p>
      </section>
      <section className="as-grid" aria-label="You & I Autos services">
        {services.map((service, index) => (
          <article className="as-card" key={service.name}>
            <Link href={`/business/autos/services/${serviceSlug(service.name)}`} className="as-card-image-link" aria-label={`Explore ${service.name}`}>
              <img src={service.image} alt={`${service.name} — You & I Autos`} loading={index < 2 ? "eager" : "lazy"} />
              <span className="as-card-number">0{index + 1}</span>
            </Link>
            <div className="as-card-copy">
              <p className="as-card-kicker">{service.detail}</p><h3>{service.name}</h3>
              <p className="as-card-description">{service.description}</p>
              <Link className="as-card-link" href={`/business/autos/services/${serviceSlug(service.name)}`}>Explore service <span>↗</span></Link>
            </div>
          </article>
        ))}
      </section>
      <section className="as-contact">
        <div><p className="as-section-label">YOUR NEXT MOVE STARTS HERE</p><h2>Let’s find the right way forward.</h2><p>Choose a service to learn more, then speak with our team about the details that matter to you.</p></div>
        <Link href="/business/autos" className="as-contact-link">Back to You &amp; I Autos <span>↗</span></Link>
      </section>
      <footer className="as-footer"><Link href="/business/autos">YOU &amp; I AUTOS</Link><Link href="/">YOU &amp; I GROUP OF COMPANIES</Link></footer>
      <style>{`
        .autos-services-page{min-height:100vh;background:#08090a;color:#f7f5f2;font-family:Arial,Helvetica,sans-serif}
        .autos-services-page *{box-sizing:border-box}
        .as-nav{height:70px;position:absolute;z-index:5;top:0;left:0;width:100%;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(22px,5vw,76px);border-bottom:1px solid rgba(255,255,255,.13)}
        .as-wordmark{display:flex;align-items:center;gap:5px;color:#fff;text-decoration:none;font-size:16px;letter-spacing:2px;font-weight:600}
        .as-wordmark i{font-family:Georgia,serif;font-weight:400}.as-wordmark span{font-size:9px;letter-spacing:3px;margin-left:7px}
        .as-nav nav{display:flex;align-items:center;gap:26px}.as-nav-link{color:rgba(255,255,255,.88);font-size:12px;text-decoration:none}
        .as-hero{height:min(690px,78vh);min-height:540px;position:relative;display:flex;align-items:center;overflow:hidden;background:#101113}
        .as-hero-image{position:absolute;inset:0;background-image:url("${serviceImage("autos","Vehicle Sourcing")}");background-size:cover;background-position:center 55%;filter:brightness(.55)}
        .as-hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,6,8,.91),rgba(5,6,8,.65) 48%,rgba(5,6,8,.14)),linear-gradient(0deg,rgba(5,6,8,.5),transparent 60%)}
        .as-hero-copy{position:relative;z-index:1;width:min(720px,88%);margin-left:clamp(26px,9vw,140px);padding-top:62px}
        .as-eyebrow,.as-section-label{font-size:10px;letter-spacing:2.5px;color:#c7a58e;font-weight:600}
        .as-eyebrow span{padding:0 7px;color:#eee}
        .as-hero h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:clamp(38px,5.2vw,62px);line-height:1.08;letter-spacing:-1.5px;margin:20px 0 17px}
        .as-hero-copy>p:not(.as-eyebrow){max-width:590px;font-size:15px;line-height:1.8;color:rgba(255,255,255,.82);margin:0}
        .as-hero-link{display:inline-flex;gap:16px;align-items:center;margin-top:28px;color:#fff;text-decoration:none;font-size:12px;border-bottom:1px solid rgba(255,255,255,.55);padding-bottom:10px}
        .as-hero-index{position:absolute;right:clamp(24px,5vw,76px);bottom:34px;color:rgba(255,255,255,.65);font-size:9px;letter-spacing:2px}
        .as-intro{display:grid;grid-template-columns:1fr minmax(260px,440px);gap:50px;align-items:end;padding:82px clamp(26px,9vw,140px) 54px}
        .as-section-label{margin:0 0 17px}.as-intro h2,.as-contact h2{font-family:Georgia,"Times New Roman",serif;font-size:clamp(30px,3.4vw,42px);font-weight:400;line-height:1.2;letter-spacing:-.6px;margin:0}
        .as-intro-copy{font-size:14px;line-height:1.85;color:#bdb9b4;margin:0 0 3px}
        .as-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:42px 24px;padding:12px clamp(26px,9vw,140px) 92px}
        .as-card{min-width:0;background:#111214;border:1px solid rgba(255,255,255,.08)}
        .as-card-image-link{display:block;height:clamp(230px,29vw,390px);position:relative;overflow:hidden;background:#1a1b1d}
        .as-card-image-link:after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(0,0,0,.22))}
        .as-card-image-link img{width:100%;height:100%;display:block;object-fit:cover;transition:transform .55s ease}
        .as-card:hover .as-card-image-link img{transform:scale(1.035)}
        .as-card-number{position:absolute;z-index:1;left:20px;top:18px;font-size:10px;letter-spacing:2px;color:#fff}
        .as-card-copy{padding:25px 27px 27px}.as-card-kicker{font-size:10px;letter-spacing:1.7px;text-transform:uppercase;color:#b89a84;margin:0 0 10px}
        .as-card h3{font-family:Georgia,"Times New Roman",serif;font-size:27px;font-weight:400;line-height:1.2;margin:0 0 12px}
        .as-card-description{font-size:14px;line-height:1.8;color:#c2bfba;margin:0;max-width:620px}
        .as-card-link{display:inline-flex;align-items:center;gap:14px;margin-top:22px;padding-bottom:7px;border-bottom:1px solid rgba(190,155,128,.7);font-size:11px;color:#f3eee8;text-decoration:none}
        .as-card-link span{font-size:14px}
        .as-contact{display:flex;align-items:center;justify-content:space-between;gap:30px;padding:54px clamp(26px,9vw,140px);background:#151311;border-top:1px solid rgba(255,255,255,.08)}
        .as-contact>div{max-width:640px}.as-contact h2{font-size:clamp(27px,3vw,36px);margin-bottom:12px}
        .as-contact>div>p:last-child{font-size:14px;line-height:1.75;color:#c2bfba;margin:0}
        .as-contact-link{white-space:nowrap;color:#f5eee7;text-decoration:none;font-size:12px;border-bottom:1px solid #b89a84;padding-bottom:10px}.as-contact-link span{margin-left:10px}
        .as-footer{display:flex;justify-content:space-between;gap:20px;padding:25px clamp(26px,5vw,76px);background:#08090a}
        .as-footer a{font-size:9px;letter-spacing:1.7px;color:#a9a39c;text-decoration:none}
        @media(max-width:700px){.as-nav{height:62px;padding:0 18px}.as-wordmark{font-size:13px}.as-nav nav{gap:13px}.as-nav-link{font-size:10px}
        .as-hero{height:590px;min-height:520px}.as-hero-copy{margin-left:25px;width:calc(100% - 50px);padding-top:50px}.as-hero h1{font-size:42px}
        .as-hero-copy>p:not(.as-eyebrow){font-size:14px;line-height:1.75}.as-intro{grid-template-columns:1fr;gap:18px;padding:58px 24px 30px}
        .as-intro h2{font-size:34px}.as-intro-copy{font-size:14px}.as-grid{grid-template-columns:1fr;gap:25px;padding:8px 18px 58px}
        .as-card-image-link{height:270px}.as-card-copy{padding:22px 20px 24px}.as-card h3{font-size:25px}
        .as-contact{align-items:flex-start;flex-direction:column;padding:44px 24px;gap:24px}.as-footer{padding:22px 18px}.as-footer a{font-size:8px;letter-spacing:1px}}
      `}</style>
    </main>
  );
}
