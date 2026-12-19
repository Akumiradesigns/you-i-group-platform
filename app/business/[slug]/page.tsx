import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import AutosHomepage from "./autos-homepage";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";
import StructuralServices from "./structural-services";

export function generateStaticParams() {
  return businesses.map((business) => ({ slug: business.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) return {};

  const title = business.name;
  const description = business.summary;
  const canonical = `/business/${business.slug}`;

  return {
    title,
    description,
    keywords: [
      business.name,
      business.descriptor,
      ...business.services,
      "Nigeria",
    ],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: "YOU & I GROUP OF COMPANIES",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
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
        <nav className="landing-desktop-nav">
          <a href="#business-home">Home</a>
          {business.slug === "structural" && <><Link href="/business/structural/about">About Us</Link><a href="#business-impact">Our Impact</a></>}
          <a href="#business-services">Services</a>
          {business.mode === "commerce-and-services" && <a href="#business-products">Products</a>}
          {business.mode === "vehicles" && <a href="#business-products">Buy a Vehicle</a>}
          <a href="#enquiry">Contact</a>
        </nav>
        <Link href="/" className="group-home-link landing-group-home" aria-label="Return to You & I Group homepage">⌂ GROUP HOME</Link>
        <details className="landing-mobile-menu">
          <summary aria-label="Open navigation menu"><span className="landing-menu-icon"><i /><i /><i /></span></summary>
          <nav>
            <a href="#business-home">Home</a>
            {business.slug === "structural" && <><Link href="/business/structural/about">About Us</Link><a href="#business-impact">Our Impact</a></>}
            <a href="#business-services">Services</a>
            {business.mode === "commerce-and-services" && <a href="#business-products">Products</a>}
            {business.mode === "vehicles" && <a href="#business-products">Buy a Vehicle</a>}
            <a href="#enquiry">Contact</a>
          </nav>
        </details>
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
          </div>
        </div>
        <div className="landing-hero-caption">{business.descriptor}</div>
      </section>

      {business.slug === "structural" && (
        <section className="impact-home impact-editorial" id="business-impact">
          <div className="impact-editorial-head">
            <div><p className="impact-kicker">STRUCTURAL / OUR IMPACT</p><h2>Engineering ambition.<br/><em>Built into every project.</em></h2></div>
            <p>Our work is defined by the quality of our delivery, the strength of our expertise and the lasting value we create through engineering.</p>
            <span className="impact-edition">IMPACT REPORT <b>01 — 04</b></span>
          </div>
          <div className="impact-feature">
            <div className="impact-feature-image">
              <img src={serviceImage("structural","Building and Construction")} alt="Modern building and construction project" loading="lazy" />
              <span className="impact-image-index">STRUCTURAL / BUILT ENVIRONMENT</span>
              <div className="impact-feature-number"><span>PROJECTS DELIVERED</span><strong>50</strong><b>COMPLETED PROJECTS</b></div>
            </div>
            <div className="impact-feature-copy">
              <span className="impact-red-rule"></span>
              <p className="impact-kicker">OUR ENGINEERING APPROACH</p>
              <h3>Built on expertise. Focused on lasting results.</h3>
              <p>Structural delivers considered engineering and construction solutions, bringing technical capability, disciplined project execution and quality standards to every development.</p>
              <span className="impact-copy-foot">01 <i></i> EXPERTISE &amp; DELIVERY</span>
            </div>
          </div>
          <div className="impact-data-band">
            <div className="impact-data-intro"><span>OUR COMPANY AT A GLANCE</span><p>A clear record.<br/>A commitment to progress.</p></div>
            <div className="impact-data-item"><strong>50</strong><span>PROJECTS COMPLETED</span><p>Engineering and construction delivered with purpose.</p></div>
            <div className="impact-data-item"><strong>2022</strong><span>YEAR ESTABLISHED</span><p>Established to deliver dependable solutions.</p></div>
            <div className="impact-data-item"><strong>06</strong><span>CORE CAPABILITIES</span><p>Capabilities across the built environment.</p></div>
          </div>
          <div className="impact-editorial-close"><span>OUR COMMITMENT</span><p>Every project reflects <em>our standards, expertise and commitment to excellence.</em></p><a href="#business-services">EXPLORE OUR EXPERTISE <b>↗</b></a></div>
        </section>
      )}

      <section className="landing-services" id="business-services">
        <div className="landing-section-head">
          <div><p className="landing-eyebrow">{business.slug === "structural" ? "WHAT WE OFFER" : "WHAT WE OFFER"}</p><h2>Our <em>{business.slug === "structural" ? "Expertise" : "Services"}</em></h2></div>
          <p>{business.slug === "structural" ? "Explore the technical capabilities and professional expertise we bring to every project." : "Choose the service you need. Send an enquiry or start a conversation with the relevant team."}</p>
        </div>
        {business.slug === "structural" ? (
          <StructuralServices services={business.services.map((service) => ({
            title: service,
            image: serviceImage(business.slug, service) ?? "",
          }))} />
        ) : (
          <div className="landing-service-grid">
            {business.services.map((service) => (
              <Link className="landing-service-card" href={`/business/${business.slug}/services/${serviceSlug(service)}`} key={service}>
                <img className="service-card-photo" src={serviceImage(business.slug, service)} alt={`${service} service`} loading="lazy" decoding="async" />
                <h3>{service}</h3>
                <span className="landing-card-action">Explore & enquire <b>→</b></span>
              </Link>
            ))}
          </div>
        )}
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
