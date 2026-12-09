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
        <div className="ym-hero-index"><span>01</span><span>STRATEGY WITH PRESENCE. EXECUTION WITH PURPOSE.</span><span>ASABA · DELTA STATE · NIGERIA</span></div>
        <a className="ym-sound-note" href="#ym-point-of-view">SCROLL TO EXPLORE <span>↓</span></a>
      </section>

      <div className="ym-marquee" aria-label="Our disciplines">
        <div>TALENT REPRESENTATION <i>✳</i> BRAND MANAGEMENT <i>✳</i> PUBLIC RELATIONS <i>✳</i> DIGITAL CULTURE <i>✳</i> CAMPAIGN STRATEGY <i>✳</i></div>
      </div>

      <section className="ym-intro" id="ym-point-of-view">
        <div className="ym-section-index"><span>01 / WHO WE ARE</span></div>
        <div className="ym-intro-layout">
          <h2>We manage people.<br /><em>We build brands.</em></h2>
          <div className="ym-intro-copy">
            <p className="ym-lead">Professional management for talent, businesses and creative work.</p>
            <p>We represent talented individuals, manage brands, handle public relations and plan marketing and media campaigns. Our work helps clients build their careers, strengthen their reputation and reach new opportunities.</p>
            <a href="#ym-world" className="ym-underlined-link">SEE OUR SERVICES <span>↘</span></a>
          </div>
        </div>
        <div className="ym-intro-image">
          <img src={serviceImage("management", "Management Overview")} alt="Creative brand direction and management" loading="lazy" />
          <span>BRAND STRATEGY &amp; DIRECTION</span>
        </div>
      </section>

      <section className="ym-world" id="ym-world">
        <div className="ym-world-heading">
          <div>
            <p className="ym-red-kicker">02 / OUR SERVICES</p>
            <h2>What we do.<br /><em>How we help.</em></h2>
          </div>
          <p>Choose a service to see exactly how we can help. We work with individuals, businesses and creative teams across seven areas.</p>
        </div>
        <div className="ym-discipline-list">
          {managementServices.map((service, index) => (
            <Link href={`/business/management/services/${serviceSlug(service.title)}`} className={`ym-discipline ${index % 2 ? "ym-discipline-reverse" : ""}`} key={service.number}>
              <div className="ym-discipline-image">
                <img src={serviceImage("management", service.title)} alt={service.title} loading="lazy" />
                
                <span className="ym-discipline-image-mark">Y&amp;I — MANAGEMENT</span>
              </div>
              <div className="ym-discipline-copy">
                <div className="ym-discipline-meta"><span>SERVICE {service.number} OF 07</span><i />{service.note}</div>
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
          <img src={serviceImage("management", "Management Philosophy")} alt="Talent representation and creative collaboration" loading="lazy" />
          <span>THE HUMAN SIDE OF INFLUENCE</span>
        </div>
        <div className="ym-manifesto-copy">
          <p className="ym-red-kicker">03 / OUR APPROACH</p>
          <h2>People come first.<br /><em>Every decision has a purpose.</em></h2>
          <p>Good management is more than promoting a name. We take time to understand each person or business, agree on clear goals and identify the right opportunities. We communicate honestly, manage the work professionally and focus on progress that matters to our clients.</p>
          <div className="ym-manifesto-signature"><span>YOU &amp; I MANAGEMENT</span><i /></div>
        </div>
      </section>

      <section className="ym-house" id="ym-house">
        <div className="ym-house-heading">
          <p className="ym-red-kicker">03 / INSIDE THE MANAGEMENT HOUSE</p>
          <h2>More than representation.<br /><em>We shape what comes next.</em></h2>
          <p>We work where talent, business and culture meet. From managing an individual's career to building a brand's public identity, from shaping campaigns to developing music and creative talent, our work goes beyond visibility.</p>
          <p>We bring strategy, relationships, creative direction and professional management together to turn potential into opportunities.</p>
        </div>
        <div className="ym-house-grid">
          <article className="ym-house-feature">
            <img src={serviceImage("management", "Talent Management and Representation")} alt="Talent and live performance management" loading="lazy" />
            <div><span>THE PEOPLE</span><h3>Talent Management &amp; Representation</h3><p>We represent and manage talent, guide career decisions, identify opportunities and build relationships that help individuals develop professionally.</p></div>
          </article>
          <article>
            <img src={serviceImage("management", "Brand Management")} alt="Brand identity and creative direction" loading="lazy" />
            <div><span>THE BRANDS</span><h3>Brand Management</h3><p>We help businesses establish a clear identity, strengthen their market position and maintain a consistent presence.</p></div>
          </article>
          <article>
            <img src={serviceImage("management", "Public Relations")} alt="Public relations and media engagement" loading="lazy" />
            <div><span>THE PUBLIC VOICE</span><h3>Public Relations</h3><p>We manage public image, media relationships, publicity and communication to help clients build credibility and protect their reputation.</p></div>
          </article>
          <article>
            <img src={serviceImage("management", "Marketing and Promotions")} alt="Marketing campaign and brand promotion" loading="lazy" />
            <div><span>THE REACH</span><h3>Marketing &amp; Promotions</h3><p>We develop promotional activities that connect brands, products and people with the audiences they need to reach.</p></div>
          </article>
          <article>
            <img src={serviceImage("management", "Digital Media")} alt="Digital media content production" loading="lazy" />
            <div><span>THE DIGITAL PRESENCE</span><h3>Digital Media</h3><p>We shape digital content and online communication to keep brands and talent visible, relevant and connected.</p></div>
          </article>
          <article>
            <img src={serviceImage("management", "Campaign Strategy")} alt="Campaign strategy and creative planning" loading="lazy" />
            <div><span>THE BIG IDEA</span><h3>Campaign Strategy</h3><p>We develop campaign concepts, creative direction and coordinated promotional plans around specific objectives.</p></div>
          </article>
          <article className="ym-house-feature ym-house-feature-last">
            <img src={serviceImage("management", "Record Label")} alt="Music recording and artist production" loading="lazy" />
            <div><span>THE SOUND OF CULTURE</span><h3>Record Label</h3><p>We support music talent and recording projects through artist development, music promotion and industry opportunities.</p></div>
          </article>
        </div>
      </section>

      <section className="ym-contact" id="ym-contact">
        <div className="ym-contact-top"><span>05 / START A CONVERSATION</span><span>YOU &amp; I MANAGEMENT</span></div>
        <div className="ym-contact-main"><h2>Make your<br /><em>next move</em><br />mean something.</h2><div><p>Building a brand, developing talent or shaping a campaign? Let's talk about where you want to go — and what it will take to get there.</p><a href={contactHref} target="_blank" rel="noreferrer">TALK TO OUR TEAM <span>↗</span></a></div></div>
        <div className="ym-contact-bottom"><span>ASABA · DELTA STATE · NIGERIA</span><span>IDEAS WITH INFLUENCE.</span></div>
      </section>

      <footer className="ym-footer">
        <Link href="/" className="ym-footer-group">YOU &amp; I GROUP OF COMPANIES <span>↗</span></Link>
        <img src="/logos/management.svg" alt="You & I Management" />
        <span>© {new Date().getFullYear()} YOU &amp; I MANAGEMENT</span>
      </footer>
    </main>
  );
}
