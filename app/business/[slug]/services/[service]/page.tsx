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

function serviceImage(businessSlug: string, serviceName: string) {
  const service = serviceName.toLowerCase();
  if (businessSlug === "creation") {
    if (service.includes("3d")) return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("space")) return "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("renovation")) return "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("decoration")) return "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=2000&q=85";
    return "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=2000&q=85";
  }
  if (businessSlug === "sweep-feet") {
    if (service.includes("fumigation")) return "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("upholstery") || service.includes("chair")) return "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("construction")) return "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=2000&q=85";
    return "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=2000&q=85";
  }
  if (businessSlug === "management") {
    if (service.includes("talent") || service.includes("record")) return "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("digital")) return "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=2000&q=85";
    if (service.includes("public")) return "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=2000&q=85";
    return "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=2000&q=85";
  }
  if (businessSlug === "autos") return "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=2000&q=85";
  if (service.includes("building") || service.includes("construction")) return "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=2000&q=85";
  if (service.includes("property")) return "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85";
  return "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=2000&q=85";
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
        <Link className="header-cta" href={`/business/${business.slug}`}>← Back to {business.name}</Link>
      </header>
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
      <footer className="simple-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
