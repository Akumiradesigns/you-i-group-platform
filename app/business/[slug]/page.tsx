import Link from "next/link";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import AutosScrollReveal from "./autos-scroll-reveal";
import AutosExperience from "./autos-experience";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

export function generateStaticParams() {
  return businesses.map((business) => ({ slug: business.slug }));
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();

  if (business.slug === "autos") return <AutosExperience />;

  if (business.slug === "autos") {
    return (
      <main className="autos-site">
        <div className="autos-topbar">
          <span>YOU & I GROUP OF COMPANIES</span><Link href="/" className="group-home-link">Group Home</Link>
        </div>
        <header className="autos-header">
          <Link href="/business/autos" className="autos-wordmark" aria-label="YOU & I Autos home">
            <img src="/logos/autos.svg" alt="YOU & I Autos logo" />
          </Link>
          <nav aria-label="You & I Autos navigation">
            <a href="#autos-home">Home</a>
            <a href="#buy-vehicle">Vehicles</a>
            <a href="#autos-services">Services</a>
            <a href="#car-financing">Finance</a>
            <a href="#autos-about">About</a>
          </nav>
          <a className="autos-header-cta" href="#enquiry">Enquire <span>↗</span></a>
        </header>
        <AutosScrollReveal />

        <section className="autos-hero" id="autos-home">
          <div className="autos-hero-image" />
          <div className="autos-hero-content">
            <p className="autos-kicker">YOU & I AUTOS · DRIVE WITH CONFIDENCE</p>
            <h1>Find the right car.<br /><em>Make your next move.</em></h1>
            <p>Premium automotive support, from finding the right vehicle to sourcing, supply, rental and financing enquiries — with clear guidance at every step.</p><div className="autos-hero-proof"><span>PERSONAL & BUSINESS VEHICLES</span><i /><span>STRAIGHTFORWARD ENQUIRIES</span><i /><span>ASABA, NIGERIA</span></div>
            <div className="autos-hero-actions"><a href="#autos-services" className="autos-primary-btn">Explore Services <span>→</span></a><a href="#buy-vehicle" className="autos-secondary-btn">Browse Vehicles <span>→</span></a></div>
          </div>
          <div className="autos-hero-caption">SALES <i /> SOURCING <i /> RENTAL</div>
        </section>

        <section className="autos-buy-section autos-reveal" id="buy-vehicle">
          <div className="autos-buy-intro">
            <div><p className="autos-kicker">THE VEHICLE MARKETPLACE</p><h2>Buy a <em>Vehicle</em></h2><p>Browse available vehicles, compare key details and send a purchase enquiry for the car you want.</p></div>
          </div>
          <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} showQuickBooking={false} />
        </section>

        <section className="autos-service-market autos-reveal" id="autos-services">
          <div className="autos-section-heading">
            <div><p className="autos-kicker dark">HOW WE CAN HELP</p><h2>Our <em>Services</em></h2></div>
            <p>Choose the automotive service you need. Each service has its own enquiry and follow-up process.</p>
          </div>
          <div className="autos-service-grid">
            {["Vehicle Sourcing", "Vehicle Supply", "Rental", "Car Financing"].map((service, index) => (
              <Link className="autos-service-card" href={`/business/autos/services/${serviceSlug(service)}`} key={service}>
                <img className="service-card-photo" src={serviceImage("autos", service)} alt={`${service} service`} loading="lazy" decoding="async" />
                <span className="autos-service-icon">{["⌕", "↗", "▣", "₦"][index]}</span>
                <h3>{service}</h3><p>{["Tell us the vehicle you want, your preferred specifications and budget. We will guide the sourcing process.","Enquire about vehicle supply for personal, corporate or fleet requirements.","Request a vehicle for your intended dates, destination and travel needs.","Explore financing enquiries and understand the information and next steps involved."][index]}</p>
                <span className="autos-card-link">Explore service <b>↗</b></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="autos-finance-feature autos-reveal" id="car-financing"><div className="autos-finance-copy"><p className="autos-kicker">OWNERSHIP, WITH A PLAN</p><h2>Make your next vehicle <em>more attainable.</em></h2><p>Have a vehicle in mind? Talk to our team about financing enquiry requirements, deposit considerations and possible repayment options. Finance terms and approval are determined by the relevant provider.</p><Link className="autos-finance-link" href="/business/autos/services/car-financing">Explore Car Financing <b>↗</b></Link></div><div className="autos-finance-aside"><img className="autos-finance-photo" src="https://media.autoexpress.co.uk/image/private/s--HHP5yUUB--/f_auto,t_primary-image-mobile%401/v1724935605/autoexpress/2024/08/Finance%20contract.jpg" alt="Car finance agreement, car key and calculator on a desk" loading="lazy" decoding="async" /><a className="autos-finance-image-source" href="https://www.autoexpress.co.uk/buying-car/364738/hp-vs-pcp-which-car-finance-format-is-best-you" target="_blank" rel="noreferrer">Image source: Auto Express ↗</a></div></section>

        <section className="autos-about-section autos-reveal" id="autos-about">
          <div><p className="autos-kicker dark">ABOUT YOU &amp; I AUTOS</p><h2>Automotive support built on <em>trust.</em></h2></div>
          <p>You &amp; I Autos helps individuals and businesses navigate vehicle sourcing, supply, rental and financing enquiries. We focus on clear communication, dependable support and a straightforward experience from first enquiry to the next step.</p>
        </section>

        <section className="autos-quick-booking autos-reveal" id="enquiry">
          <div>
            <p className="autos-kicker dark">QUICK BOOKING</p>
            <h2>Ready to get started?</h2>
            <p>No lengthy forms. Contact the right business team directly on WhatsApp and tell them what you need.</p>
          </div>
          <a className="autos-primary-btn" href="https://wa.me/2349162534308?text=Hello%2C%20I%20would%20like%20to%20make%20a%20quick%20booking%20or%20enquiry%20with%20You%20%26%20I%20Autos." target="_blank" rel="noreferrer">Book or enquire on WhatsApp ↗</a>
        </section>

        <section className="autos-contact-band autos-reveal" id="autos-contact">
          <div>
            <p className="autos-kicker">READY FOR YOUR NEXT JOURNEY?</p>
            <h2>Let’s get you on the road.</h2>
            <p>Contact the team to discuss a vehicle purchase, sourcing request, supply, rental or car financing enquiry.</p>
            <div className="autos-trust-strip" aria-label="Our service commitments">
              <span><b>✓</b> Trusted &amp; Reliable</span>
              <span><b>✓</b> Secure Transactions</span>
              <span><b>✓</b> Dedicated Support</span>
              <span><b>✓</b> Customer Satisfaction</span>
            </div>
          </div>
          <a href="#enquiry" className="autos-primary-btn">Make an Enquiry ↗</a>
        </section>
        <footer className="autos-footer"><Link href="/" className="autos-footer-brand">YOU & I <strong>AUTOS</strong></Link><span>Part of YOU & I GROUP OF COMPANIES</span><span>© {new Date().getFullYear()} YOU & I Autos</span></footer>
      </main>
    );
  }

  return (
    <main className={`business-landing business-landing-${business.slug}`}>
      <div className="landing-topline">
        <span>YOU & I GROUP OF COMPANIES</span>
        <Link href="/" className="group-home-link">Group Home</Link>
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
      <footer className="landing-footer"><a href="/">YOU & I GROUP OF COMPANIES</a><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
