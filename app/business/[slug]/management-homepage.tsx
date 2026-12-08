import Link from "next/link";
import { getBusiness } from "@/lib/businesses";
import { serviceSlug } from "@/lib/service-content";
import { serviceImage } from "@/lib/service-images";

const managementServices = [
  { title: "Talent Management and Representation", number: "01", note: "CAREERS / PEOPLE", description: "We represent talent, guide career decisions, negotiate opportunities and build the professional relationships that help individuals move forward." },
  { title: "Brand Management", number: "02", note: "IDENTITY / POSITION", description: "We shape how a business is seen — from brand identity and market positioning to the consistency of its voice and public presence." },
  { title: "Public Relations", number: "03", note: "REPUTATION / VOICE", description: "We manage communication with the public and media, develop clear narratives and protect the reputation our clients work hard to build." },
  { title: "Marketing & Promotions", number: "04", note: "AUDIENCE / REACH", description: "We plan and deliver promotional activity that puts the right product, person or message in front of the right audience." },
  { title: "Digital Media", number: "05", note: "CONTENT / COMMUNITY", description: "We develop digital content and channel strategies that give brands and talent a stronger, more consistent presence online." },
  { title: "Campaign Strategy", number: "06", note: "IDEA / EXECUTION", description: "We turn objectives into joined-up campaigns, defining the message, audience, creative direction, rollout and measures of success." },
  { title: "Record Label", number: "07", note: "MUSIC / ARTIST DEVELOPMENT", description: "We support music careers through artist development, project direction, release planning and the coordination of music opportunities." },
];

