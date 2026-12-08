import Link from "next/link";

type Props = {
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  whatsappNumber?: string;
};

const stages = [
  ["01", "Discover", "We listen, assess the site and define the opportunity, priorities and practical requirements."],
  ["02", "Plan", "We develop a clear project direction, coordinate the details and establish a considered route to delivery."],
  ["03", "Deliver", "We manage the work with disciplined coordination, technical care and attention to the details that matter."],
  ["04", "Complete", "We review the finished work, resolve outstanding details and guide the project through handover."]
];

const questions = [
  ["What types of projects do you undertake?", "Our work spans civil engineering, building and construction, project management, property development and site assessment."],
  ["Can you join a project at an early stage?", "Yes. We can support early site assessment and planning, as well as project coordination, delivery and handover."],
  ["Do you work on residential and commercial projects?", "We consider residential, commercial and mixed-use developments according to the brief, site conditions and delivery requirements."],
  ["How do I discuss a project?", "Contact our team through the project consultation link. A short description of the project and its location is a useful place to begin."]
];

const images = {
  tower: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2200&q=88",
  interior: "https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1800&q=88",
  site: "https://images.unsplash.com/photo-1503387762-5925b7f3f8c8?auto=format&fit=crop&w=1800&q=88",
  detail: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1800&q=88"
};

