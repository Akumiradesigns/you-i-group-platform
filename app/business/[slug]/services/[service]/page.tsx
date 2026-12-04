import { notFound } from "next/navigation";
import Link from "next/link";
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
  const isCreation = business.slug === "creation";

  return (
    <main className={`service-detail-page service-theme-${business.slug} ${isCreation ? "creation-service-detail" : ""}`}>
      <header className="site-header inner-header service-detail-header">
        <Link className="brand service-brand-logo" href={`/business/${business.slug}`} aria-label={`${business.name} home`}><img src={`/logos/${business.slug}.svg`} alt={`${business.name} logo`} /></Link>
        <div className="service-detail-nav">
          <Link className="service-back-creation" href={`/business/${business.slug}`}>← BACK TO YOU &amp; I CREATION</Link>
          <Link className="service-back-group" href="/">← GROUP HOME</Link>
        </div>
      </header>
      <section className={`service-detail-hero ${isCreation ? "creation-service-hero" : "service-detail-hero-compact"}`} style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.94) 0%,rgba(5,7,10,.77) 48%,rgba(5,7,10,.28) 100%),url("${image}")` }}>
        <div className="service-detail-hero-inner">
          <p className="eyebrow"><span /> {business.name}</p>
          <p className="service-detail-kicker">{business.accent}</p>
          <h1>{serviceName}</h1>
          <p className="service-detail-lead">{details.intro}</p>
          <div className="service-detail-actions">
            {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Enquire on WhatsApp ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
            <Link className="service-text-link" href={`/business/${business.slug}#business-services`}>Explore other services →</Link>
          </div>
        </div>
        {isCreation && <div className="creation-hero-caption">DESIGNED WITH PURPOSE · FINISHED WITH CARE</div>}
      </section>
      {isCreation ? (
        <div className="creation-service-content">
          <section className="creation-service-story">
            <div className="creation-story-label"><span>01</span><p>THE SERVICE</p></div>
            <div className="creation-story-copy">
              <p className="creation-section-kicker">THOUGHTFUL DESIGN. BEAUTIFUL LIVING.</p>
              <h2>{details.heading}</h2>
              <p>{details.body}</p>
            </div>
          </section>
          <section className="creation-service-includes">
            <div className="creation-service-section-heading">
              <p className="creation-section-kicker">WHAT TO EXPECT</p>
              <h2>Considered at every detail.</h2>
            </div>
            <div className="creation-includes-grid">
              {details.includes.map((item, index) => (
                <article className="creation-include-item" key={item}>
                  <span>0{index + 1}</span><h3>{item}</h3>
                </article>
              ))}
            </div>
          </section>
          <section className="creation-service-process">
            <div className="creation-service-section-heading">
              <p className="creation-section-kicker">A CLEAR WAY FORWARD</p>
              <h2>From first conversation to final detail.</h2>
            </div>
            <div className="creation-process-grid">
              {details.steps.slice(0, 3).map((step, index) => (
                <article className="creation-process-step" key={step}>
                  <span>0{index + 1}</span><p>{step}</p>
                </article>
              ))}
            </div>
          </section>
          <section className="creation-service-cta">
            <div><p className="creation-section-kicker">LET’S CREATE SOMETHING BEAUTIFUL</p><h2>Your space deserves a thoughtful approach.</h2><p>Tell us what you have in mind. We’ll help you take the next step.</p></div>
            {whatsapp && <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Start an Enquiry ↗</a>}
          </section>
        </div>
      ) : (
        <section className="service-detail-summary">
          <h2>{details.heading}</h2><p>{details.body}</p>
          <ul>{details.includes.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      )}
      <footer className="simple-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
