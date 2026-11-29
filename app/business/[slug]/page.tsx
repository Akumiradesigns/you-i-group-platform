import Link from "next/link";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import { serviceSlug } from "@/lib/service-content";

export function generateStaticParams() {
  return businesses.map((business) => ({ slug: business.slug }));
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();

  if (business.slug === "autos") {
    return (
      <main className="autos-site">
        <div className="autos-topbar">
          <span>Call: 07047751718</span><span>YOU & I GROUP OF COMPANIES</span><Link href="/">Back to Group ↗</Link>
        </div>
        <header className="autos-header">
          <Link href="/business/autos" className="autos-wordmark" aria-label="YOU & I Autos home">
            <span className="autos-wordmark-main">YOU & I</span><strong>AUTOS</strong>
          </Link>
          <nav aria-label="Autos navigation">
            <a href="#autos-home">Home</a><a href="#autos-services">Services</a><a href="#buy-vehicle">Buy a Vehicle</a><a href="#autos-contact">Contact</a>
          </nav>
          <Link className="autos-header-cta" href="#buy-vehicle">Browse Vehicles</Link>
        </header>

        <section className="autos-hero" id="autos-home">
          <div className="autos-hero-image" />
          <div className="autos-hero-content">
            <p className="autos-kicker">YOU & I AUTOS · DRIVE WITH CONFIDENCE</p>
            <h1>Find the right car.<br /><em>Make your next move.</em></h1>
            <p>Vehicle sourcing, supply and rental services, alongside a carefully presented vehicle marketplace.</p>
            <div className="autos-hero-actions"><a href="#autos-services" className="autos-primary-btn">Explore Services <span>→</span></a><a href="#buy-vehicle" className="autos-secondary-btn">Browse Vehicles <span>→</span></a></div>
          </div>
          <div className="autos-hero-caption">SALES <i /> SOURCING <i /> RENTAL</div>
        </section>

        <section className="autos-service-market" id="autos-services">
          <div className="autos-section-heading">
            <div><p className="autos-kicker dark">HOW WE CAN HELP</p><h2>Our <em>Services</em></h2></div>
            <p>Choose the automotive service you need. Each service has its own enquiry and follow-up process.</p>
          </div>
          <div className="autos-service-grid">
            {["Vehicle Sourcing", "Vehicle Supply", "Rental"].map((service, index) => (
              <Link className="autos-service-card" href={`/business/autos/services/${serviceSlug(service)}`} key={service}>
                <span className="autos-service-number">0{index + 1}</span>
                <span className="autos-service-icon">{index === 0 ? "⌕" : index === 1 ? "↗" : "▣"}</span>
                <h3>{service}</h3><p>{index === 0 ? "Tell us the vehicle you are looking for and let our team assist with sourcing." : index === 1 ? "Enquire about vehicle supply for your personal or business requirements." : "Make a rental enquiry and share your intended dates and vehicle needs."}</p>
                <span className="autos-card-link">Explore service <b>↗</b></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="autos-buy-section" id="buy-vehicle">
          <div className="autos-buy-intro">
            <div><p className="autos-kicker">THE VEHICLE MARKETPLACE</p><h2>Buy a <em>Vehicle</em></h2><p>Browse available vehicles, compare key details and send a purchase enquiry for the car you want.</p></div>
            <div className="autos-buy-stamp"><strong>YOU & I</strong><span>AUTOMOTIVE MARKETPLACE</span></div>
          </div>
          <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} />
        </section>

        <section className="autos-contact-band" id="autos-contact"><div><p className="autos-kicker">READY FOR YOUR NEXT JOURNEY?</p><h2>Let’s get you on the road.</h2><p>Contact the team to discuss a vehicle purchase, sourcing request, supply or rental.</p></div><a href="#enquiry" className="autos-primary-btn">Make an Enquiry ↗</a></section>
        <footer className="autos-footer"><Link href="/" className="autos-footer-brand">YOU & I <strong>AUTOS</strong></Link><span>Part of YOU & I GROUP OF COMPANIES</span><span>© {new Date().getFullYear()} YOU & I Autos</span></footer>
      </main>
    );
  }

  return (
    <main className={`business-site business-theme-${business.slug}`}>
      <header className="site-header inner-header business-page-header">
        <Link className="brand" href="/"><span className="brand-mark">Y<span>&</span>I</span><span className="brand-name">YOU & I <b>GROUP</b></span></Link>
        <Link className="header-cta" href="/">← Back to group</Link>
      </header>
      <section className="business-hero">
        <div className="business-hero-inner">
          <p className="eyebrow"><span /> YOU & I GROUP OF COMPANIES / BUSINESS PROFILE</p>
          <p className="business-accent">{business.accent}</p>
          <h1>{business.name}</h1>
          <p className="business-descriptor">{business.descriptor}</p>
          <p className="business-summary">{business.summary}</p>
          <a className="gold-button" href="#services">Explore what we do <span>↓</span></a>
        </div>
      </section>
      <section className="detail-section section-wrap" id="services">
        <div><p className="eyebrow dark"><span /> WHAT WE DO</p><h2>Our expertise.<br /><em>Your next step.</em></h2></div>
        <div className="service-list">
          {business.services.map((service, index) => <Link className="service-row" href={`/business/${business.slug}/services/${serviceSlug(service)}`} key={service}><span>0{index + 1}</span><h3>{service}</h3><span className="service-row-arrow">↗</span></Link>)}
        </div>
      </section>
      <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} />
      <section className="process-band"><div className="section-wrap process-inner"><p className="eyebrow"><span /> HOW TO GET STARTED</p><h2>{business.mode === "commerce-and-services" ? "Shop products or arrange a service assessment." : business.mode === "projects" ? "Discuss your project with our team." : "Start a conversation with our team."}</h2><p>{business.mode === "commerce-and-services" ? "Product ordering is separate from service requests. For services, an inspection or assessment is scheduled before a quotation is prepared." : "Our team will understand your requirements and guide you through the appropriate next steps. Quotes and project terms are confirmed after assessment."}</p><Link className="outline-button" href="/#contact">Contact the group <span>↗</span></Link></div></section>
      <footer className="simple-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
