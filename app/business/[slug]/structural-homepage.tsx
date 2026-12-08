import Link from "next/link";
import { serviceImage } from "@/lib/service-images";
import { serviceSlug } from "@/lib/service-content";

type Props = {
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  whatsappNumber?: string;
};

const principles = [
  { number: "01", title: "Understand the brief", text: "We begin by listening carefully, clarifying the project objectives and understanding the priorities that will shape the work." },
  { number: "02", title: "Assess the site", text: "We consider the site, its conditions and constraints before recommending the right direction for the next stage." },
  { number: "03", title: "Plan with precision", text: "We bring the scope, technical considerations, people and programme into a clear project plan." },
  { number: "04", title: "Coordinate delivery", text: "We keep communication, coordination, quality and the agreed project objectives in view as work progresses." }
];

const questions = [
  { q: "What types of projects do you handle?", a: "Our services cover civil engineering, building and construction, project management, property development, and site assessment and consultation." },
  { q: "Can you assess a site before construction begins?", a: "Yes. Contact our team with the site location and project brief so we can discuss the appropriate assessment and next steps." },
  { q: "Can you manage an entire construction project?", a: "We provide project management support. The scope, responsibilities and delivery requirements are discussed and agreed for each project." },
  { q: "How do I begin a project discussion?", a: "Use the project consultation link below to contact our team on WhatsApp. Share your project type, location and current stage." }
];

