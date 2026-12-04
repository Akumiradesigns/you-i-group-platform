import { notFound } from "next/navigation";
import Link from "next/link";
import MainMenuLink from "@/components/main-menu-link";
import { getBusiness, businesses } from "@/lib/businesses";
import { getServiceContent, serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

export function generateStaticParams() {
  return businesses.flatMap((business) => business.services.map((service) => ({
    slug: business.slug,
    service: serviceSlug(service)
  })));
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string; service: string }> }) {
  const { slug, service } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();
  const serviceName = business.services.find((item) => serviceSlug(item) === service);
  if (!serviceName) notFound();
  const details = getServiceContent(business.slug, serviceName);
  const phone = business.whatsappNumber?.replace(/[^0-9]/g, "");
  const whatsapp = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hello, I would like to discuss ${serviceName} with ${business.name}.`)}`
    : null;
  const image = serviceImage(business.slug, serviceName);
  const isAutos = business.slug === "autos";

  return (
    <main className={`service-detail-page service-theme-${business.slug}`}>
      <header className="site-header inner-header service-detail-header">
        <Link className="brand service-brand-logo" href={`/business/${business.slug}`} aria-label={`${business.name} home`}><img src={`/logos/${business.slug}.svg`} alt={`${business.name} logo`} /></Link>
        <div className="service-detail-header-actions"><MainMenuLink className="service-group-home">⌂ Group Home</MainMenuLink><Link className="header-cta" href={`/business/${business.slug}`}>← Back to {business.name}</Link></div>
      </header>

      <section className={isAutos ? "service-detail-hero service-detail-hero-compact autos-service-hero" : "service-detail-hero service-detail-hero-compact"} style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.94) 0%,rgba(5,7,10,.77) 48%,rgba(5,7,10,.28) 100%),url("${image}")` }}>
        <div className="service-detail-hero-inner">
          <p className="eyebrow"><span /> {business.name}</p>
          <p className="service-detail-kicker">{business.accent}</p>
          <h1>{serviceName}</h1>
          <p className="service-detail-lead">{details.intro}</p>
          <div className="service-detail-actions">
            {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Chat with us ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
            <Link className="service-text-link" href={`/business/${business.slug}#business-services`}>View other services →</Link>
          </div>
        </div>
      </section>

      {isAutos ? (
        <>
          <section className="autos-service-summary">
            <p className="eyebrow"><span /> SERVICE OVERVIEW</p>
            <h2>{details.heading}</h2>
            <p>{details.body}</p>
          </section>
          <section className="autos-service-process">
            <div className="autos-service-process-heading">
              <p className="eyebrow"><span /> SIMPLE STEPS</p>
              <h2>How It Works</h2>
            </div>
            <ol>
              {details.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </section>
          <section className="autos-service-enquiry">
            <div>
              <p className="eyebrow"><span /> PERSONAL ASSISTANCE</p>
              <h2>Let’s talk cars.</h2>
              <p>Tell us what you have in mind. Our team will help you with the next step.</p>
            </div>
            {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Enquire on WhatsApp ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
          </section>
        </>
      ) : (
        <>
          <section className="service-detail-overview" style={{ maxWidth: 1180, margin: "0 auto", paddingLeft: 24, paddingRight: 24 }}>
            <div className="service-overview-heading">
              <p className="eyebrow"><span /> UNDERSTANDING THE SERVICE</p>
              <h2>What This Service Covers</h2>
            </div>
            <div className="service-overview-copy">
              <p>{details.heading}</p>
              <p>{details.body}</p>
            </div>
          </section>
          <section className="service-detail-includes">
            <div style={{ maxWidth: 1180, margin: "0 auto", paddingLeft: 24, paddingRight: 24 }}>
              <p className="eyebrow"><span /> THE SERVICE, EXPLAINED</p>
              <h2>What’s Included</h2>
              <div className="service-includes-grid">
                {details.includes.map((item, index) => (
                  <article key={item}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item}</h3></article>
                ))}
              </div>
            </div>
          </section>
          <section className="service-detail-process" style={{ maxWidth: 1180, margin: "0 auto", paddingLeft: 24, paddingRight: 24 }}>
            <div>
              <p className="eyebrow"><span /> YOUR NEXT STEPS</p>
              <h2>How It Works</h2>
            </div>
            <div className="service-process-steps">
              {details.steps.map((step, index) => (
                <article key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></article>
              ))}
            </div>
          </section>
          <section className="service-detail-cta">
            <div className="service-cta-inner" style={{ margin: "0 auto", paddingLeft: 24, paddingRight: 24 }}>
              <p className="eyebrow"><span /> READY TO GET STARTED?</p>
              <h2>Let’s discuss your {serviceName.toLowerCase()} needs.</h2>
              <p>Tell our team what you need. We’ll discuss the details, answer your questions and guide you through the next steps.</p>
              {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Enquire about {serviceName} ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
            </div>
          </section>
        </>
      )}
      <footer className="simple-footer"><MainMenuLink>← Back to Main Menu</MainMenuLink><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