export default function StructuralHomepage({ name, descriptor, summary, services, whatsappNumber }: Props) {
  const contact = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello, I would like to discuss a project with YOU & I STRUCTURAL. Please guide me on the next steps.")}`
    : "#contact";

  return (
    <main className="structural-studio structural-rebuild" id="home">
      <header className="sr-nav">
        <Link href="/business/structural" className="sr-brand" aria-label="YOU & I Structural home">
          <span className="sr-monogram">Y<span>&</span>I</span>
          <span className="sr-brand-rule" />
          <span className="sr-brand-name">STRUCTURAL<small>ENGINEERING · CONSTRUCTION</small></span>
        </Link>
        <nav aria-label="Main navigation" className="sr-links">
          <a href="#studio">ABOUT</a><a href="#projects">PROJECTS</a><a href="#expertise">EXPERTISE</a><a href="#approach">APPROACH</a>
        </nav>
        <a className="sr-nav-cta" href="#contact">START A PROJECT <span>↗</span></a>
        <details className="sr-menu"><summary aria-label="Open navigation"><i/><i/></summary><nav><a href="#studio">About</a><a href="#projects">Projects</a><a href="#expertise">Expertise</a><a href="#approach">Approach</a><a href="#contact">Contact</a><Link href="/">Group Home</Link></nav></details>
      </header>

      <section className="sr-hero">
        <div className="sr-hero-video" aria-hidden="true">
          <video className="sr-video-backdrop" autoPlay muted loop playsInline preload="metadata">
            <source src="/structural/hero.mp4" type="video/mp4" />
          </video>
          <video className="sr-video-main" autoPlay muted loop playsInline preload="metadata">
            <source src="/structural/hero.mp4" type="video/mp4" />
          </video>
        </div>
        <div className="sr-hero-overlay" />
        <div className="sr-hero-copy">
          <p className="sr-eyebrow">YOU &amp; I STRUCTURAL <span>—</span> ENGINEERING · CONSTRUCTION · DEVELOPMENT</p>
          <h1>Built with<br/><em>purpose.</em></h1>
          <p className="sr-hero-intro">Civil engineering, construction and property development shaped by precision, disciplined execution and an uncompromising standard of finish.</p>
          <div className="sr-hero-actions"><a href="#projects" className="sr-button sr-button-solid">DISCOVER OUR EXPERTISE <span>↗</span></a><a href="#contact" className="sr-play-link"><span>↗</span> DISCUSS A PROJECT</a></div>
        </div>
        <div className="sr-hero-meta"><span>ENGINEERING / DEVELOPMENT / DELIVERY</span><span>01 — 04 <i/></span></div>
      </section>

      <section className="sr-intro" id="studio">
        <div className="sr-intro-label"><span>01 / THE STUDIO</span><span>THOUGHTFUL BY DESIGN</span></div>
        <div className="sr-intro-main"><p className="sr-overline">ENGINEERING WITH PURPOSE</p><h2>Every great structure<br/>begins with <em>a clear vision.</em></h2></div>
        <div className="sr-intro-aside"><p>At You &amp; I Structural, we believe exceptional construction begins long before the first foundation is laid. It begins with careful planning, sound engineering principles and a clear understanding of what every project is intended to achieve. Our approach brings together civil engineering, building and construction, project management and property development to guide projects from initial assessment through planning and execution to completion. With a commitment to structural integrity, safety, quality and precision, we focus on creating developments that are thoughtfully conceived, professionally executed and built to stand the test of time.</p><a href="#approach">OUR APPROACH <span>↗</span></a></div>
      </section>

      <section className="sr-feature" id="projects">
        <div className="sr-feature-image"><img src={images.tower} alt="Contemporary high-rise architecture viewed from below" /></div>
        <div className="sr-feature-copy"><p className="sr-overline">02 / PROJECT PERSPECTIVE</p><h2>Ambition,<br/><em>made tangible.</em></h2><p>From the first reading of a site to the final details of delivery, every decision contributes to the strength of the whole.</p><a href={contact} target="_blank" rel="noreferrer">TALK TO OUR TEAM <span>↗</span></a><small>01 — BUILT ENVIRONMENTS</small></div>
      </section>

      <section className="sr-image-strip" aria-label="Architecture and construction imagery">
        <div><img src={images.interior} alt="Minimal contemporary architectural building" /><span>01 / FORM &amp; SPACE</span></div>
        <div><img src={images.site} alt="Architectural construction and structural planning" /><span>02 / SITE &amp; STRUCTURE</span></div>
        <div><img src={images.detail} alt="Contemporary architectural detail" /><span>03 / MATERIAL &amp; DETAIL</span></div>
      </section>

      <section className="sr-approach" id="approach">
        <div className="sr-approach-heading"><p className="sr-overline">03 / HOW WE WORK</p><h2>Considered at<br/>every <em>stage.</em></h2><p>Clear communication. Careful coordination. A steady focus on the outcome.</p></div>
        <div className="sr-stages">{stages.map(([number, title, description]) => <article key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div><b>↗</b></article>)}</div>
      </section>

      <section className="sr-expertise" id="expertise">
        <div className="sr-expertise-heading">
          <p className="sr-overline">04 / OUR EXPERTISE</p>
          <h2>Expertise<br/><em>with purpose.</em></h2>
          <p>Technical excellence begins with understanding the brief, the site and the outcome a project needs to achieve. We bring our core capabilities together to support clients from early assessment and planning through construction, coordination and development.</p>
          <p className="sr-expertise-note">Five connected service areas. One considered approach to delivery.</p>
        </div>
        <div className="sr-services">
          {services.map((service, index) => {
            const displayName = service === "Building and Construction" ? "Building & Construction" : service === "Site Assessment and Consultation" ? "Site Assessment & Consultation" : service;
            const descriptions: Record<string, string> = {
              "Civil Engineering": "We bring engineering principles and practical site understanding to the planning and design of civil works, with attention to functionality, safety and long-term performance.",
              "Building and Construction": "We coordinate construction activities, resources and workmanship around a clear project brief, with a focus on quality, safety and careful execution from groundwork to completion.",
              "Project Management": "We help keep scope, schedules, budgets, consultants and contractors aligned, providing structured coordination and clear oversight throughout the project lifecycle.",
              "Property Development": "We support the process of shaping property opportunities into viable developments, connecting site considerations, planning, project coordination and delivery objectives.",
              "Site Assessment and Consultation": "We review site conditions, constraints and project requirements to help establish practical next steps and a sound basis for planning, design and investment decisions."
            };
            return <Link className="sr-service-detail" href={`/business/structural/services/${service.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} key={service}>
              <span className="sr-service-index">0{index + 1} / 05</span>
              <span className="sr-service-content"><strong>{displayName}</strong><span>{descriptions[service] ?? "Professional support shaped around the requirements and intended outcomes of your project."}</span><em>EXPLORE SERVICE <b>↗</b></em></span>
              <b className="sr-service-arrow">↗</b>
            </Link>;
          })}
        </div>
      </section>

      <section className="sr-quote">
        <p className="sr-overline">THE STANDARD WE SET</p>
        <blockquote>“The quality of a project is found in the thought behind every decision.”</blockquote>
        <span>YOU &amp; I STRUCTURAL</span>
      </section>

      <section className="sr-faq">
        <div><p className="sr-overline">05 / GOOD TO KNOW</p><h2>Before we<br/><em>get started.</em></h2><p>Some useful answers to help you take the next step.</p></div>
        <div className="sr-faq-list">{questions.map(([question, answer], index) => <details key={question}><summary><span>0{index + 1}</span>{question}<b>+</b></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="sr-contact" id="contact">
        <div className="sr-contact-image" />
        <div className="sr-contact-content"><p className="sr-overline">06 / YOUR NEXT PROJECT</p><h2>Let's make<br/><em>something matter.</em></h2><p>Have a site, a brief or an idea taking shape? Start a conversation with our team.</p><a className="sr-button sr-button-light" href={contact} target="_blank" rel="noreferrer">DISCUSS YOUR PROJECT <span>↗</span></a></div>
        <div className="sr-contact-foot"><span>YOU &amp; I STRUCTURAL</span><span>{descriptor}</span><span>ENGINEERING · CONSTRUCTION · DEVELOPMENT</span></div>
      </section>

      <footer className="sr-footer"><Link href="/" className="sr-footer-logo">YOU <i>&amp;</i> I <small>STRUCTURAL</small></Link><div><a href="#studio">ABOUT</a><a href="#projects">PROJECTS</a><a href="#expertise">EXPERTISE</a><a href="#contact">CONTACT</a><Link href="/">GROUP HOME ↗</Link></div><span>© {new Date().getFullYear()} YOU &amp; I STRUCTURAL</span></footer>
    </main>
  );
}
