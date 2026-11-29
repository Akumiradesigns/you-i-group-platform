import Link from "next/link";

const oldAssets = "https://raw.githubusercontent.com/oluebubenwaele-design/you-i-group-new/main";

const companies = [
  { name: "CREATION", image: "IMG_8894.jpeg", alt: "Elegant living room interior", description: <>Interior Design · Decoration<br />& 3D Visualization</>, href: "/business/creation", mark: <>Y<span className="ampersand">&amp;</span>I</> },
  { name: "MANAGEMENT", image: "IMG_9922.png", alt: "Modern commercial building", description: <>Talent · PR · Marketing<br />Branding &amp; Digital Media</>, href: "/business/management", mark: <>Y<span className="ampersand">&amp;</span>I</> },
  { name: "SWEEP FEET", image: "IMG_9921.jpeg", alt: "Professional floor cleaning", description: <>Cleaning Services<br />Clean Spaces. Healthy Living.</>, href: "/business/sweep-feet", mark: "✦" },
  { name: "YOU & I AUTOS", image: "IMG_9850.jpeg", alt: "Luxury black car", description: <>Drive Excellence.</>, href: "/business/autos", mark: "━" },
  { name: "STRUCTURAL", image: "00143994-AA71-4BCB-91B2-38AECCFBC6F2.png", alt: "Building under construction", description: <>Build Today. Last Tomorrow.</>, href: "/business/structural", mark: "▥" }
];

