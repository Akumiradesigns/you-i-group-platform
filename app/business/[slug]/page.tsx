import Link from "next/link";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import AutosHomepage from "./autos-homepage";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

export const dynamic = "force-dynamic";
import StructuralServices from "./structural-services";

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

  const creationProjects = business.slug === "creation"
    ? await (async () => {
        try {
          const response = await fetch("https://you-i-group-admin-production.up.railway.app/api/public/creation-projects", { cache: "no-store" });
          if (!response.ok) return [];
          const data = await response.json();
          return (data.projects || []).map((project: { id: string; title: string; serviceId: string; description?: string | null; location?: string | null; media: { id: string; fileName: string; contentType: string; url: string }[] }) => ({
            ...project,
            service: business.services.find((name) => serviceSlug(name) === project.serviceId) || project.serviceId,
            media: (project.media || []).map((item) => ({ ...item, url: "https://you-i-group-admin-production.up.railway.app" + item.url }))
          })).filter((project: { media: unknown[] }) => project.media.length > 0);
        } catch {
          return [];
        }
      })()
    : [];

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
        <nav className="landing-desktop-links">
          <a href="#business-home">Home</a>
          {business.slug === "structural" && <><Link href="/business/structural/about">About Us</Link><a href="#business-impact">Our Impact</a></>}
          <a href="#business-services">Services</a>
          {business.slug === "creation" && <a href="#creation-project-gallery">Our Projects</a>}
          {business.mode === "commerce-and-services" && <a href="#business-products">Products</a>}
          {business.mode === "vehicles" && <a href="#business-products">Buy a Vehicle</a>}
          <a href="#enquiry">Contact</a>
        </nav>
        {business.slug !== "structural" && (
          <details className="landing-mobile-menu">
            <summary aria-label="Toggle navigation menu" role="button" tabIndex={0}><span className="landing-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span></summary>
            <nav className="landing-mobile-links" aria-label="Mobile navigation">
              <a href="#business-home">Home</a>
              <a href="#business-services">Services</a>
              {business.slug === "creation" && <a href="#creation-project-gallery">Our Projects</a>}
              {business.mode === "commerce-and-services" && <a href="#business-products">Products</a>}
              {business.mode === "vehicles" && <a href="#business-products">Buy a Vehicle</a>}
              <a href="#enquiry">Contact</a>
            </nav>
          </details>
        )}
        <Link href="/" className="landing-nav-group-home" aria-label="Return to You & I Group homepage"><span aria-hidden="true">←</span> GROUP HOME</Link>
      </header>

      <section className="landing-hero" id="business-home">
        <div className="landing-hero-copy">
          {business.slug !== "management" && <p className="landing-eyebrow">{business.slug === "creation" || business.slug === "sweep-feet" ? business.name : <>{business.name} <span>/</span> {business.accent}</>}</p>}
          <h1>{business.slug === "creation" ? <>Spaces shaped<br/><em>around you.</em></> : business.slug === "sweep-feet" ? <>A cleaner space.<br/><em>A better standard.</em></> : business.slug === "management" ? <>Ideas with<br/>influence.<br/><em>Brands with<br/>direction.</em></> : <>Built on purpose.<br/><em>Delivered with care.</em></>}</h1>
          <p>{business.summary}</p>
          <div className="landing-hero-actions">
            <a className="landing-primary" href="#business-services">{business.slug === "structural" ? "EXPLORE SERVICES" : "Explore Services"} <span>→</span></a>
            {business.mode === "commerce-and-services" && <a className="landing-secondary" href="#business-products">Explore Products <span>→</span></a>}
            {business.mode === "vehicles" && <a className="landing-secondary" href="#business-products">Buy a Vehicle <span>→</span></a>}
          </div>
          {business.slug === "management" && <div className="landing-hero-caption">{business.descriptor}</div>}
        </div>
        {business.slug !== "management" && <div className="landing-hero-caption">{business.descriptor}</div>}
      </section>

      {business.slug === "creation" && (
        <section className="creation-project-gallery" aria-labelledby="creation-project-gallery-title" style={{ padding: "clamp(58px,8vw,112px) clamp(22px,5vw,72px)", background: "#f7f6f3", color: "#17130e" }}>
          <div style={{ maxWidth: 1320, margin: "0 auto" }}>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(240px,.85fr)", alignItems: "end", gap: 28, marginBottom: 42 }}>
              <div>
                <p className="landing-eyebrow">YOU &amp; I CREATION / OUR WORK</p>
                <h2 id="creation-project-gallery-title" style={{ fontFamily: "Georgia,serif", fontSize: "clamp(42px,7vw,76px)", lineHeight: .98, letterSpacing: "-.04em", margin: "12px 0 0" }}>Our Projects</h2>
              </div>
              <p style={{ maxWidth: 440, color: "#655d51", lineHeight: 1.75, margin: "0 0 4px" }}>A collection of spaces shaped with considered design, thoughtful details and a clear sense of place.</p>
            </div>
            {creationProjects.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,440px),1fr))", gap: "clamp(24px,4vw,52px)" }}>
              {creationProjects.map((project: { id: string; title: string; service: string; description?: string | null; location?: string | null; media: { id: string; fileName: string; contentType: string; url: string }[] }) => (
                <article key={project.id} style={{ minWidth: 0 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1.35fr .85fr", gridTemplateRows: "repeat(2,minmax(110px,1fr))", gap: 9, minHeight: 250 }}>
                    {project.media.slice(0,3).map((item, index) => (
                      <div key={item.id} style={{ gridColumn: index === 0 ? "1" : "2", gridRow: index === 0 ? "1 / span 2" : String(index), overflow: "hidden", background: "#e7e1d7", minHeight: 0 }}>
                        {item.contentType.startsWith("video/") ? <video src={item.url} controls playsInline preload="metadata" style={{ width: "100%", height: "100%", minHeight: 110, objectFit: "cover", display: "block" }} /> : <img src={item.url} alt={project.title + " — You & I Creation"} loading="lazy" style={{ width: "100%", height: "100%", minHeight: 110, objectFit: "cover", display: "block" }} />}
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, paddingTop: 17, borderBottom: "1px solid #cfc8bc", paddingBottom: 13 }}>
                    <h3 style={{ margin: 0, fontFamily: "Georgia,serif", fontSize: "clamp(22px,3vw,30px)", fontWeight: 500 }}>{project.title}</h3>
                    <span style={{ color: "#8b6826", fontSize: 12, whiteSpace: "nowrap" }}>{project.service}</span>
                  </div>
                  {(project.location || project.description) && <p style={{ color: "#655d51", lineHeight: 1.6, margin: "10px 0 0", fontSize: 14 }}>{[project.location, project.description].filter(Boolean).join(" · ")}</p>}
                </article>
              ))}
              </div>
            ) : (
              <div style={{ border: "1px solid #d8d0c3", padding: "clamp(28px,5vw,54px)", background: "#fff", textAlign: "center" }}>
                <p style={{ color: "#9a742c", letterSpacing: ".22em", fontSize: 11, fontWeight: 700 }}>PROJECT SHOWCASE</p>
                <h3 style={{ fontFamily: "Georgia,serif", fontSize: "clamp(26px,4vw,38px)", fontWeight: 500, margin: "10px 0" }}>Our project gallery is being curated.</h3>
                <p style={{ color: "#655d51", lineHeight: 1.7, maxWidth: 560, margin: "0 auto" }}>Explore completed interior design, decoration, space planning and renovation projects here. New project features will appear in this collection.</p>
              </div>
            )}
          </div>
        </section>
      )}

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

      {business.slug === "management" ? (
        <>
          <section className="management-intro">
            <div className="management-intro-index">YOU &amp; I MANAGEMENT <span> / </span> OUR APPROACH</div>
            <div className="management-intro-grid">
              <h2>We shape presence.<br/><em>We move ideas forward.</em></h2>
              <div><p>People, brands and culture deserve more than noise. We bring representation, strategy and creative communication together to help every story find its direction.</p><a href="#business-services">DISCOVER WHAT WE DO <b>↘</b></a></div>
            </div>
          </section>
          <section className="management-services" id="business-services">
            <div className="management-section-head"><div><span>01 / OUR EXPERTISE</span><h2>Strategy with<br/><em>creative purpose.</em></h2></div><p>From individual talent to ambitious brands, our services connect clear positioning with thoughtful execution.</p></div>
            <div className="management-service-grid">
              {business.services.map((service, index) => (
                <Link className="management-service-card" href={`/business/management/services/${serviceSlug(service)}`} key={service}>
                  <div className="management-service-image"><img src={serviceImage("management", service)} alt={service} loading="lazy" decoding="async"/><span>0{index + 1}</span></div>
                  <div className="management-service-meta"><h3>{service}</h3><b aria-hidden="true">↗</b></div>
                </Link>
              ))}
            </div>
          </section>
          <section className="management-statement">
            <span>02 / THE YOU &amp; I PERSPECTIVE</span>
            <div><h2>Good work gets noticed.<br/><em>Great direction gives it meaning.</em></h2><p>We work at the intersection of talent, brand identity, public relations and modern media—building the right connections between a message and the people it needs to reach.</p></div>
          </section>
        </>
      ) : (
        <section className="landing-services" id="business-services">
          <div className="landing-section-head">
            <div><p className="landing-eyebrow">WHAT WE OFFER</p><h2>Our <em>{business.slug === "structural" ? "Expertise" : "Services"}</em></h2></div>
            <p>{business.slug === "structural" ? "Explore the technical capabilities and professional expertise we bring to every project." : "Choose the service you need. Send an enquiry or start a conversation with the relevant team."}</p>
          </div>
          {business.slug === "structural" ? (
            <StructuralServices services={business.services.map((service) => ({title:service,image:serviceImage(business.slug,service) ?? ""}))} />
          ) : (
            <div className="landing-service-grid">
              {business.services.map((service) => (
                <Link className="landing-service-card" href={`/business/${business.slug}/services/${serviceSlug(service)}`} key={service}>
                  <img className="service-card-photo" src={serviceImage(business.slug, service)} alt={`${service} service`} loading="lazy" decoding="async" />
                  <h3>{service}</h3>
                  <span className="landing-card-action">Explore &amp; enquire <b>→</b></span>
                </Link>
              ))}
            </div>
          )}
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
        <div><p className="landing-eyebrow">{business.contactEyebrow ?? "LET’S GET STARTED"}</p><h2>{business.contactTitle ?? "Tell us what you have in mind."}</h2><p>{business.contactDescription ?? "Our team will guide you through the right next step. Where an inspection or assessment is needed, the quotation follows that assessment."}</p></div>
        <a href={teamContactHref} target={business.whatsappNumber ? "_blank" : undefined} rel={business.whatsappNumber ? "noreferrer" : undefined} className="landing-primary">Contact the Team ↗</a>
      </section>
      <footer className="landing-footer"><a href="/">YOU & I GROUP OF COMPANIES</a><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
