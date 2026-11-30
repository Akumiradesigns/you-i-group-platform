import Link from "next/link";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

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
          <span>Call: 09162534308</span><span>YOU & I GROUP OF COMPANIES</span><Link href="/">Back to Group ↗</Link>
        </div>
        <header className="autos-header">
          <Link href="/business/autos" className="autos-wordmark" aria-label="YOU & I Autos home">
            <img src="/logos/autos.svg" alt="YOU & I Autos logo" />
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
                <img className="service-card-photo" src={serviceImage("autos", service)} alt={`${service} service`} loading="lazy" decoding="async" />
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
          <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} />
        </section>

        <section className="autos-contact-band" id="autos-contact"><div><p className="autos-kicker">READY FOR YOUR NEXT JOURNEY?</p><h2>Let’s get you on the road.</h2><p>Contact the team to discuss a vehicle purchase, sourcing request, supply or rental.</p></div><a href="#enquiry" className="autos-primary-btn">Make an Enquiry ↗</a></section>
        <footer className="autos-footer"><Link href="/" className="autos-footer-brand">YOU & I <strong>AUTOS</strong></Link><span>Part of YOU & I GROUP OF COMPANIES</span><span>© {new Date().getFullYear()} YOU & I Autos</span></footer>
      </main>
    );
  }

  return (
    <main className={`business-landing business-landing-${business.slug}`}>
      <div className="landing-topline">
        <span>YOU & I GROUP OF COMPANIES</span>
        <Link href="/">← Back to group</Link>
      </div>
      <header className="landing-nav">
        <Link href={`/business/${business.slug}`} className="landing-brand">
          <img className="landing-business-logo" src={`/logos/${business.slug}.svg`} alt={`${business.name} logo`} />
        </Link>
        <nav>
          <a href="#business-home">Home</a>
          <a href="#business-services">Services</a>
          {business.mode === "commerce-and-services" && <a href="#business-products">Products</a>}
          {business.mode === "vehicles" && <a href="#business-products">Buy a Vehicle</a>}
          <a href="#enquiry">Contact</a>
        </nav>
        <a className="landing-nav-cta" href="#enquiry">Make an Enquiry</a>
      </header>

      <section className="landing-hero" id="business-home">
        <div className="landing-hero-copy">
          <p className="landing-eyebrow">{business.name} <span>/</span> {business.accent}</p>
          <h1>{business.slug === "creation" ? <>Spaces shaped<br/><em>around you.</em></> : business.slug === "sweep-feet" ? <>A cleaner space.<br/><em>A better standard.</em></> : business.slug === "management" ? <>Ideas with influence.<br/><em>Brands with direction.</em></> : <>Built on purpose.<br/><em>Delivered with care.</em></>}</h1>
          <p>{business.summary}</p>
          <div className="landing-hero-actions">
            <a className="landing-primary" href="#business-services">Explore Services <span>→</span></a>
            {business.mode === "commerce-and-services" && <a className="landing-secondary" href="#business-products">Explore Products <span>→</span></a>}
            {business.mode === "vehicles" && <a className="landing-secondary" href="#business-products">Buy a Vehicle <span>→</span></a>}
          </div>
        </div>
        <div className="landing-hero-caption">{business.descriptor}</div>
      </section>

      <section className="landing-services" id="business-services">
        <div className="landing-section-head">
          <div><p className="landing-eyebrow">WHAT WE OFFER</p><h2>Our <em>Services</em></h2></div>
          <p>Choose the service you need. Send an enquiry or start a conversation with the relevant team.</p>
        </div>
        <div className="landing-service-grid">
          {business.services.map((service, index) => (
            <Link className="landing-service-card" href={`/business/${business.slug}/services/${serviceSlug(service)}`} key={service}>
              <img className="service-card-photo" src={serviceImage(business.slug, service)} alt={`${service} service`} loading="lazy" decoding="async" />
              <span className="landing-service-number">0{index + 1}</span>
              <h3>{service}</h3>
              <span className="landing-card-action">Explore & enquire <b>→</b></span>
            </Link>
          ))}
        </div>
      </section>

      {business.slug === "creation" && (
        <section className="creation-lighting-feature" aria-labelledby="creation-lighting-title">
          <div className="creation-lighting-image-wrap">
            <img
              src="https://www.costantinidesign.com/cdn/shop/files/Nebula_60_Pendant_Natural_by_Mirei_Monticelli_00_WBG.jpg?v=1784208258&width=2400"
              alt="Nebula 60 natural sculptural pendant light by Mirei Monticelli, presented by Costantini Design"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="creation-lighting-copy">
            <p className="landing-eyebrow">THE LIGHTING EDIT · YOU &amp; I CREATION</p>
            <h2 id="creation-lighting-title">Lighting that makes<br /><em>a statement.</em></h2>
            <p>Discover sculptural chandeliers and considered lighting pieces selected to bring warmth, character and a distinctive finish to your space.</p>
            <a
              className="creation-lighting-cta"
              href="https://www.costantinidesign.com/products/nebula-60-pendant-light-by-mirei-monticelli"
              target="_blank"
              rel="noopener noreferrer"
            >
              Discover More <span aria-hidden="true">↗</span>
            </a>
            <small>Featured design: Nebula 60 · Mirei Monticelli · via Costantini Design</small>
          </div>
        </section>
      )}

      {(business.mode === "commerce-and-services" || business.mode === "vehicles") && (
        <section className="landing-products" id="business-products">
          <div className="landing-products-heading">
            <div><p className="landing-eyebrow">{business.mode === "vehicles" ? "VEHICLE MARKETPLACE" : "SHOP THE COLLECTION"}</p><h2>{business.mode === "vehicles" ? <>Buy a <em>Vehicle</em></> : <>Explore our <em>Products</em></>}</h2><p>{business.mode === "vehicles" ? "Browse available vehicles, review their details and make a purchase enquiry." : "Browse products separately from our service offerings. Add your selections to the cart and continue to checkout."}</p></div>
          </div>
          <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} />
        </section>
      )}

      {business.mode !== "commerce-and-services" && business.mode !== "vehicles" && (
        <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} />
      )}

      <section className="landing-contact">
        <div><p className="landing-eyebrow">LET’S GET STARTED</p><h2>Tell us what you have in mind.</h2><p>Our team will guide you through the right next step. Where an inspection or assessment is needed, the quotation follows that assessment.</p></div>
        <a href="#enquiry" className="landing-primary">Contact the Team ↗</a>
      </section>
      <footer className="landing-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
