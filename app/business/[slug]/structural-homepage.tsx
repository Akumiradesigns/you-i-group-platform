import Link from "next/link";

type Props = {
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  whatsappNumber?: string;
};

const principles = [
  { number: "01", title: "From possibility to precision", text: "A clear brief, thoughtful planning and technical care shape every project from the first idea." },
  { number: "02", title: "Good work. Good people.", text: "The right people, a shared point of view and close collaboration make ambitious work possible." },
  { number: "03", title: "Built with intention", text: "We bring the details together so the finished work reflects the purpose behind it." }
];

export default function StructuralHomepage({ name, descriptor, summary, services, whatsappNumber }: Props) {
  const contact = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello, I would like to discuss a project with YOU & I STRUCTURAL. Please guide me on the next steps.")}`
    : "#contact";

  return (
    <main className="structural-studio" id="home">
      <header className="ss-nav">
        <Link href="/business/structural" className="ss-brand" aria-label="YOU & I Structural home">
          <span>YOU &amp; I</span><small>STRUCTURAL</small>
        </Link>
        <nav className="ss-nav-links" aria-label="Main navigation">
          <a href="#studio">Our approach</a><a href="#projects">The projects</a><a href="#expertise">Our expertise</a><a href="#contact">Contact</a>
        </nav>
        <Link href="/" className="ss-group-link">GROUP HOME <span>↗</span></Link>
        <details className="ss-mobile-menu">
          <summary aria-label="Open navigation"><span></span><span></span></summary>
          <nav><a href="#studio">Our approach</a><a href="#projects">The projects</a><a href="#expertise">Our expertise</a><a href="#contact">Contact</a><Link href="/">Group Home ↗</Link></nav>
        </details>
      </header>

      <section className="ss-hero">
        <video className="ss-hero-video" autoPlay muted loop playsInline preload="auto" poster="/structural/hero-poster.jpg" aria-label="Coastal high-rise construction and twin tower development">
          <source src="/structural/hero.mp4" type="video/mp4" />
        </video>
        <div className="ss-hero-shade" />
        <div className="ss-hero-content">
          <p className="ss-kicker">YOU &amp; I STRUCTURAL&nbsp; / &nbsp;CIVIL ENGINEERING</p>
          <div className="ss-hero-rotator" aria-label="Vision, built. Every vision starts with a foundation. Precision. Above all. From structure to signature.">
            <h1 className="ss-hero-line ss-line-one">Vision,<br /><em>built.</em></h1>
            <h1 className="ss-hero-line ss-line-two">Every vision<br />starts with a <em>foundation.</em></h1>
            <h1 className="ss-hero-line ss-line-three">Precision.<br /><em>Above all.</em></h1>
            <h1 className="ss-hero-line ss-line-four">From structure<br />to <em>signature.</em></h1>
          </div>
          <p className="ss-hero-summary">{summary}</p>
          <div className="ss-hero-actions">
            <a className="ss-button ss-button-light" href="#projects">EXPLORE THE PROJECTS <span>↘</span></a>
            <a className="ss-text-link" href={contact} target="_blank" rel="noreferrer">DISCUSS YOUR PROJECT <span>↗</span></a>
          </div>
        </div>
        <div className="ss-hero-bottom"><span>ENGINEERING&nbsp; / &nbsp;CONSTRUCTION&nbsp; / &nbsp;DEVELOPMENT</span><span>SCROLL TO EXPLORE&nbsp; ↓</span></div>
      </section>

      <section className="ss-visual-section ss-visual-model" id="studio">
        <div className="ss-visual-copy"><p className="ss-kicker">01 / THE VISION</p><h2>From structure<br />to <em>signature.</em></h2><p>Every angle. Every detail. A considered approach to the built environment.</p></div>
        <img src="/structural/towers-model.jpg" alt="Architectural 3D visualisation of two high-rise towers" />
        <span className="ss-visual-caption">ARCHITECTURAL VISUALISATION&nbsp; / &nbsp;01</span>
      </section>

      <section className="ss-visual-section ss-visual-plan">
        <div className="ss-plan-copy"><p className="ss-kicker">02 / THE DETAILS</p><h2>Every angle.<br /><em>Every detail.</em></h2><p>From the wider site arrangement to the smallest planning consideration, each part belongs to the whole.</p></div>
        <img src="/structural/site-plan.jpg" alt="Architectural site model and building layout" />
        <span className="ss-visual-caption">SITE PLANNING&nbsp; / &nbsp;SPATIAL STUDY</span>
      </section>

      <section className="ss-floorplan">
        <div className="ss-floorplan-heading"><p className="ss-kicker">03 / PLANNING WITH PURPOSE</p><h2>Clarity in every<br /><em>line.</em></h2><p>A considered plan creates the foundation for decisions that carry through the entire project.</p></div>
        <div className="ss-floorplan-image"><img src="/structural/floor-plan.jpg" alt="Detailed architectural floor plan and site drawing" /></div>
        <div className="ss-floorplan-foot"><span>ARCHITECTURAL PLAN&nbsp; / &nbsp;03</span><span>FORM&nbsp; · &nbsp;FUNCTION&nbsp; · &nbsp;CONTEXT</span></div>
      </section>

      <section className="ss-editorial" id="projects">
        <div className="ss-editorial-mark"><span>Y&amp;I</span><small>STRUCTURAL</small><span className="ss-social">◎ &nbsp;@YOUANDISTRUCTURAL</span></div>
        <div className="ss-editorial-copy"><p className="ss-kicker">04 / OUR POINT OF VIEW</p><h2>Great buildings<br />begin with <em>clarity.</em><br />They last because<br />of <em>care.</em></h2></div>
        <div className="ss-editorial-aside"><p>We believe in thoughtful planning, strong collaboration and the details that make a lasting difference.</p><a href="#expertise">OUR APPROACH <b>↗</b></a></div>
      </section>

      <section className="ss-project-feature">
        <div className="ss-project-image"><img src="/structural/towers-project.jpg" alt="Two contemporary high-rise towers in a coastal development" /></div>
        <div className="ss-project-copy"><p className="ss-kicker">05 / FEATURED DEVELOPMENT</p><h2>Two towers.<br /><em>One point of view.</em></h2><p>Ambition shaped into a clear architectural vision, with every detail considered as part of a larger whole.</p><a href={contact} target="_blank" rel="noreferrer">DISCUSS A DEVELOPMENT <b>↗</b></a></div>
      </section>

      <section className="ss-approach" id="expertise">
        <div className="ss-approach-head"><p className="ss-kicker">06 / GOOD WORK. GOOD PEOPLE.</p><h2>Built on shared<br /><em>purpose.</em></h2><p>Strong outcomes come from the right expertise, careful coordination and people who care about the work.</p></div>
        <div className="ss-approach-list">
          {principles.map((item) => <article key={item.number}><span>{item.number}</span><div><h3>{item.title}</h3><p>{item.text}</p></div><b>↗</b></article>)}
        </div>
      </section>

      <section className="ss-expertise-list">
        <div><p className="ss-kicker">07 / WHAT WE DO</p><h2>What we<br /><em>bring together.</em></h2></div>
        <div className="ss-services">
          {services.map((service, index) => <Link href={`/business/structural/services/${service.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} key={service}><span>0{index + 1}</span>{service}<b>↗</b></Link>)}
        </div>
      </section>

      <section className="ss-contact" id="contact">
        <div className="ss-contact-copy"><p className="ss-kicker">08 / BEGIN A CONVERSATION</p><h2>What would<br />you like to <em>build?</em></h2><p>Tell us about the project you have in mind. We would be glad to hear what you are planning.</p><a href={contact} target="_blank" rel="noreferrer" className="ss-button ss-button-light">DISCUSS YOUR PROJECT <span>↗</span></a></div>
        <div className="ss-contact-details"><span>YOU &amp; I STRUCTURAL</span><span>{descriptor}</span><span>ENGINEERING&nbsp; / &nbsp;CONSTRUCTION&nbsp; / &nbsp;DEVELOPMENT</span></div>
      </section>

      <footer className="ss-footer"><Link href="/" className="ss-footer-brand">YOU &amp; I <small>STRUCTURAL</small></Link><div className="ss-footer-links"><a href="#studio">Our approach</a><a href="#projects">The projects</a><a href="#expertise">Our expertise</a><a href="#contact">Contact</a><Link href="/">Group Home ↗</Link></div><span>© {new Date().getFullYear()} YOU &amp; I STRUCTURAL</span></footer>
    </main>
  );
}
