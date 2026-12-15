import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { businesses, getBusiness } from "@/lib/businesses";
import BusinessExperience from "./experience";
import AutosHomepage from "./autos-homepage";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

export const dynamic = "force-dynamic";
import StructuralServices from "./structural-services";
import StructuralHomepage from "./structural-homepage";
import ManagementHomepage from "./management-homepage";
import BusinessMobileMenu from "./business-mobile-menu";
import CreationHeroVideo from "./creation-hero-video";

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
    keywords: [business.name, business.descriptor, ...business.services, "Nigeria"],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: "YOU & I GROUP OF COMPANIES",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();

  if (business.slug === "management") return <ManagementHomepage />;
  if (business.slug === "autos") return <AutosHomepage />;
  if (business.slug === "structural") return <StructuralHomepage name={business.name} descriptor={business.descriptor} summary={business.summary} services={business.services} whatsappNumber={business.whatsappNumber} />;

  const teamContactHref = business.whatsappNumber
    ? `https://wa.me/${business.whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello, I would like to contact the ${business.name} team. Please assist me.`)}`
    : "#enquiry";

  const sweepFeetJobs = business.slug === "sweep-feet"
    ? await (async () => {
        try {
          const response = await fetch("https://you-i-group-admin-production.up.railway.app/api/public/sweep-feet-gallery", { cache: "no-store" });
          if (!response.ok) return [];
          const data = await response.json();
          return (data.jobs || []).map((job: { id: string; serviceName: string; createdAt: string; media: { id: string; fileName: string; contentType: string; url: string }[] }) => ({
            ...job,
            media: (job.media || []).map((item) => ({ ...item, url: "https://you-i-group-admin-production.up.railway.app" + item.url }))
          })).filter((job: { media: unknown[] }) => job.media.length > 0);
        } catch {
          return [];
        }
      })()
    : [];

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
          {business.mode === "commerce-and-services" && <a href="#business-products">Products</a>}
          {business.slug === "creation" && <a href="#creation-project-gallery">Our Projects</a>}{business.slug === "sweep-feet" && <a href="#sweep-feet-job-gallery">Our Work</a>}
          {business.mode === "vehicles" && <a href="#business-products">Buy a Vehicle</a>}
          <a href="#enquiry">Contact</a>
          <Link href={`/business/${business.slug}/support`}>Customer Support</Link>
        </nav>
        {business.slug !== "structural" && <BusinessMobileMenu slug={business.slug} mode={business.mode} />}
        <Link href="/" className="landing-nav-group-home" aria-label="Return to You & I Group homepage"><span aria-hidden="true">←</span> GROUP HOME</Link>
      </header>

      <section className={business.slug === "management" ? "landing-hero management-hero" : business.slug === "creation" ? "landing-hero business-landing-creation" : "landing-hero"} id="business-home">
        {business.slug === "management" && (
          <>
            <video className="management-hero-video" autoPlay muted loop playsInline preload="auto" poster="/management-business-management.jpeg" aria-label="You & I Management brand strategy and creative production film">
              <source src="/management/public:management:hero.mp4" type="video/mp4" />
            </video>
            <div className="management-hero-shade" />
            <div className="management-hero-index"><span>YOU &amp; I MANAGEMENT</span><i /> INDEPENDENT THINKING. INTENTIONAL INFLUENCE.</div>
          </>
        )}
        {business.slug === "creation" && <CreationHeroVideo />}
        <div className="landing-hero-copy">
          {business.slug !== "management" && <p className="landing-eyebrow">{business.slug === "creation" || business.slug === "sweep-feet" ? business.name : <>{business.name} <span>/</span> {business.accent}</>}</p>}
          {business.slug === "management" && <p className="management-hero-kicker">TALENT · BRANDING · CULTURE · MEDIA</p>}
          <h1>{business.slug === "creation" ? <>Spaces shaped<br/><em>around you.</em></> : business.slug === "sweep-feet" ? <>A cleaner space.<br/><em>A better standard.</em></> : business.slug === "management" ? <>We build<br/><em>brands.</em><br/>We manage<br/><em>influence.</em></> : <>Built on purpose.<br/><em>Delivered with care.</em></>}</h1>
          <p>{business.summary}</p>
          <div className="landing-hero-actions">
            <a className="landing-primary" href="#business-services">{business.slug === "management" ? "EXPLORE OUR EXPERTISE" : business.slug === "structural" ? "EXPLORE SERVICES" : "Explore Services"} <span>→</span></a>
            {business.mode === "commerce-and-services" && <a className="landing-secondary" href="#business-products">Explore Products <span>→</span></a>}
            {business.mode === "vehicles" && <a className="landing-secondary" href="#business-products">Buy a Vehicle <span>→</span></a>}
            {business.slug === "management" && <a className="management-hero-text-link" href="#enquiry">START A CONVERSATION ↗</a>}
          </div>
          {business.slug === "management" && <div className="management-hero-bottom"><span>{business.descriptor}</span><span>PORT HARCOURT · NIGERIA</span></div>}
        </div>
        {business.slug !== "management" && <div className="landing-hero-caption">{business.descriptor}</div>}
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
          <section className="management-pillars">
            <div className="management-pillars-heading"><span>03 / HOW WE CREATE VALUE</span><h2>Clarity in strategy.<br/><em>Confidence in execution.</em></h2></div>
            <div className="management-pillar-grid">
              <article><span>01</span><h3>Representation</h3><p>We guide talent with considered positioning, professional support and opportunities aligned with long-term growth.</p></article>
              <article><span>02</span><h3>Reputation</h3><p>We shape how brands are understood through thoughtful identity, public relations and consistent communication.</p></article>
              <article><span>03</span><h3>Reach</h3><p>We connect strategy, campaigns and digital media to help meaningful ideas reach the right audience.</p></article>
            </div>
          </section>
          <section className="management-approach">
            <div><span>04 / THE PROCESS</span><h2>From first conversation<br/><em>to meaningful impact.</em></h2></div>
            <ol>
              <li><b>01</b><div><h3>Understand the ambition</h3><p>We listen, ask the right questions and define what success should look like.</p></div></li>
              <li><b>02</b><div><h3>Shape the direction</h3><p>We establish the positioning, priorities and creative approach behind the work.</p></div></li>
              <li><b>03</b><div><h3>Deliver with intention</h3><p>We coordinate the people, communication and execution needed to move the plan forward.</p></div></li>
              <li><b>04</b><div><h3>Build what comes next</h3><p>We review progress, strengthen relationships and identify the next opportunity.</p></div></li>
            </ol>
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
          <BusinessExperience slug={business.slug} businessName={business.name} mode={business.mode} services={business.services} whatsappNumber={business.whatsappNumber} creationProjects={creationProjects} sweepFeetJobs={sweepFeetJobs} />
        </section>
      )}

      {business.slug === "sweep-feet" && (
        <section className="creation-project-gallery sweep-feet-job-gallery" id="sweep-feet-job-gallery" aria-labelledby="sweep-feet-job-gallery-title">
          <div className="creation-project-gallery-heading">
            <div className="creation-project-gallery-title">
              <p className="landing-eyebrow">SWEEP FEET / OUR WORK</p>
              <h2 id="sweep-feet-job-gallery-title">Our Cleaning Projects</h2>
            </div>
            <p className="creation-project-gallery-intro">A look at the cleaning work we deliver across homes, workplaces and commercial spaces.</p>
          </div>
          {sweepFeetJobs.length > 0 ? (
            <div className="creation-project-grid">
              {sweepFeetJobs.map((job: { id: string; serviceName: string; createdAt: string; media: { id: string; fileName: string; contentType: string; url: string }[] }) => (
                <article className="creation-project-card" key={job.id}>
                  <div className={job.media.length === 1 ? "creation-project-media creation-project-media-single" : "creation-project-media"}>
                    {job.media.map((item) => (
                      <div className={item.contentType.startsWith("video/") ? "creation-project-media-item creation-project-video-item" : "creation-project-media-item"} key={item.id}>
                        {item.contentType.startsWith("video/") ? <video className="creation-project-video" src={item.url} controls playsInline preload="metadata" aria-label={job.serviceName + " cleaning job video"} /> : <img src={item.url} alt={job.serviceName + " completed cleaning work"} loading="lazy" decoding="async" />}
                      </div>
                    ))}
                  </div>
                  <div className="creation-project-caption">
                    <div className="creation-project-name-row"><h3>{job.serviceName}</h3><span>COMPLETED JOB</span></div>
                    <p className="creation-project-location">{new Date(job.createdAt).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="creation-project-empty">
              <span>SWEEP FEET / PROJECT GALLERY</span>
              <h3>Clean spaces. Work you can see.</h3>
              <p>Photos and videos from completed cleaning jobs will be showcased here.</p>
            </div>
          )}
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
