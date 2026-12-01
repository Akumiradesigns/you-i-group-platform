"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import BusinessExperience from "./experience";
import type { Business } from "@/lib/businesses";

export default function AutosHomepage({ business }: { business: Business }) {
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % 2), 6500);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <main className="autos-rebuild">
      <div className="autos-rebuild-topline"><span>YOU &amp; I GROUP OF COMPANIES</span><Link href="/">GROUP HOME ↗</Link></div>
      <header className="autos-rebuild-header">
        <Link href="/business/autos" aria-label="You & I Autos home"><img src="/logos/autos.svg" alt="YOU & I Autos" /></Link>
        <button className="autos-rebuild-menu" aria-label="Toggle menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><i/><i/><i/></button>
        <nav className={menuOpen ? "is-open" : ""}><a href="#autos-home" onClick={()=>setMenuOpen(false)}>Home</a><a href="#autos-services" onClick={()=>setMenuOpen(false)}>Services</a><a href="#autos-catalogue" onClick={()=>setMenuOpen(false)}>Vehicles</a><a href="#autos-showcase" onClick={()=>setMenuOpen(false)}>Showcase</a><a href="#autos-contact" onClick={()=>setMenuOpen(false)}>Contact</a></nav>
      </header>

      <section className="autos-rebuild-hero" id="autos-home" aria-roledescription="carousel">
        <div className="autos-rebuild-track" style={{transform:`translateX(-${slide * 100}%)`}}>
          <article className="autos-rebuild-slide autos-rebuild-slide-bugatti">
            <img className="autos-rebuild-bg" src="/autos/bugatti-hero.jpeg" alt="" fetchPriority="high" />
            <div className="autos-rebuild-shade"/>
            <div className="autos-rebuild-copy"><p className="autos-rebuild-eyebrow">YOU &amp; I AUTOS</p><h1>DRIVE YOUR DREAM<br/><em>WITH CONFIDENCE</em></h1><a className="autos-red-button" href="#autos-contact">Book A Test Drive <b>↗</b></a></div>
          </article>
          <article className="autos-rebuild-slide autos-rebuild-slide-fleet">
            <img className="autos-rebuild-bg" src="/autos/luxury-fleet.webp" alt="A selection of luxury vehicles" />
            <div className="autos-rebuild-shade"/>
            <div className="autos-rebuild-copy"><p className="autos-rebuild-eyebrow">YOU &amp; I AUTOS · SALES · SOURCING · RENTAL</p><h1>Find the right car.<br/><em>Make your next move.</em></h1><p className="autos-rebuild-description">Vehicle sourcing, supply and rental services, alongside a carefully presented vehicle marketplace.</p><div className="autos-rebuild-actions"><a className="autos-red-button" href="#autos-services">Explore Services <b>↗</b></a><a className="autos-outline-button" href="#autos-catalogue">Browse Vehicles <b>↗</b></a></div></div>
          </article>
        </div>
        <div className="autos-rebuild-dots"><button aria-label="Show first slide" aria-current={slide===0} onClick={()=>setSlide(0)}/><button aria-label="Show second slide" aria-current={slide===1} onClick={()=>setSlide(1)}/></div>
      </section>

      <section className="autos-entry-panels" aria-label="Shop vehicle categories">
        <a href="#autos-catalogue" className="autos-entry-panel"><span>01 / NEW ARRIVALS</span><h2>EXPLORE BRAND NEW CARS</h2><p>Explore the full range, prices and offers</p><b>Explore New Cars <i>↗</i></b></a>
        <a href="#autos-catalogue" className="autos-entry-panel"><span>02 / PRE-OWNED COLLECTION</span><h2>SHOP PRE-OWNED CARS</h2><p>Certified quality, ready to drive</p><b>View Used Cars <i>↗</i></b></a>
      </section>

      <section className="autos-rebuild-catalogue" id="autos-catalogue">
        <div className="autos-rebuild-section-heading"><div><p className="autos-rebuild-eyebrow dark">EXPLORE NEW CARS</p><h2>Find your next <em>drive.</em></h2></div><p>Explore vehicles designed for every journey and lifestyle.</p></div>
        <div className="autos-rebuild-categories" aria-label="Vehicle categories"><a href="#autos-vehicle-list">Popular</a><a href="#autos-vehicle-list">SUV</a><a href="#autos-vehicle-list">Sedan</a><a href="#autos-vehicle-list">Pickup</a><a href="#autos-vehicle-list">EV / Hybrid</a></div>
        <div id="autos-vehicle-list"><BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} showQuickBooking={false}/></div>
      </section>

      <section className="autos-rebuild-video" id="autos-showcase">
        <video className="autos-rebuild-video-bg" src="/autos/mercedes-showcase.mp4" autoPlay muted loop playsInline preload="metadata"/>
        <div className="autos-rebuild-video-shade"/>
        <div className="autos-rebuild-video-copy"><p className="autos-rebuild-eyebrow">THE YOU &amp; I AUTOS COLLECTION</p><h2>Discover the drive.<br/><em>Experience the difference.</em></h2><a className="autos-red-button" href="#autos-contact">Discover More <b>↗</b></a></div>
      </section>
      <section className="autos-rebuild-services" id="autos-services"><p className="autos-rebuild-eyebrow dark">BEYOND THE MARKETPLACE</p><h2>Automotive services, <em>made simple.</em></h2><div className="autos-rebuild-service-grid">{business.services.map((service)=> <Link key={service} href={`/business/autos/services/${service.toLowerCase().replaceAll(" ","-")}`}>{service}<b>↗</b></Link>)}</div></section>
      <section className="autos-rebuild-contact" id="autos-contact"><div><p className="autos-rebuild-eyebrow">YOUR NEXT JOURNEY STARTS HERE</p><h2>Ready to find your next car?</h2><p>Talk to You &amp; I Autos about sourcing, supply, rental or a vehicle purchase.</p></div><a className="autos-red-button" href="https://wa.me/2349162534308?text=Hello%2C%20I%20would%20like%20to%20make%20an%20enquiry%20with%20You%20%26%20I%20Autos." target="_blank" rel="noreferrer">Contact You &amp; I Autos ↗</a></section>
      <footer className="autos-rebuild-footer"><strong>YOU &amp; I AUTOS</strong><span>PART OF YOU &amp; I GROUP OF COMPANIES</span><span>© {new Date().getFullYear()} YOU &amp; I AUTOS</span></footer>
    </main>
  );
}