export default function StructuralHomepage({ name, descriptor, summary, services, whatsappNumber }: Props) {
  const contact = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello, I would like to discuss a project with YOU & I STRUCTURAL. Please guide me on the next steps.")}`
    : "#contact";

  const heroPoster = serviceImage("structural", "Building and Construction");
  const engineeringImage = serviceImage("structural", "Civil Engineering");
  const developmentImage = serviceImage("structural", "Property Development");
  const managementImage = serviceImage("structural", "Project Management");

  return (
    <main className="structural-studio">
      <div className="ss-topline">
        <span>YOU &amp; I GROUP OF COMPANIES</span>
        <span>ENGINEERING&nbsp; / &nbsp;CONSTRUCTION&nbsp; / &nbsp;DEVELOPMENT</span>
      </div>

      <header className="ss-nav">
        <Link href="/business/structural" className="ss-brand" aria-label="YOU & I Structural home">
          <span>YOU <i>&amp;</i> I</span>
          <small>STRUCTURAL <b>—</b> CIVIL ENGINEERING</small>
        </Link>
        <nav className="ss-nav-links" aria-label="Main navigation">
          <a href="#home">Home</a>
          <Link href="/business/structural/about">Studio</Link>
          <a href="#expertise">Expertise</a>
          <a href="#approach">Approach</a>
          <a href="#contact">Contact</a>
        </nav>
        <Link href="/" className="ss-group-link">GROUP HOME <span>↗</span></Link>
        <details className="ss-mobile-menu">
          <summary aria-label="Open navigation"><span></span><span></span></summary>
          <nav>
            <a href="#home">Home</a>
            <Link href="/business/structural/about">Studio</Link>
            <a href="#expertise">Expertise</a>
            <a href="#approach">Approach</a>
            <a href="#contact">Contact</a>
            <Link href="/">Group Home ↗</Link>
          </nav>
        </details>
      </header>

      <section className="ss-hero" id="home">
        <video className="ss-hero-video" autoPlay muted loop playsInline preload="metadata" poster={heroPoster} aria-label="Cinematic footage of a high-rise building under construction">
          <source src="https://www.pexels.com/download/video/30291147/" type="video/mp4" />
        </video>
        <div className="ss-hero-shade"></div>
        <div className="ss-hero-content">
          <p className="ss-kicker">YOU &amp; I STRUCTURAL&nbsp; / &nbsp;EST. 2022</p>
          <h1>Vision,<br /><em>built.</em></h1>
          <p className="ss-hero-summary">{summary}</p>
          <div className="ss-hero-actions">
            <a className="ss-button ss-button-light" href="#expertise">EXPLORE OUR EXPERTISE <span>↘</span></a>
            <a className="ss-text-link" href={contact} target="_blank" rel="noreferrer">START A PROJECT <span>↗</span></a>
          </div>
        </div>
        <div className="ss-hero-bottom">
          <span>ENGINEERING AMBITION INTO REALITY</span>
          <span>SCROLL TO EXPLORE&nbsp; ↓</span>
          <span>01 / 06</span>
        </div>
      </section>

      <section className="ss-intro">
        <div className="ss-section-index">01&nbsp; / &nbsp;THE STUDIO</div>
        <div className="ss-intro-main">
          <h2>Every vision starts<br />with a <em>foundation.</em></h2>
          <div className="ss-intro-copy">
            <p>Strong projects are shaped long before the first structure rises. They begin with clear thinking, a proper understanding of the site and decisions grounded in technical knowledge.</p>
            <p>At YOU &amp; I STRUCTURAL, we bring engineering, construction and project coordination together to help move ideas from possibility to practical delivery.</p>
            <Link href="/business/structural/about" className="ss-underlined-link">GET TO KNOW THE STUDIO <span>↗</span></Link>
          </div>
        </div>
        <div className="ss-intro-strip">
          <span>{descriptor}</span>
          <span>THOUGHTFUL PLANNING&nbsp; · &nbsp;TECHNICAL CLARITY&nbsp; · &nbsp;PURPOSEFUL DELIVERY</span>
        </div>
      </section>

      <section className="ss-precision">
        <div className="ss-precision-copy">
          <p className="ss-kicker">02 / ENGINEERING THINKING</p>
          <h2>Precision.<br /><em>At every level.</em></h2>
          <p>From the first technical consideration to the details that shape execution, our work is guided by careful planning and an understanding of how each decision affects the whole project.</p>
          <a href="#expertise" className="ss-underlined-link">EXPLORE OUR CAPABILITIES <span>↗</span></a>
        </div>
        <div className="ss-model-visual" role="img" aria-label="Architectural wireframe illustration of two high-rise buildings">
          <div className="ss-model-label">STRUCTURAL STUDY&nbsp; / &nbsp;01</div>
          <svg viewBox="0 0 760 560" aria-hidden="true">
            <defs><linearGradient id="ssTower" x1="0" x2="1"><stop offset="0" stopColor="#738b8a" stopOpacity=".18"/><stop offset=".5" stopColor="#b9d1c8" stopOpacity=".58"/><stop offset="1" stopColor="#6d8988" stopOpacity=".12"/></linearGradient></defs>
            <path d="M60 470 L375 520 L705 445 L390 390 Z" fill="none" stroke="#52716f" strokeWidth="1" opacity=".55"/>
            <path d="M95 450 L95 190 L230 160 L230 475 M95 190 L230 225 M230 160 L365 192 L365 475 M230 225 L365 258" fill="url(#ssTower)" stroke="#c3d4cc" strokeWidth="1.2"/>
            {Array.from({length:13},(_,i)=><path key={"a"+i} d={`M95 ${210+i*19} L230 ${240+i*19} L365 ${273+i*19}`} stroke="#b5c9c0" strokeWidth=".8" opacity=".72"/>)}
            {Array.from({length:9},(_,i)=><path key={"b"+i} d={`M${110+i*14} ${187-i*3} L${110+i*14} ${454+i*2}`} stroke="#8ba49b" strokeWidth=".7" opacity=".8"/>)}
            <path d="M405 470 L405 105 L555 72 L555 430 M405 105 L555 145 M555 72 L690 103 L690 435 M555 145 L690 180" fill="url(#ssTower)" stroke="#d4dfd7" strokeWidth="1.2"/>
            {Array.from({length:17},(_,i)=><path key={"c"+i} d={`M405 ${126+i*19} L555 ${166+i*19} L690 ${201+i*16}`} stroke="#c5d4cc" strokeWidth=".8" opacity=".75"/>)}
            {Array.from({length:10},(_,i)=><path key={"d"+i} d={`M${420+i*14} ${102-i*3} L${420+i*14} ${465+i*2}`} stroke="#8fa69d" strokeWidth=".7" opacity=".8"/>)}
            <path d="M60 470 L95 450 M230 475 L405 470 M365 475 L555 430 M555 430 L705 445" fill="none" stroke="#8ca69b" strokeWidth="1"/>
            <path d="M95 190 L95 130 L160 110 L230 125 L230 160 M405 105 L405 55 L480 35 L555 48 L555 72" fill="none" stroke="#c7b18d" strokeWidth="1.4" opacity=".8"/>
          </svg>
          <div className="ss-model-caption"><span>FORM / STRUCTURE / CONTEXT</span><span>ENGINEERING VISUALISATION</span></div>
        </div>
      </section>

      <section className="ss-plan">
        <div className="ss-plan-head">
          <p className="ss-kicker">03 / FROM STRUCTURE TO SITE</p>
          <h2>Every angle.<br /><em>Every detail.</em></h2>
          <p>Good development considers more than a building. It considers the site, the relationships between spaces and the practical details that allow a project to work as a whole.</p>
        </div>
        <div className="ss-plan-drawing" role="img" aria-label="Illustrated architectural site plan with building footprints and access routes">
          <div className="ss-plan-title"><span>CONCEPT SITE PLAN</span><span>DRAWING 03 — A</span></div>
          <svg viewBox="0 0 1100 520" aria-hidden="true">
            <rect x="25" y="25" width="1050" height="470" fill="none" stroke="#9b978c" strokeWidth="1.2"/>
            <path d="M25 100 H1075 M25 410 H1075 M175 25 V495 M925 25 V495" stroke="#c3bba9" strokeDasharray="5 6" fill="none"/>
            <path d="M65 130 L300 130 L300 350 L65 350 Z M365 90 L700 90 L700 375 L365 375 Z M760 130 L900 130 L900 350 L760 350 Z" fill="#e8e1d3" stroke="#6d7772" strokeWidth="2"/>
            <path d="M85 150 H280 V330 H85 Z M385 110 H680 V355 H385 Z M780 150 H880 V330 H780 Z" fill="none" stroke="#a39a88" strokeWidth="1.4"/>
            <path d="M65 240 H300 M175 130 V350 M365 230 H700 M530 90 V375 M760 240 H900 M830 130 V350" stroke="#a39a88" strokeWidth="1"/>
            <path d="M25 385 C200 385 230 390 300 385 S500 390 700 385 S920 385 1075 385" stroke="#8b9c91" strokeWidth="16" fill="none" opacity=".35"/>
            <path d="M25 385 C200 385 230 390 300 385 S500 390 700 385 S920 385 1075 385" stroke="#8b9c91" strokeWidth="1.2" strokeDasharray="8 6" fill="none"/>
            <g fill="#a6b19e" opacity=".85">{Array.from({length:22},(_,i)=><circle key={i} cx={55+(i*47)%1000} cy={55+(i*83)%410} r={i%3===0?9:5}/>)}</g>
            <g stroke="#8c958b" fill="none" strokeWidth="1.2"><path d="M45 455 H1055 M45 448 V462 M1055 448 V462"/><path d="M1000 55 L1040 55 L1040 95 M1020 75 L1040 55 L1060 75"/></g>
            <g fill="#656b64" fontSize="12" letterSpacing="2"><text x="80" y="115">ZONE A</text><text x="385" y="75">ZONE B / MAIN DEVELOPMENT</text><text x="780" y="115">ZONE C</text><text x="70" y="480">ACCESS / SITE BOUNDARY</text></g>
          </svg>
          <div className="ss-plan-foot"><span>ILLUSTRATIVE ARCHITECTURAL STUDY</span><span>PLANNING&nbsp; / &nbsp;LAYOUT&nbsp; / &nbsp;CONTEXT</span></div>
        </div>
      </section>

      <section className="ss-expertise" id="expertise">
        <div className="ss-expertise-heading">
          <div><p className="ss-kicker">04 / WHAT WE DO</p><h2>Disciplines that<br /><em>move projects forward.</em></h2></div>
          <p>Explore the areas where our team can support your project—from early site considerations through planning, coordination and delivery.</p>
        </div>
        <div className="ss-service-list">
          {services.map((service, index) => (
            <Link href={`/business/structural/services/${serviceSlug(service)}`} className="ss-service-row" key={service}>
              <span className="ss-service-number">0{index + 1}</span>
              <span className="ss-service-name">{service}</span>
              <span className="ss-service-image"><img src={serviceImage("structural", service)} alt="" loading="lazy" /></span>
              <span className="ss-service-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="ss-statement">
        <div className="ss-statement-mark">Y&amp;I / STRUCTURAL</div>
        <div className="ss-statement-main">
          <p className="ss-kicker">05 / THE STRUCTURAL PERSPECTIVE</p>
          <h2>Great buildings<br />begin with <em>clarity.</em><br />They last because<br />of <em>care.</em></h2>
        </div>
        <div className="ss-statement-side"><p>Our work is shaped by the decisions behind the visible result: the questions asked, the site understood, the plan considered and the details carried through.</p><Link href="/business/structural/about">MORE ABOUT OUR STUDIO <span>↗</span></Link></div>
      </section>

      <section className="ss-capabilities">
        <div className="ss-capability-visual">
          <img src={engineeringImage} alt="Civil engineering and built environment" loading="lazy" />
          <span>STRUCTURAL / ENGINEERING</span>
        </div>
        <div className="ss-capability-copy">
          <p className="ss-kicker">06 / A CONSIDERED APPROACH</p>
          <h2>From possibility<br /><em>to precision.</em></h2>
          <p>Every project has its own conditions, priorities and challenges. We focus on understanding those details early, setting a clear direction and keeping the work aligned with the agreed brief.</p>
          <div className="ss-capability-points">
            <span>Technical understanding</span><span>Clear project coordination</span><span>Quality and safety awareness</span><span>Purposeful development</span>
          </div>
          <Link href="/business/structural/about" className="ss-underlined-link">OUR STORY &amp; PRINCIPLES <span>↗</span></Link>
        </div>
      </section>

      <section className="ss-process" id="approach">
        <div className="ss-process-heading"><p className="ss-kicker">07 / HOW WE WORK</p><h2>A clear way<br /><em>forward.</em></h2></div>
        <div className="ss-process-list">
          {principles.map((item) => <article key={item.number}><span>{item.number}</span><div><h3>{item.title}</h3><p>{item.text}</p></div><b>↗</b></article>)}
        </div>
      </section>

      <section className="ss-faq">
        <div className="ss-faq-heading"><p className="ss-kicker">08 / GOOD TO KNOW</p><h2>A few good<br /><em>questions.</em></h2><p>Some useful starting points before we discuss your project.</p></div>
        <div className="ss-faq-list">
          {questions.map((item, index) => <details key={item.q}><summary><span>0{index + 1}</span>{item.q}<b>+</b></summary><p>{item.a}</p></details>)}
        </div>
      </section>

      <section className="ss-contact" id="contact">
        <div className="ss-contact-backdrop" style={{ backgroundImage: `linear-gradient(90deg,rgba(4,17,19,.96),rgba(4,17,19,.6)),url(${developmentImage})` }}></div>
        <div className="ss-contact-content">
          <p className="ss-kicker">HAVE A PROJECT IN MIND?</p>
          <h2>Good work.<br /><em>A clear way forward.</em></h2>
          <p>Tell us what you are planning, where you are in the process and what you need to achieve. Let’s begin with a conversation.</p>
          <a href={contact} target="_blank" rel="noreferrer" className="ss-button ss-button-accent">DISCUSS YOUR PROJECT <span>↗</span></a>
        </div>
        <div className="ss-contact-side"><span>YOU &amp; I STRUCTURAL</span><span>ENGINEERING / CONSTRUCTION / DEVELOPMENT</span></div>
      </section>

      <footer className="ss-footer">
        <Link href="/" className="ss-footer-group">YOU &amp; I GROUP OF COMPANIES <span>↗</span></Link>
        <div className="ss-footer-brand">YOU <i>&amp;</i> I<br /><small>STRUCTURAL</small></div>
        <div className="ss-footer-links"><Link href="/business/structural/about">Studio</Link><a href="#expertise">Expertise</a><Link href="/business/structural/impact">Our Impact</Link><a href="#contact">Contact</a></div>
        <span className="ss-footer-copy">© {new Date().getFullYear()} YOU &amp; I STRUCTURAL. ALL RIGHTS RESERVED.</span>
      </footer>
    </main>
  );
}
