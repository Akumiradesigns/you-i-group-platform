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
            <img src={oldAssets + "/group-logo.webp"} alt="YOU & I Group of Companies" />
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
              <article className="company-card" key={company.name}>
                <img src={oldAssets + "/" + company.image} alt={company.alt} />
                <div className="card-copy">
                  <div className="mini-mark">{company.mark}</div>
                  <h3>{company.name}</h3>
                  <p>{company.description}</p>
                  <Link className="card-link" href={company.href}>Discover More →</Link>
                </div>
              </article>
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
