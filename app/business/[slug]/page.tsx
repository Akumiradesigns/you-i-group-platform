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

  return (
    <main>
      <header className="site-header inner-header">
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
      <BusinessExperience
        slug={business.slug}
        businessName={business.name}
        mode={business.mode}
        services={business.services}
        whatsappNumber={business.whatsappNumber}
      />
      <section className="process-band">
        <div className="section-wrap process-inner">
          <p className="eyebrow"><span /> HOW TO GET STARTED</p>
          <h2>{business.mode === "commerce-and-services" ? "Shop products or arrange a service assessment." : business.mode === "vehicles" ? "Explore vehicles and make an enquiry." : business.mode === "projects" ? "Discuss your project with our team." : "Start a conversation with our team."}</h2>
          <p>{business.mode === "commerce-and-services" ? "Product ordering will be handled through the platform. For services, an inspection or assessment is scheduled before a quotation is prepared." : "Our team will understand your requirements and guide you through the appropriate next steps. Quotes and project terms are confirmed after assessment."}</p>
          <Link className="outline-button" href="/#contact">Contact the group <span>↗</span></Link>
        </div>
      </section>
      <footer className="simple-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
