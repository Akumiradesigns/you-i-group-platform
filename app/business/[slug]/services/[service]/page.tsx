import { notFound } from "next/navigation";
import Link from "next/link";
import { getBusiness, businesses } from "@/lib/businesses";
import { getServiceContent, serviceSlug } from "@/lib/service-content";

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

  return (
    <main className="service-detail-page">
      <header className="site-header inner-header">
        <Link className="brand" href="/"><span className="brand-mark">Y<span>&</span>I</span><span className="brand-name">YOU & I <b>GROUP</b></span></Link>
        <Link className="header-cta" href={`/business/${business.slug}`}>← Back to {business.name}</Link>
      </header>
      <section className="service-detail-hero">
        <div className="service-detail-hero-inner">
          <p className="eyebrow"><span /> {business.name} / SERVICE DETAIL</p>
          <p className="service-detail-kicker">{business.accent}</p>
          <h1>{serviceName}</h1>
          <p className="service-detail-lead">{details.intro}</p>
          <div className="service-detail-actions">
            {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Discuss this service on WhatsApp ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
            <Link className="service-text-link" href={`/business/${business.slug}#services`}>Explore other services ↓</Link>
          </div>
        </div>
        <div className="service-hero-index"><span>YOU & I</span><strong>01</strong><small>THOUGHTFUL SERVICE. CONSIDERED DELIVERY.</small></div>
      </section>
      <section className="service-detail-overview section-wrap">
        <div className="service-overview-heading">
          <p className="eyebrow dark"><span /> THE SERVICE</p>
          <h2>{details.heading}</h2>
        </div>
        <div className="service-overview-copy">
          <p>{details.body}</p>
          <p className="service-overview-note">Every engagement begins with understanding your needs, scope and expectations. The recommended approach and any quotation are confirmed after the appropriate consultation, inspection or assessment.</p>
        </div>
      </section>
      <section className="service-detail-includes">
        <div className="section-wrap">
          <p className="eyebrow"><span /> WHAT THIS COVERS</p>
          <h2>Considered at every step.</h2>
          <div className="service-includes-grid">
            {details.includes.map((item, index) => <article key={item}><span>0{index + 1}</span><h3>{item}</h3></article>)}
          </div>
        </div>
      </section>
      <section className="service-detail-process section-wrap">
        <div><p className="eyebrow dark"><span /> HOW WE BEGIN</p><h2>A clear path from first conversation to delivery.</h2></div>
        <div className="service-process-steps">
          {details.steps.map((step, index) => <article key={step}><span>0{index + 1}</span><p>{step}</p></article>)}
        </div>
      </section>
      <section className="service-detail-cta">
        <div className="section-wrap service-cta-inner">
          <p className="eyebrow"><span /> YOUR NEXT STEP</p>
          <h2>Let’s talk about what you have in mind.</h2>
          <p>Tell us what you need. Our team will guide you through the right next step before any scope or quotation is confirmed.</p>
          {whatsapp ? <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">Start a WhatsApp conversation ↗</a> : <Link className="gold-button" href={`/business/${business.slug}#enquiry`}>Send an enquiry ↗</Link>}
        </div>
      </section>
      <footer className="simple-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
