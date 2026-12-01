"use client";

import Link from "next/link";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

const services = [
  { name: "Vehicle Purchase", number: "01", label: "FIND YOUR NEXT VEHICLE", description: "Explore available vehicles, review specifications and pricing, and speak with our team about purchasing the right car.", action: "Explore vehicles" },
  { name: "Pre-Order", number: "02", label: "ORDER YOUR PREFERRED VEHICLE", description: "Have a particular make or model in mind? Tell us what you want and we will discuss sourcing options, availability and the order process.", action: "Start a pre-order enquiry" },
  { name: "Vehicle Sourcing", number: "03", label: "WE HELP FIND THE RIGHT CAR", description: "Share your preferred vehicle, budget and requirements. We help identify suitable options and coordinate the next steps.", action: "Request vehicle sourcing" },
  { name: "Vehicle Supply", number: "04", label: "VEHICLE SUPPLY FOR YOUR NEEDS", description: "Enquire about vehicle supply for personal, family or business requirements, including multiple-vehicle requests.", action: "Enquire about vehicle supply" },
  { name: "Vehicle Rental", number: "05", label: "A VEHICLE FOR THE TIME YOU NEED", description: "Tell us your dates, location and vehicle preference. We will help you explore rental availability and arrangements.", action: "Enquire about vehicle rental" },
  { name: "Car Financing", number: "06", label: "EXPLORE YOUR PAYMENT OPTIONS", description: "Discuss the vehicle you want and the financing arrangement you would like to explore, subject to provider requirements and approval.", action: "Discuss car financing" }
];

