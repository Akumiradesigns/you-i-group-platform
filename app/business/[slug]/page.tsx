import Link from "next/link";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import AutosHomepage from "./autos-homepage";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

export function generateStaticParams() {
  return businesses.map((business) => ({ slug: business.slug }));
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();

  if (business.slug === "autos") return <AutosHomepage />;

  const teamContactHref = business.whatsappNumber
    ? `https://wa.me/${business.whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello, I would like to contact the ${business.name} team. Please assist me.`)}`
    : "#enquiry";

  return (
    <main className={`business-landing business-landing-${business.slug}`}>
      <div className="landing-topline">
        <span>YOU & I GROUP OF COMPANIES</span>
        <Link href="/" className="group-home-link">Group Home</Link>
      </div>
      <header className="landing-nav">
        <Link href={`/business/${business.slug}`} className="landing-brand">
          {business.slug === "structural" ? (
            <span className="structural-wordmark" aria-label="Structural">
              <span className="structural-wordmark-name">STRUCTURAL</span>
              <span className="structural-wordmark-rule" />
              <span className="structural-wordmark-caption">CIVIL ENGINEERING</span>
            </span>
          ) : (
            <img className="landing-business-logo" src={`/logos/${business.slug}.svg`} alt={`${business.name} logo`} />
          )}
        </Link>
        <nav>
          <a href="#business-home">Home</a>
          {business.slug === "structural" && <><Link href="/business/structural/about">About Us</Link><Link href="/business/structural/impact">Our Impact</Link></>}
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
            <a className="landing-primary" href="#business-services">{business.slug === "structural" ? "EXPLORE SERVICES" : "Explore Services"} <span>→</span></a>
            {business.mode === "commerce-and-services" && <a className="landing-secondary" href="#business-products">Explore Products <span>→</span></a>}
            {business.mode === "vehicles" && <a className="landing-secondary" href="#business-products">Buy a Vehicle <span>→</span></a>}
            {business.slug === "structural" && <Link className="landing-secondary" href="/business/structural/impact">OUR IMPACT <span>↗</span></Link>}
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
          {business.services.map((service) => (
            <Link className="landing-service-card" href={`/business/${business.slug}/services/${serviceSlug(service)}`} key={service}>
              <img className="service-card-photo" src={serviceImage(business.slug, service)} alt={`${service} service`} loading="lazy" decoding="async" />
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
        <div><p className="landing-eyebrow">{business.contactEyebrow ?? "LET’S GET STARTED"}</p><h2>{business.contactTitle ?? "Tell us what you have in mind."}</h2><p>{business.contactDescription ?? "Our team will guide you through the right next step. Where an inspection or assessment is needed, the quotation follows that assessment."}</p></div>
        <a href={teamContactHref} target={business.whatsappNumber ? "_blank" : undefined} rel={business.whatsappNumber ? "noreferrer" : undefined} className="landing-primary">Contact the Team ↗</a>
      </section>
      <footer className="landing-footer"><a href="/">YOU & I GROUP OF COMPANIES</a><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
