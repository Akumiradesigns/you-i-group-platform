import Link from "next/link";
import { businesses } from "@/lib/businesses";

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="You and I Group home">
          <span className="brand-mark">Y<span>&</span>I</span>
          <span className="brand-name">YOU & I <b>GROUP</b></span>
        </Link>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#businesses">Our Businesses</a>
          <a href="#about">About the Group</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="header-cta" href="#businesses">Explore the Group <span>↗</span></a>
      </header>

      <section className="hero">
        <div className="hero-shade" />
        <div className="hero-content">
          <p className="eyebrow"><span /> A DIVERSIFIED GROUP OF COMPANIES</p>
          <h1>One vision.<br /><em>Five distinct</em><br />businesses.</h1>
          <p className="hero-copy">A connected group delivering excellence across design, media, cleaning, automobiles and construction.</p>
          <a className="gold-button" href="#businesses">Discover our businesses <span>↗</span></a>
        </div>
        <div className="hero-foot"><span>01 / 05</span><span>DESIGNED TO DELIVER. BUILT TO LAST.</span></div>
      </section>

      <section className="intro section-wrap" id="about">
        <div>
          <p className="eyebrow dark"><span /> THE GROUP</p>
          <h2>Different expertise.<br /><em>One standard.</em></h2>
        </div>
        <p className="intro-copy">YOU & I GROUP OF COMPANIES brings five specialist businesses together under one identity. Each business has its own expertise and customer experience, supported by a shared commitment to quality, professionalism and service.</p>
      </section>

      <section className="business-section" id="businesses">
        <div className="section-wrap">
          <div className="section-heading">
            <div><p className="eyebrow dark"><span /> OUR BUSINESSES</p><h2>Explore the <em>group.</em></h2></div>
            <p>Choose a business to explore its services, products and enquiries.</p>
          </div>
          <div className="business-grid">
            {businesses.map((business, index) => (
              <Link className="business-card" href={`/business/${business.slug}`} key={business.slug}>
                <span className="card-number">0{index + 1}</span>
                <span className="card-arrow">↗</span>
                <span className="card-kicker">{business.accent}</span>
                <h3>{business.name}</h3>
                <p>{business.descriptor}</p>
                <span className="card-link">Explore business <b>→</b></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="group-note section-wrap">
        <p className="eyebrow dark"><span /> ONE CONNECTED EXPERIENCE</p>
        <h2>Built around the way<br /><em>you do business.</em></h2>
        <p>Explore each business independently, make enquiries with the right team, and access products and services through a connected group platform.</p>
      </section>

      <footer className="site-footer" id="contact">
        <div className="footer-main">
          <div><span className="brand-mark">Y<span>&</span>I</span><h2>YOU & I GROUP<br /><em>OF COMPANIES</em></h2></div>
          <div><p className="footer-label">OUR BUSINESSES</p>{businesses.map((b) => <Link key={b.slug} href={`/business/${b.slug}`}>{b.name}</Link>)}</div>
          <div><p className="footer-label">CONTACT</p><p>For enquiries, select the relevant business and contact its team directly.</p></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} YOU & I GROUP OF COMPANIES</span><span>ONE GROUP. FIVE SPECIALIST BUSINESSES.</span></div>
      </footer>
    </main>
  );
}
