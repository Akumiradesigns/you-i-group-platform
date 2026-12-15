import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getBusiness, businesses } from "@/lib/businesses";
import { getServiceContent, serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";
import MainMenuLink from "@/components/main-menu-link";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; service: string }> }): Promise<Metadata> {
  const { slug, service } = await params;
  const business = getBusiness(slug);
  const serviceName = business?.services.find((item) => serviceSlug(item) === service);
  if (!business || !serviceName) return {};
  const title = `${serviceName} | ${business.name} | YOU & I GROUP OF COMPANIES`;
  const description = `${serviceName} from ${business.name}. ${business.summary} Serving customers in Nigeria.`;
  const canonical = `${siteUrl}/business/${slug}/services/${service}`;
  return { title, description, keywords: [serviceName, business.name, "Nigeria", ...business.services], alternates: { canonical }, openGraph: { title, description, url: canonical, siteName: "YOU & I GROUP OF COMPANIES", type: "website" }, twitter: { card: "summary_large_image", title, description } };
}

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
  const isEditorialService = ["creation", "management", "sweep-feet"].includes(business.slug);
  let publishedCreationMedia: { id: string; fileName: string; contentType: string; url: string }[] = [];
  if (isCreation) {
    try {
      // Keep using the existing, verified media service until the clone's media
      // objects have been copied and verified in its own storage.
      const mediaBaseUrl = "https://you-i-group-admin-production.up.railway.app";
      const mediaResponse = await fetch(mediaBaseUrl + "/api/public/creation-service-media?service=" + encodeURIComponent(service === "3d-visualization" ? "3d-visualisation" : serviceSlug(serviceName)), { cache: "no-store" });
      if (mediaResponse.ok) {
        const mediaData = await mediaResponse.json();
        publishedCreationMedia = (mediaData.media || []).map((item: { id: string; fileName: string; contentType: string; url: string }) => ({
          ...item,
          url: mediaBaseUrl + item.url
        }));
      }
    } catch (error) {
      console.error("Creation service gallery unavailable", error);
    }
  }

  return (
    <main className={`service-detail-page service-theme-${business.slug} ${isCreation ? "creation-service-detail" : ""} ${isEditorialService ? "editorial-service-detail" : ""}`}>
      {business.slug === "autos" ? (
        <div className="autos-luxury-service">
          <section className="autos-luxury-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.90) 0%,rgba(5,7,10,.72) 48%,rgba(5,7,10,.34) 100%),url("${image}")` }}>
            <header className="autos-luxury-nav">
              <Link href="/business/autos" className="autos-luxury-wordmark" aria-label="You & I Autos home">YOU <i>&amp;</i> I <span>AUTOS</span></Link>
              <nav aria-label="Autos page navigation">
                <MainMenuLink className="autos-luxury-nav-link">Group Home</MainMenuLink>
                <Link className="autos-luxury-nav-link" href="/business/autos">Autos Home</Link>
              </nav>
            </header>
            <div className="autos-luxury-hero-copy">
              <p className="autos-luxury-eyebrow">YOU &amp; I AUTOS <span>—</span> {serviceName}</p>
              <h1>{serviceName}</h1>
              <p className="autos-luxury-lead">{details.intro}</p>
              {whatsapp ? <a className="autos-luxury-button" href={whatsapp} target="_blank" rel="noreferrer">Speak with our team <span>↗</span></a> : <Link className="autos-luxury-button" href={`/business/${business.slug}#enquiry`}>Make an enquiry <span>↗</span></Link>}
            </div>
            <span className="autos-luxury-hero-index">01 / YOU &amp; I AUTOS</span>
          </section>
          <section className="autos-luxury-content">
            <div className="autos-luxury-overview">
              <p className="autos-luxury-kicker">THE SERVICE</p>
              <h2>{details.heading}</h2>
              <p>{details.body}</p>
              <Link href="/business/autos#autos-service-page" className="autos-luxury-text-link">Explore all Autos services <span>→</span></Link>
            </div>
            <div className="autos-luxury-process">
              <p className="autos-luxury-kicker">HOW IT WORKS</p>
              {details.steps.map((step, index) => {
                const splitAt = step.indexOf(":");
                const title = splitAt > -1 ? step.slice(0, splitAt) : `Step ${index + 1}`;
                const description = splitAt > -1 ? step.slice(splitAt + 1).trim() : step;
                return <article className="autos-luxury-step" key={step}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{description}</p></div></article>;
              })}
              <div className="autos-luxury-contact">
                <div><strong>Let’s get you moving.</strong><p>Our team is ready to help with your enquiry.</p></div>
                {whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">Enquire now ↗</a> : <Link href={`/business/${business.slug}#enquiry`}>Enquire now ↗</Link>}
              </div>
            </div>
          </section>
        </div>
 ) : business.slug === "management" ? (
        <div className="ym-service-editorial">
          <header className="ym-service-header">
            <Link href="/business/management" className="ym-service-wordmark">YOU <i>&amp;</i> I <span>MANAGEMENT</span></Link>
            <nav>
              <Link href="/business/management">ALL SERVICES <span>↗</span></Link>
              <MainMenuLink>GROUP HOME</MainMenuLink>
            </nav>
          </header>
          <section className="ym-service-hero">
            <div className="ym-service-hero-copy">
              <div className="ym-service-category-space" aria-hidden="true" style={{ height: 29, flex: "0 0 29px" }} />
              <h1>{serviceName}</h1>
              <p className="ym-service-lead">{details.intro}</p>
              <a className="ym-service-hero-link" href="#service-detail">EXPLORE THE SERVICE <span>↓</span></a>
            </div>
            <div className="ym-service-hero-image" style={{ backgroundImage: `url("${image}")` }}>
              <span>01 / THE DISCIPLINE</span>
            </div>
          </section>
          <section className="ym-service-story" id="service-detail">
            <div className="ym-service-story-label"><span>THE THINKING</span><b>01</b></div>
            <div className="ym-service-story-copy">
              <p className="ym-service-kicker">A MORE INTENTIONAL APPROACH</p>
              <h2>{details.heading}</h2>
              <p>{details.body}</p>
            </div>
            <div className="ym-service-story-aside"><span>Y&amp;I</span><p>We bring direction, relationships and execution together to move the work forward.</p></div>
          </section>
          <section className="ym-service-capabilities">
            <div className="ym-service-capabilities-heading">
              <p className="ym-service-kicker">02 / WHAT WE BRING</p>
              <h2>Where the work<br/><em>takes shape.</em></h2>
              <p>Every engagement is shaped around the people, the ambition and the outcome. These are the areas we can take on with you.</p>
            </div>
            <div className="ym-service-capabilities-list">
              {details.includes.map((item, index) => <article key={item}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item}</h3><b>↗</b></article>)}
            </div>
          </section>
          <section className="ym-service-journey">
            <div className="ym-service-journey-heading">
              <p className="ym-service-kicker">03 / WORKING TOGETHER</p>
              <h2>From first conversation<br/><em>to considered action.</em></h2>
            </div>
            <div className="ym-service-journey-list">
              {details.steps.map((step, index) => <article key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></article>)}
            </div>
          </section>
          <section className="ym-service-contact">
            <div><p className="ym-service-kicker">04 / START A CONVERSATION</p><h2>Let’s put the<br/><em>right things in motion.</em></h2><p>Tell us what you are building, developing or looking to achieve. We’ll take it from there.</p></div>
            {whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">DISCUSS THIS SERVICE <span>↗</span></a> : <Link href="/business/management">RETURN TO MANAGEMENT <span>↗</span></Link>}
          </section>
          <footer className="ym-service-footer"><Link href="/business/management">YOU &amp; I MANAGEMENT</Link><span>{serviceName.toUpperCase()}</span><Link href="/business/management">BACK TO ALL SERVICES ↑</Link></footer>
        </div>
) : business.slug === "structural" ? (
        <div className="structural-service-experience">
          <header className="structural-service-nav">
            <nav>
              <Link href="/business/structural">← BACK TO STRUCTURAL</Link>
              <MainMenuLink>GROUP HOME</MainMenuLink>
            </nav>
          </header>
          <section className="structural-service-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(5,6,8,.94) 0%,rgba(5,6,8,.76) 48%,rgba(5,6,8,.18) 100%),url("${image}")` }}>
            <div className="structural-service-hero-copy">
              <p className="structural-service-overline">STRUCTURAL <span>/</span> ENGINEERING &amp; CONSTRUCTION</p>
              <p className="structural-service-accent">Built on sound foundations.</p>
              <p className="structural-service-index">SERVICE / {String(business.services.indexOf(serviceName) + 1).padStart(2, "0")}</p>
              <h1>{serviceName}</h1>
              <p className="structural-service-lead">{details.intro}</p>
              <div className="structural-service-actions">
                {whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">DISCUSS YOUR PROJECT <span>↗</span></a> : <Link href="/business/structural#enquiry">DISCUSS YOUR PROJECT <span>↗</span></Link>}
                <Link className="structural-service-secondary" href="/business/structural#business-services">VIEW ALL EXPERTISE <span>↓</span></Link>
              </div>
            </div>
            <span className="structural-service-hero-foot">YOU &amp; I STRUCTURAL <i /> BUILT ENVIRONMENTS</span>
          </section>
          <section className="structural-service-overview">
            <div className="structural-service-section-index"><span>01</span><small>THE SERVICE</small></div>
            <div className="structural-service-overview-copy">
              <p className="structural-service-kicker">OUR APPROACH</p>
              <h2>{details.heading}</h2>
              <p>{details.body}</p>
            </div>
            <div className="structural-service-overview-mark">Y<span>&amp;</span>I<br/>STRUCTURAL</div>
          </section>
          <section className="structural-service-scope">
            <div className="structural-service-scope-heading">
              <p className="structural-service-kicker">02 / SCOPE OF WORK</p>
              <h2>What this service<br/><em>covers.</em></h2>
              <p>Every project is different. We shape the scope around the site, the requirements and the outcome you need.</p>
            </div>
            <div className="structural-service-scope-list">
              {details.includes.map((item, index) => (
                <article key={item}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item}</h3><b>↗</b></article>
              ))}
            </div>
          </section>
          <section className="structural-service-process">
            <div className="structural-service-process-heading">
              <p className="structural-service-kicker">03 / THE NEXT STEPS</p>
              <h2>A clear route<br/><em>from brief to action.</em></h2>
            </div>
            <div className="structural-service-process-list">
              {details.steps.map((step, index) => (
                <article key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></article>
              ))}
            </div>
          </section>
          <section className="structural-service-contact">
            <p className="structural-service-kicker">04 / START A CONVERSATION</p>
            <div><h2>Let’s understand<br/><em>what you’re building.</em></h2><p>Tell us about your site, your plans and what you need to achieve. Our team will guide you through the appropriate next step.</p></div>
            {whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">TALK TO OUR TEAM <span>↗</span></a> : <Link href="/business/structural#enquiry">TALK TO OUR TEAM <span>↗</span></Link>}
          </section>
          <footer className="structural-service-footer"><Link href="/business/structural">YOU &amp; I STRUCTURAL</Link><span>{serviceName.toUpperCase()}</span><Link href="/business/structural#business-services">ALL EXPERTISE ↗</Link></footer>
        </div>
) : (
      <>
      <header className="site-header inner-header service-detail-header">
        {!["management", "sweep-feet"].includes(business.slug) && <Link className="brand service-brand-logo" href={`/business/${business.slug}`} aria-label={`${business.name} home`}><img src={`/logos/${business.slug}.svg`} alt={`${business.name} logo`} /></Link>}
        <div className="service-detail-nav">
          <Link className="service-back-creation" href={`/business/${business.slug}`}>← {business.slug === "sweep-feet" ? "BACK TO SWEEP FEET CLEANING SERVICES" : business.slug === "management" ? "BACK TO YOU & I MANAGEMENT SERVICES" : `BACK TO ${business.name.toUpperCase()}`}</Link>
          {business.slug !== "sweep-feet" && <Link className="service-back-group" href="/">← GROUP HOME</Link>}
        </div>
      </header>
      <section className={`service-detail-hero ${isCreation ? "creation-service-hero" : isEditorialService ? "editorial-service-hero" : "service-detail-hero-compact"}`} style={{ backgroundImage: `linear-gradient(90deg,rgba(5,7,10,.94) 0%,rgba(5,7,10,.77) 48%,rgba(5,7,10,.28) 100%),url("${image}")` }}>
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
          {publishedCreationMedia.length > 0 && <section className="creation-service-gallery" style={{ padding: "54px 6%", background: "#f7f5f1" }}>
            <div className="creation-service-section-heading" style={{ marginBottom: 24 }}>
              <p className="creation-section-kicker">OUR WORK</p>
              <h2>Spaces brought to life.</h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 18 }}>
              {publishedCreationMedia.map((item) => <figure key={item.id} style={{ margin: 0 }}>
                {item.contentType.startsWith("video/") ? <video src={item.url} controls playsInline preload="metadata" style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", background: "#111" }} /> : <img src={item.url} alt={serviceName + " — You & I Creation"} loading="lazy" style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover" }} />}
              </figure>)}
            </div>
          </section>}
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
      ) : isEditorialService ? (
        <div className="editorial-service-content">
          <section className="editorial-service-intro">
            <div className="editorial-service-index">{business.slug === "sweep-feet" ? <small>WHY THIS SERVICE MATTERS</small> : <><span>01</span><small>THE SERVICE</small></>}</div>
            <div><p className="editorial-service-kicker">{business.slug === "management" ? "STRATEGY · CREATIVITY · INFLUENCE" : "A CLEANER, MORE COMFORTABLE SPACE"}</p><h2>{details.heading}</h2><p>{details.body}</p></div>
          </section>
          {business.slug !== "sweep-feet" && <section className="editorial-service-details">
            <div className="editorial-service-heading"><p className="editorial-service-kicker">WHAT WE DO</p><h2>{business.slug === "management" ? "Here’s how we can help." : "Here’s what we can do for you."}</h2></div>
            <div className="editorial-service-list">{details.includes.map((item,index)=><article key={item}><span>0{index+1}</span><h3>{item}</h3><i>↗</i></article>)}</div>
          </section>}
          <section className="editorial-service-process">
            <div><p className="editorial-service-kicker">A SIMPLE PROCESS</p><h2>{business.slug === "management" ? "Simple steps to get started." : "Booking is simple."}</h2></div>
            <div className="editorial-process-steps">{details.steps.slice(0,3).map((step,index)=><article key={step}><span>0{index+1}</span><p>{step}</p></article>)}</div>
          </section>
          <section className="editorial-service-cta"><div><p className="editorial-service-kicker">LET’S TALK</p><h2>{business.slug === "management" ? "Ready to work with us?" : "Ready to book a cleaning?"}</h2><p>{business.slug === "management" ? "Tell us what service you need. We’ll explain the next step and how to get started." : "Tell us what you need cleaned. We’ll help you book."}</p></div>{whatsapp && <a className="gold-button" href={whatsapp} target="_blank" rel="noreferrer">{business.slug === "management" ? "Start a Conversation ↗" : "Book a Cleaning ↗"}</a>}</section>
        </div>
      ) : (
        <section className="service-detail-summary">
          <h2>{details.heading}</h2><p>{details.body}</p>
          <ul>{details.includes.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      )}
      </>
      )}
      <footer className="simple-footer"><MainMenuLink>← Back to Main Menu</MainMenuLink><span>{business.name}</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