export default function AutosServicesPage() {
  return (
    <main className="autos-services-page">
      <header className="as-header">
        <Link href="/business/autos" aria-label="You & I Autos home"><img src="/logos/autos.svg" alt="YOU & I AUTOS" /></Link>
        <nav><Link href="/business/autos">Home</Link><a className="active" href="#services">Services</a><a href="/business/autos#buy-vehicle">Vehicles</a><a href="#contact">Contact</a></nav>
        <a className="as-header-cta" href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20make%20an%20enquiry." target="_blank" rel="noreferrer">Make an Enquiry <span>↗</span></a>
      </header>

      <section className="as-intro">
        <p className="as-eyebrow">YOU & I AUTOS <span>/</span> WHAT WE DO</p>
        <h1>More ways to get<br /><em>where you want to go.</em></h1>
        <p className="as-intro-copy">From ordering a specific vehicle to sourcing, rentals and financing enquiries, we help make your next move easier.</p>
        <a href="#services" className="as-scroll">EXPLORE OUR SERVICES <b>↓</b></a>
      </section>

      <section className="as-services" id="services">
        <div className="as-section-heading">
          <div><p className="as-eyebrow red">THE YOU & I AUTOS EXPERIENCE</p><h2>Our <em>Services</em></h2></div>
          <p>Choose the service you need. Each option has a dedicated team enquiry so we can understand exactly what you are looking for.</p>
        </div>
        <div className="as-grid">
          {services.map((service) => (
            <Link className="as-card" href={`/business/autos/services/${serviceSlug(service.name)}`} key={service.name}>
              <div className="as-image-wrap">
                <img src={serviceImage("autos", service.name)} alt={`${service.name} at You & I Autos`} />
                <span className="as-number">{service.number}</span>
                <span className="as-image-label">{service.label}</span>
              </div>
              <div className="as-card-copy">
                <div><h3>{service.name}</h3><p>{service.description}</p></div>
                <span className="as-card-action">{service.action} <b>↗</b></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="as-contact" id="contact">
        <div><p className="as-eyebrow">LET'S TALK ABOUT YOUR NEXT CAR</p><h2>Tell us what you need.<br /><em>We'll help with the next step.</em></h2></div>
        <a href="https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20discuss%20your%20services." target="_blank" rel="noreferrer">Chat with You & I Autos <b>↗</b></a>
      </section>

      <footer className="as-footer"><Link href="/business/autos">YOU & I AUTOS</Link><span>PRE-ORDER · SOURCING · RENTALS · FINANCING</span><Link href="/">YOU & I GROUP OF COMPANIES</Link></footer>

      <style jsx>{`
        .autos-services-page{min-height:100vh;background:#f4f4f2;color:#17191c;font-family:Arial,Helvetica,sans-serif}
        .autos-services-page a{text-decoration:none;color:inherit}
        .as-header{height:88px;padding:0 clamp(22px,6vw,90px);display:flex;align-items:center;justify-content:space-between;background:#090b0e;color:#fff}
        .as-header img{width:112px;height:62px;object-fit:contain;display:block}
        .as-header nav{display:flex;align-items:center;gap:clamp(20px,3vw,44px);font-size:11px;letter-spacing:1.5px;text-transform:uppercase}
        .as-header nav a{color:#ddd}.as-header nav a.active{color:#fff;border-bottom:2px solid #bd202c;padding-bottom:9px}
        .as-header-cta{background:#b51f2a;padding:14px 18px;font-size:10px;letter-spacing:1px;text-transform:uppercase}.as-header-cta span{margin-left:12px}
        .as-intro{min-height:500px;padding:105px clamp(24px,10vw,150px) 75px;background:linear-gradient(105deg,#101216 0%,#191c20 58%,#24262a 100%);color:#fff;position:relative;overflow:hidden}
        .as-intro:after{content:"";position:absolute;width:460px;height:460px;border:1px solid #ffffff12;border-radius:50%;right:-90px;top:-180px;box-shadow:0 0 0 55px #ffffff05,0 0 0 110px #ffffff04}
        .as-eyebrow{font-size:10px;font-weight:700;letter-spacing:3px;color:#d6d7d8;margin:0 0 25px}.as-eyebrow span{color:#b51f2a;padding:0 8px}
        .as-intro h1{font-size:clamp(46px,6.4vw,82px);line-height:.98;letter-spacing:-2.8px;font-weight:600;margin:0 0 25px;position:relative;z-index:1}
        .as-intro h1 em,.as-section-heading h2 em,.as-contact h2 em{font-family:Georgia,serif;font-weight:400}
        .as-intro-copy{font-size:15px;line-height:1.8;color:#d1d2d4;max-width:550px;margin:0 0 35px}
        .as-scroll{font-size:10px;letter-spacing:2px;font-weight:700;display:inline-flex;align-items:center;gap:18px}.as-scroll b{color:#d52b37;font-size:18px}
        .as-services{padding:95px clamp(22px,8vw,120px) 110px}
        .as-section-heading{display:flex;align-items:end;justify-content:space-between;gap:40px;margin-bottom:38px}
        .as-eyebrow.red{color:#b51f2a;margin-bottom:15px}
        .as-section-heading h2{font-size:clamp(36px,4.6vw,56px);letter-spacing:-1.5px;margin:0}
        .as-section-heading>p{font-size:13px;line-height:1.8;color:#666b70;max-width:410px;margin:0 0 6px}
        .as-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:25px}
        .as-card{display:flex;flex-direction:column;background:#fff;min-width:0;box-shadow:0 10px 32px #12151a0a;transition:transform .25s ease,box-shadow .25s ease}
        .as-card:hover{transform:translateY(-5px);box-shadow:0 18px 38px #12151a14}
        .as-image-wrap{height:clamp(230px,27vw,370px);position:relative;overflow:hidden;background:#222}
        .as-image-wrap:after{content:"";position:absolute;inset:35% 0 0;background:linear-gradient(transparent,#0009)}
        .as-image-wrap img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s ease}
        .as-card:hover .as-image-wrap img{transform:scale(1.035)}
        .as-number{position:absolute;z-index:1;top:18px;left:20px;color:#fff;font-size:11px;letter-spacing:2px}
        .as-image-label{position:absolute;z-index:1;left:22px;right:22px;bottom:20px;color:#fff;font-size:10px;font-weight:700;letter-spacing:2px}
        .as-card-copy{padding:25px 26px 24px;display:flex;flex:1;flex-direction:column;justify-content:space-between;gap:25px}
        .as-card-copy h3{font-size:29px;font-weight:600;letter-spacing:-.5px;margin:0 0 12px}
        .as-card-copy p{font-size:17px;line-height:1.75;color:#686c70;max-width:500px;margin:0}
        .as-card-action{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #ececec;padding-top:19px;color:#b51f2a;font-size:15px;font-weight:700;letter-spacing:.3px}
        .as-card-action b{font-size:18px}
        .as-contact{padding:70px clamp(22px,8vw,120px);background:#17191c;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:30px}
        .as-contact h2{font:500 clamp(32px,4vw,50px)/1.1 Arial,Helvetica,sans-serif;margin:0;letter-spacing:-1.2px}.as-contact h2 em{font-family:Georgia,serif}
        .as-contact>a{background:#b51f2a;padding:17px 22px;font-size:11px;white-space:nowrap}.as-contact>a b{margin-left:16px}
        .as-footer{background:#090a0c;color:#bfc0c2;padding:24px clamp(22px,6vw,90px);display:flex;justify-content:space-between;gap:20px;font-size:9px;letter-spacing:1.3px}
        .as-footer a:first-child{color:#fff;font-weight:700}
        @media(max-width:720px){.as-header{height:76px;padding:0 18px}.as-header img{width:90px}.as-header nav{display:none}.as-header-cta{font-size:9px;padding:12px}.as-intro{min-height:440px;padding:85px 24px 60px}.as-intro h1{font-size:clamp(43px,11vw,60px);letter-spacing:-1.8px}.as-intro-copy{font-size:14px}.as-services{padding:65px 18px 75px}.as-section-heading{display:block}.as-section-heading>p{margin-top:17px}.as-grid{grid-template-columns:1fr;gap:18px}.as-image-wrap{height:245px}.as-card-copy{padding:21px}.as-card-copy h3{font-size:25px}.as-card-copy p{font-size:16px;line-height:1.75}.as-card-action{font-size:14px}.as-contact{padding:55px 22px;display:block}.as-contact>a{display:inline-flex;margin-top:25px}.as-footer{flex-direction:column;text-align:center;align-items:center;gap:12px}}
      `}</style>
    </main>
  );
}