export default function ManagementHomepage() {
  const business = getBusiness("management");
  if (!business) return null;
  const contactHref = `https://wa.me/${business.whatsappNumber?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello You & I Management, I would like to discuss a talent, brand or campaign opportunity.")}`;

  return (
    <main className="ym-site">
      <header className="ym-nav">
        <Link href="/business/management" className="ym-brand" aria-label="You & I Management home">
          <img src="/logos/management.svg" alt="You & I Management" />
        </Link>
        <nav className="ym-nav-links" aria-label="Main navigation">
          <a href="#ym-world">What We Do</a>
          <a href="#ym-point-of-view">Our Point of View</a>
          <a href="#ym-contact">Contact</a>
        </nav>
        <div className="ym-nav-actions">
          <a className="ym-nav-contact" href={contactHref} target="_blank" rel="noreferrer">LET'S TALK <span>↗</span></a>
          <Link className="ym-group-link" href="/">GROUP HOME <span>↗</span></Link>
        </div>
        <details className="ym-mobile-menu">
          <summary aria-label="Open navigation"><span></span><span></span></summary>
          <nav>
            <a href="#ym-world">What We Do</a>
            <a href="#ym-point-of-view">Our Point of View</a>
            <a href="#ym-contact">Contact</a>
            <Link href="/">Group Home ↗</Link>
          </nav>
        </details>
      </header>

      <section className="ym-hero" aria-label="You & I Management introduction">
        <video className="ym-hero-film" autoPlay muted loop playsInline preload="auto" aria-label="Uploaded You & I Management brand and talent film">
          <source src="/management/public%3Amanagement%3Ahero.mp4" type="video/mp4" />
        </video>
        <div className="ym-hero-veil" />
        <div className="ym-hero-topline"><span>INDEPENDENT THINKING</span><i /><span>INTENTIONAL INFLUENCE</span></div>
        <div className="ym-hero-content">
          <p className="ym-eyebrow">YOU &amp; I MANAGEMENT <span>—</span> TALENT / BRANDS / CULTURE</p>
          <h1>We move people.<br /><em>We move brands.</em></h1>
          <div className="ym-hero-bottom">
            <p>Management, representation and creative direction for people and brands shaping what comes next.</p>
            <a href="#ym-world" className="ym-discover">DISCOVER OUR WORLD <span>↘</span></a>
          </div>
        </div>
        <div className="ym-hero-index"><span>01</span><span>STRATEGY WITH PRESENCE. EXECUTION WITH PURPOSE.</span><span>PORT HARCOURT · NIGERIA</span></div>
        <a className="ym-sound-note" href="#ym-point-of-view">SCROLL TO EXPLORE <span>↓</span></a>
      </section>

      <div className="ym-marquee" aria-label="Our disciplines">
        <div>TALENT REPRESENTATION <i>✳</i> BRAND MANAGEMENT <i>✳</i> PUBLIC RELATIONS <i>✳</i> DIGITAL CULTURE <i>✳</i> CAMPAIGN STRATEGY <i>✳</i></div>
      </div>

      <section className="ym-intro" id="ym-point-of-view">
        <div className="ym-section-index"><span>01 / OUR POINT OF VIEW</span><span>THE YOU &amp; I APPROACH</span></div>
        <div className="ym-intro-layout">
          <h2>Influence is not an accident.<br /><em>It is built with intention.</em></h2>
          <div className="ym-intro-copy">
            <p className="ym-lead">The right people. A clear point of view. A story that connects.</p>
            <p>We bring talent representation, brand management, public relations and modern media into one considered practice. We help people find their position, brands define their voice and ideas move from possibility to presence.</p>
            <a href="#ym-world" className="ym-underlined-link">MEET OUR CAPABILITIES <span>↘</span></a>
          </div>
        </div>
        <div className="ym-intro-image">
          <img src={serviceImage("management", "Brand Management")} alt="Creative brand direction and management" loading="lazy" />
          <span>PEOPLE / PURPOSE / POSSIBILITY</span>
        </div>
      </section>

      <section className="ym-world" id="ym-world">
        <div className="ym-world-heading">
          <div>
            <p className="ym-red-kicker">02 / THE MANAGEMENT HOUSE</p>
            <h2>Seven disciplines.<br /><em>One clear direction.</em></h2>
          </div>
          <p>We work across talent, brands, media and music. Each discipline has a defined role — and every engagement is built around the people, goals and opportunities in front of us.</p>
        </div>
        <div className="ym-discipline-list">
          {managementServices.map((service, index) => (
            <Link href={`/business/management/services/${serviceSlug(service.title)}`} className={`ym-discipline ${index % 2 ? "ym-discipline-reverse" : ""}`} key={service.number}>
              <div className="ym-discipline-image">
                <img src={serviceImage("management", service.title)} alt={service.title} loading="lazy" />
                <span className="ym-discipline-image-index">{service.number} / 07</span>
                <span className="ym-discipline-image-mark">Y&amp;I — MANAGEMENT</span>
              </div>
              <div className="ym-discipline-copy">
                <div className="ym-discipline-meta"><span>{service.number}</span><i />{service.note}</div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <span className="ym-discipline-link">EXPLORE THIS DISCIPLINE <b>↗</b></span>
              </div>
            </Link>
          ))}
        </div>
        <div className="ym-world-endnote"><span>YOU &amp; I MANAGEMENT</span><i /><span>PEOPLE · BRANDS · CULTURE</span></div>
      </section>

      <section className="ym-manifesto">
        <div className="ym-manifesto-image">
          <img src={serviceImage("management", "Talent Management and Representation")} alt="Talent representation and creative collaboration" loading="lazy" />
          <span>THE HUMAN SIDE OF INFLUENCE</span>
        </div>
        <div className="ym-manifesto-copy">
          <p className="ym-red-kicker">03 / WHAT WE BELIEVE</p>
          <h2>Visibility gets attention.<br /><em>Meaning creates staying power.</em></h2>
          <p>We believe lasting influence is built through clarity, trust and consistency. That means understanding the person behind the talent, the purpose behind the brand and the audience behind every message.</p>
          <div className="ym-manifesto-signature"><span>YOU &amp; I MANAGEMENT</span><i /></div>
        </div>
      </section>

      <section className="ym-method">
        <div className="ym-method-heading"><p className="ym-red-kicker">04 / HOW WE WORK</p><h2>Considered at every stage.<br /><em>Committed to the outcome.</em></h2></div>
        <div className="ym-method-list">
          <article><span>01</span><div><h3>Listen closely</h3><p>We understand the ambition, the people involved and what a meaningful result should look like.</p></div></article>
          <article><span>02</span><div><h3>Define the direction</h3><p>We establish the positioning, priorities and strategy that give the work a clear point of view.</p></div></article>
          <article><span>03</span><div><h3>Make it happen</h3><p>We bring the right talent, partners and creative execution together to move the plan forward.</p></div></article>
          <article><span>04</span><div><h3>Build what lasts</h3><p>We learn from the work, strengthen what is working and keep the next opportunity in view.</p></div></article>
        </div>
      </section>

      <section className="ym-contact" id="ym-contact">
        <div className="ym-contact-top"><span>05 / START A CONVERSATION</span><span>YOU &amp; I MANAGEMENT</span></div>
        <div className="ym-contact-main"><h2>Make your<br /><em>next move</em><br />mean something.</h2><div><p>Building a brand, developing talent or shaping a campaign? Let's talk about where you want to go — and what it will take to get there.</p><a href={contactHref} target="_blank" rel="noreferrer">TALK TO OUR TEAM <span>↗</span></a></div></div>
        <div className="ym-contact-bottom"><span>PORT HARCOURT · NIGERIA</span><span>IDEAS WITH INFLUENCE.</span></div>
      </section>

      <footer className="ym-footer">
        <Link href="/" className="ym-footer-group">YOU &amp; I GROUP OF COMPANIES <span>↗</span></Link>
        <img src="/logos/management.svg" alt="You & I Management" />
        <span>© {new Date().getFullYear()} YOU &amp; I MANAGEMENT</span>
      </footer>
    </main>
  );
}
