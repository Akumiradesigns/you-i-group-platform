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

  return (
    <main className={`service-detail-page service-theme-${business.slug}`}>
      <header className="site-header inner-header service-detail-header">
        <Link className="brand service-brand-logo" href={`/business/${business.slug}`} aria-label={`${business.name} home`}><img src={`/logos/${business.slug}.svg`} alt={`${business.name} logo`} /></Link>
        <div className="service-detail-header-actions"><MainMenuLink className="service-group-home">⌂ Group Home</MainMenuLink><Link className="header-cta" href={`/business/${business.slug}`}>← Back to {business.name}</Link></div>
      </header>
      {business.slug === "autos" ? (
        <div className="autos-service-short-page">
          <section className="autos-service-short-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.92) 0%,rgba(5,7,10,.68) 54%,rgba(5,7,10,.24) 100%),url("${image}")` }}>
            <div className="autos-service-short-inner">
              <p className="autos-service-short-eyebrow">YOU &amp; I AUTOS <span>•</span> {business.accent}</p>
              <h1>{serviceName}</h1>
              <p className="autos-service-short-lead">{details.intro}</p>
              {whatsapp ? <a className="autos-service-short-button" href={whatsapp} target="_blank" rel="noreferrer">Chat with our team <span>↗</span></a> : <Link className="autos-service-short-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry <span>↗</span></Link>}
            </div>
            <div className="autos-service-short-image-tag">YOU &amp; I AUTOS</div>
          </section>
          <section className="autos-service-short-details">
            <div className="autos-service-short-summary">
              <p className="autos-service-short-label">A SIMPLE, CLEAR PROCESS</p>
              <h2>{details.heading}</h2>
              <p>{details.body}</p>
              <Link href={`/business/${business.slug}#business-services`} className="autos-service-short-back">Explore our other services <span>→</span></Link>
            </div>
            <div className="autos-service-short-steps">
              <p className="autos-service-short-label">HOW IT WORKS</p>
              {details.steps.map((step, index) => {
                const splitAt = step.indexOf(":");
                const title = splitAt > -1 ? step.slice(0, splitAt) : `Step ${index + 1}`;
                const description = splitAt > -1 ? step.slice(splitAt + 1).trim() : step;
                return <div className="autos-service-short-step" key={step}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{description}</p></div></div>;
              })}
              <div className="autos-service-short-final">
                <strong>Ready to get started?</strong>
                <span>Talk to You &amp; I Autos about this service.</span>
                {whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">Chat with us ↗</a> : <Link href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
              </div>
            </div>
          </section>
        </div>
      ) : (
      <>
      <section className="service-detail-hero service-detail-hero-compact" style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.94) 0%,rgba(5,7,10,.77) 48%,rgba(5,7,10,.28) 100%),url("${image}")` }}>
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
      <section className="service-detail-information" aria-label="Service details">
        <div className="service-detail-information-inner">
          <div className="service-detail-overview">
            <p className="service-detail-section-kicker">SERVICE OVERVIEW</p>
            <h2>{details.heading}</h2>
            <p>{details.body}</p>
          </div>
          <div className="service-detail-includes">
            <p className="service-detail-section-kicker">WHAT THIS SERVICE COVERS</p>
            <ul>{details.includes.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <div className="service-detail-process">
            <p className="service-detail-section-kicker">HOW IT WORKS</p>
            <ol>{details.steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></li>)}</ol>
          </div>
          <div className="service-detail-note">
            <strong>Before you proceed</strong>
            <p>Specific availability, pricing, timelines and service conditions are confirmed with the You &amp; I Autos team for each enquiry. No booking, order or financing arrangement is final until the applicable terms have been agreed and confirmed.</p>
          </div>
          <div className="service-detail-bottom-cta">
            <h2>Ready to discuss your requirements?</h2>
            <p>Send our team your enquiry and we will guide you through the relevant next steps.</p>
            {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Enquire about {serviceName} ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
          </div>
        </div>
      </section>
      </>
      )}
      <footer className="simple-footer"><MainMenuLink>← Back to Main Menu</MainMenuLink><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