export default function HomePage() {
  return (
    <main id="home">
      <header className="original-header">
        <div className="container nav">
          <Link className="brand-logo" href="/" aria-label="YOU & I GROUP OF COMPANIES">
            <img src="data:image/png;base64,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" alt="YOU & I Group of Companies" />
          </Link>
          <details className="mobile-menu">
            <summary aria-label="Open navigation">☰</summary>
            <nav className="mobile-links">
              <a href="#home">Home</a><a href="#companies">Our Companies</a><a href="#about">About Us</a><a href="#portfolio">Our Portfolio</a><a href="#impact">Our Impact</a><a href="#contact">Contact Us</a><a href="#group-platform">Group Platform</a>
            </nav>
          </details>
          <nav className="nav-links" aria-label="Main navigation">
            <a href="#home">Home</a><a href="#companies">Our Companies⌄</a><a href="#about">About Us</a><a href="#portfolio">Our Portfolio</a><a href="#impact">Our Impact</a><a href="#contact">Contact Us</a><a href="#group-platform">Group Platform</a>
          </nav>
          <a className="nav-cta" href="#contact">Get in Touch →</a>
        </div>
      </header>

      <section className="hero">
        <div className="container">
          <div className="hero-copy">
            <div className="eyebrow">INNOVATION · EXCELLENCE · GROWTH</div>
            <h1>YOU <span className="ampersand">&amp;</span> I</h1>
            <h2>GROUP OF COMPANIES</h2>
            <div className="tagline">Building a Greater Tomorrow</div>
            <p>A diversified group committed to delivering innovative solutions, premium services and exceptional value across multiple industries.</p>
            <a className="outline-btn" href="#companies">Explore Our Companies&nbsp; →</a>
          </div>
        </div>
      </section>

      <section className="companies" id="companies">
        <div className="container">
          <h2 className="section-title">OUR COMPANIES</h2>
          <div className="company-grid">
            {companies.map((company) => (
              <Link className="company-card" key={company.name} href={company.href} aria-label={`Explore ${company.name}`}>
                <img src={oldAssets + "/" + company.image} alt={company.alt} />
                <div className="card-copy">
                  <div className="mini-mark">{company.mark}</div>
                  <h3>{company.name}</h3>
                  <p>{company.description}</p>
                  <span className="card-link">Discover More →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="about" id="about">
        <div className="container about-layout">
          <div className="about-copy">
            <div className="label">ABOUT US</div>
            <h2>We Build. We Create. We Deliver.</h2>
            <p>YOU &amp; I GROUP OF COMPANIES brings together diverse businesses across design, management, cleaning, automobiles and construction. Through innovation, quality and purposeful execution, we turn ideas into solutions and business opportunities into lasting value.</p>
            <p className="about-closing">One group. Multiple industries. One standard: Excellence.</p>
          </div>
          <div className="values" id="impact">
            <div className="value"><div className="symbol">◇</div><p>Excellence<br />in Everything<br />We Do</p></div>
            <div className="value"><div className="symbol">♧</div><p>Integrity<br />in Our Dealings</p></div>
            <div className="value"><div className="symbol">♧</div><p>Innovation<br />in Our Solutions</p></div>
            <div className="value"><div className="symbol">♙</div><p>Customer Focus<br />Always</p></div>
          </div>
        </div>
      </section>

      <section className="group-platform" id="group-platform">
        <div className="container">
          <div className="platform-intro">
            <div className="eyebrow">ONE GROUP · CONNECTED BUSINESSES</div>
            <h2>The YOU &amp; I Business Platform</h2>
            <p>A central digital space being developed to connect our customers, teams and business operations across YOU &amp; I GROUP OF COMPANIES.</p>
          </div>
          <div className="platform-access">
            <article><h3>Customer Portal</h3><p>Access the customer experience for enquiries, orders, service requests and bookings as the platform is brought online.</p><Link href="/customer">Enter Customer Portal →</Link></article>
            <article><h3>Management Workspace</h3><p>A dedicated workspace for authorised management and team members to coordinate group operations.</p><Link href="/admin">Management Access →</Link></article>
          </div>
          <p className="platform-note">The platform interface is being prepared. Live accounts, connected records, payments and operational workflows will be enabled after secure hosting and configuration.</p>
        </div>
      </section>

      <section className="partner" id="portfolio">
        <div className="partner-photo" role="img" aria-label="Modern architectural workspace" />
        <div className="partner-content">
          <div className="partner-copy"><h2>Let’s Build Something Exceptional Together</h2><p>Partner with YOU &amp; I GROUP OF COMPANIES for innovative solutions and lasting value.</p></div>
          <a className="gold-btn" href="#contact">Partner With Us →</a>
        </div>
      </section>

      <footer id="contact">
        <div className="container">
          <div className="footer-main">
            <nav className="footer-nav"><a href="#home">Home</a><a href="#companies">Our Companies</a><a href="#about">About Us</a><a href="#portfolio">Our Portfolio</a><a href="#contact">Contact Us</a></nav>
            <div className="social">Follow Us: <a href="https://www.instagram.com/youandigroupofcompanies/" target="_blank" rel="noopener noreferrer">Instagram</a> · <a href="https://www.tiktok.com/@youandigroupofcompanies" target="_blank" rel="noopener noreferrer">TikTok</a></div>
          </div>
          <div className="contact-details">
            <h3>CONTACT US</h3>
            <div className="contact-grid">
              <a href="tel:+2349162534308">Phone: 09162534308</a>
              <a href="https://wa.me/2349162534308" target="_blank" rel="noopener noreferrer">WhatsApp: 09162534308</a>
              <a href="mailto:youandigroupofcompanies@gmail.com">Email: youandigroupofcompanies@gmail.com</a>
              <a href="https://www.instagram.com/youandigroupofcompanies/" target="_blank" rel="noopener noreferrer">Instagram: @youandigroupofcompanies</a>
              <a href="https://www.tiktok.com/@youandigroupofcompanies" target="_blank" rel="noopener noreferrer">TikTok: @youandigroupofcompanies</a>
              <a href="https://www.google.com/maps/search/?api=1&query=Federal+Housing+Estate%2C+Asaba%2C+Delta+State%2C+Nigeria" target="_blank" rel="noopener noreferrer">Location: Federal Housing Estate, Asaba, Delta State, Nigeria</a>
            </div>
          </div>
          <div className="copyright"><span>© {new Date().getFullYear()} YOU &amp; I GROUP OF COMPANIES. All Rights Reserved.</span><strong>INNOVATE · CREATE · DELIVER.</strong></div>
        </div>
      </footer>
    </main>
  );
}
