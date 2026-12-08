import Link from "next/link";

type Props = {
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  whatsappNumber?: string;
};

const steps = [
  { number: "01", title: "Understand", text: "We begin by listening, studying the site and understanding what the project needs to become." },
  { number: "02", title: "Design", text: "We shape the brief into a clear, considered plan that brings purpose, form and function together." },
  { number: "03", title: "Build", text: "The design moves into delivery through coordinated expertise, careful execution and attention to detail." },
  { number: "04", title: "Hand over", text: "We review the finished work, resolve the details and hand over a result ready for its next chapter." }
];

const questions = [
  ["What types of projects do you take on?", "We work across civil engineering, building and construction, project management, property development and site assessment."],
  ["Can you support a project from the early planning stage?", "Yes. We can become involved from initial site assessment and planning through design coordination, delivery and handover."],
  ["How do I discuss a project with the team?", "Use the project consultation link to contact our team on WhatsApp. Share a short description of the project and its location to begin."],
  ["Do you work on residential and commercial developments?", "We consider residential, commercial and mixed-use projects based on their scope, site conditions and delivery requirements."]
];

const projectImage = "https://img.youtube.com/vi/8zXZPJk8mlA/maxresdefault.jpg";

function TowerStudy() {
  return <svg viewBox="0 0 1200 720" role="img" aria-label="Architectural massing study of two coastal residential towers" className="ss-drawing-svg">
    <defs>
      <linearGradient id="towerFront" x1="0" x2="1"><stop stopColor="#d6c8b4"/><stop offset="1" stopColor="#a99a86"/></linearGradient>
      <linearGradient id="towerSide" x1="0" x2="1"><stop stopColor="#8f918b"/><stop offset="1" stopColor="#6f7775"/></linearGradient>
      <linearGradient id="towerTop" x1="0" x2="1"><stop stopColor="#eee3d1"/><stop offset="1" stopColor="#c7b9a5"/></linearGradient>
      <filter id="towerShadow" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <g opacity=".25" stroke="#8e8b80" strokeWidth="1"><path d="M80 590H1120M160 540H1080M220 490H1030M280 440H980M340 390H930M400 340H880M460 290H830M520 240H780"/><path d="M180 130V610M330 110V610M480 90V610M630 70V610M780 90V610M930 110V610"/></g>
    <ellipse cx="630" cy="610" rx="440" ry="44" fill="#9b8e7d" opacity=".22" filter="url(#towerShadow)"/>
    <path d="M180 565L590 430L1025 565L610 690Z" fill="#d4c8b6" stroke="#9d9587" strokeWidth="2"/>
    <path d="M180 565L610 690V660L180 536Z" fill="#b6aa99" opacity=".65"/>
    <path d="M610 690L1025 565V536L610 660Z" fill="#a69b8d" opacity=".7"/>
    <g transform="translate(330 130)">
      <path d="M0 110L120 60L280 110L160 160Z" fill="url(#towerTop)" stroke="#777e79" strokeWidth="2"/>
      <path d="M0 110L160 160V500L0 450Z" fill="url(#towerFront)" stroke="#777e79" strokeWidth="2"/>
      <path d="M160 160L280 110V450L160 500Z" fill="url(#towerSide)" stroke="#626e6b" strokeWidth="2"/>
      {Array.from({length:19},(_,i)=><g key={i} stroke="#f2e7d6" strokeWidth="3" opacity=".9"><path d={`M0 ${130+i*17}L160 ${180+i*17}L280 ${130+i*17}`}/><path d={`M0 ${130+i*17}L0 ${143+i*17}`}/></g>)}
      <path d="M28 122L28 458M58 132L58 467M91 142L91 477M123 152L123 487" stroke="#77817c" strokeWidth="3" opacity=".65"/>
    </g>
    <g transform="translate(660 190) scale(.88)">
      <path d="M0 110L120 60L280 110L160 160Z" fill="url(#towerTop)" stroke="#777e79" strokeWidth="2"/>
      <path d="M0 110L160 160V500L0 450Z" fill="url(#towerFront)" stroke="#777e79" strokeWidth="2"/>
      <path d="M160 160L280 110V450L160 500Z" fill="url(#towerSide)" stroke="#626e6b" strokeWidth="2"/>
      {Array.from({length:19},(_,i)=><g key={i} stroke="#f2e7d6" strokeWidth="3" opacity=".9"><path d={`M0 ${130+i*17}L160 ${180+i*17}L280 ${130+i*17}`}/></g>)}
      <path d="M28 122L28 458M58 132L58 467M91 142L91 477M123 152L123 487" stroke="#77817c" strokeWidth="3" opacity=".65"/>
    </g>
    <g stroke="#6f7976" strokeWidth="3" fill="none"><path d="M450 225V65H610V225M790 275V100H925V275"/><path d="M450 65L420 90M610 65L640 90M790 100L760 125M925 100L955 125"/></g>
    <g fill="#7d8179" fontFamily="Arial,sans-serif" fontSize="15" letterSpacing="3"><text x="75" y="80">MASSING STUDY / TWIN TOWER DEVELOPMENT</text><text x="75" y="655">01 — ARCHITECTURAL FORM</text><text x="920" y="655">YOU &amp; I STRUCTURAL</text></g>
  </svg>;
}

function FloorPlan() {
  return <svg viewBox="0 0 1400 760" role="img" aria-label="Detailed architectural floor plan drawing" className="ss-drawing-svg">
    <rect x="20" y="20" width="1360" height="720" rx="2" fill="#eee4d5" stroke="#b8aa98" strokeWidth="2"/>
    <g stroke="#8c8a7f" fill="none" strokeWidth="2">
      <rect x="90" y="95" width="1210" height="550"/>
      <rect x="130" y="130" width="1130" height="480" strokeWidth="7"/>
      <path d="M130 315H1260M130 455H1260M430 130V610M700 130V610M965 130V610"/>
      <path d="M430 315H700M700 455H965M965 315H1260"/>
      <path d="M220 130V220H350V130M220 315V385H350V315M520 130V220H630V130M790 130V230H900V130M1050 130V220H1180V130"/>
      <path d="M220 455V550H350V455M520 455V555H630V455M790 455V555H900V455M1050 455V550H1180V455"/>
      <path d="M130 265H220M350 265H430M430 265H520M630 265H700M700 390H790M900 390H965M965 390H1050M1180 390H1260"/>
      <path d="M250 130V315M550 130V315M830 130V315M1100 130V315M250 455V610M550 455V610M830 455V610M1100 455V610" strokeWidth="1.2" strokeDasharray="5 5"/>
      <path d="M130 80V110M430 80V110M700 80V110M965 80V110M1260 80V110M130 675V705M430 675V705M700 675V705M965 675V705M1260 675V705" strokeWidth="1"/>
      <path d="M130 80H1260M130 675H1260M60 130H90M60 315H90M60 455H90M60 610H90M1310 130H1340M1310 315H1340M1310 455H1340M1310 610H1340" strokeWidth="1"/>
      <path d="M165 170h40m-40 0v40m1060-40h-40m40 0v40M165 570h40m-40 0v-40m1060 40h-40m40 0v-40" strokeWidth="1.5"/>
    </g>
    <g fill="#8b8174" fontFamily="Arial,sans-serif" fontSize="14" letterSpacing="2"><text x="170" y="185">LIVING</text><text x="470" y="185">DINING</text><text x="740" y="185">BEDROOM 01</text><text x="1000" y="185">BEDROOM 02</text><text x="170" y="500">TERRACE</text><text x="470" y="500">KITCHEN</text><text x="740" y="500">STUDY</text><text x="1000" y="500">SERVICE</text><text x="90" y="55">LEVEL 04 / TYPICAL RESIDENTIAL FLOOR PLAN</text><text x="1080" y="720">DRAWING NO. YI-04</text></g>
    <g stroke="#9a8c7b" strokeWidth="1" fill="none"><path d="M130 55H1260M130 715H1260M45 130V610M1355 130V610"/></g>
  </svg>;
}

export default function StructuralHomepage({ name, descriptor, summary, services, whatsappNumber }: Props) {
  const contact = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello, I would like to discuss a project with YOU & I STRUCTURAL. Please guide me on the next steps.")}`
    : "#contact";

  return (
    <main className="structural-studio" id="home">
      <header className="ss-nav">
        <Link href="/business/structural" className="ss-brand" aria-label="YOU & I Structural home"><span>YOU &amp; I</span><small>STRUCTURAL</small></Link>
        <nav className="ss-nav-links" aria-label="Main navigation">
          <a href="#work">Our work</a><a href="#expertise">Expertise</a><a href="#project">The project</a><a href="#process">Our process</a>
        </nav>
        <Link href="/" className="ss-group-link">GROUP HOME <span>↗</span></Link>
        <details className="ss-mobile-menu"><summary aria-label="Open navigation"><span></span><span></span></summary><nav><a href="#work">Our work</a><a href="#expertise">Expertise</a><a href="#project">The project</a><a href="#process">Our process</a><a href="#contact">Contact</a><Link href="/">Group Home ↗</Link></nav></details>
      </header>

      <section className="ss-hero">
        <div className="ss-hero-media" aria-hidden="true">
          <iframe title="Cinematic twin-tower coastal development video" src="https://www.youtube-nocookie.com/embed/8zXZPJk8mlA?autoplay=1&mute=1&controls=0&loop=1&playlist=8zXZPJk8mlA&playsinline=1&modestbranding=1&rel=0&vq=hd2160&iv_load_policy=3&disablekb=1" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
        <div className="ss-hero-shade" />
        <div className="ss-hero-content">
          <p className="ss-kicker">YOU &amp; I STRUCTURAL&nbsp; / &nbsp;ENGINEERING &amp; DEVELOPMENT</p>
          <div className="ss-hero-rotator" aria-label="Vision, built. Every vision starts with a foundation. Precision. Above all.">
            <h1 className="ss-hero-line ss-line-one">Vision,<br /><em>built.</em></h1>
            <h1 className="ss-hero-line ss-line-two">Every vision<br />starts with a <em>foundation.</em></h1>
            <h1 className="ss-hero-line ss-line-three">Precision.<br /><em>Above all.</em></h1>
            <h1 className="ss-hero-line ss-line-four">From structure<br />to <em>signature.</em></h1>
          </div>
          <p className="ss-hero-summary">{summary}</p>
          <div className="ss-hero-actions"><a className="ss-button ss-button-light" href="#project">EXPLORE THE PROJECT <span>↘</span></a><a className="ss-text-link" href={contact} target="_blank" rel="noreferrer">DISCUSS YOUR PROJECT <span>↗</span></a></div>
        </div>
        <div className="ss-hero-bottom"><span>ENGINEERING&nbsp; / &nbsp;CONSTRUCTION&nbsp; / &nbsp;DEVELOPMENT</span><span>SCROLL TO EXPLORE&nbsp; ↓</span></div>
      </section>

      <section className="ss-study-section" id="work">
        <div className="ss-study-heading"><p className="ss-kicker">01 / THE VISION</p><h2>Form takes shape.<br /><em>Purpose follows.</em></h2><p>Every project begins with a clear idea. We bring the site, the structure and the wider vision into one considered whole.</p></div>
        <div className="ss-study-art"><TowerStudy /></div>
        <div className="ss-section-foot"><span>ARCHITECTURAL MASSING STUDY&nbsp; / &nbsp;01</span><span>FORM&nbsp; · &nbsp;FUNCTION&nbsp; · &nbsp;CONTEXT</span></div>
      </section>

      <section className="ss-plan-section">
        <div className="ss-plan-heading"><p className="ss-kicker">02 / THE DETAILS</p><h2>Clarity in every<br /><em>line.</em></h2><p>From the wider site arrangement to the smallest planning consideration, each part belongs to the whole.</p></div>
        <div className="ss-plan-art"><FloorPlan /></div>
        <div className="ss-section-foot"><span>ARCHITECTURAL PLAN&nbsp; / &nbsp;02</span><span>PLANNING WITH PURPOSE</span></div>
      </section>

      <section className="ss-editorial">
        <div className="ss-editorial-mark"><span>Y&amp;I</span><small>STRUCTURAL</small><span className="ss-social">ENGINEERING / DEVELOPMENT</span></div>
        <div className="ss-editorial-copy"><p className="ss-kicker">03 / OUR POINT OF VIEW</p><h2>Great buildings<br />begin with <em>clarity.</em><br />They last because<br />of <em>care.</em></h2></div>
        <div className="ss-editorial-aside"><p>We believe the strongest projects bring thoughtful planning and considered design together with the people and expertise needed to deliver them.</p><a href="#process">HOW WE WORK <b>↗</b></a></div>
      </section>

      <section className="ss-project-feature" id="project">
        <div className="ss-project-image"><img src={projectImage} alt="Cinematic twin-tower development with a coastal setting" loading="lazy" /></div>
        <div className="ss-project-copy"><p className="ss-kicker">04 / THE PROJECT</p><h2>Two towers.<br /><em>One point of view.</em></h2><p>A single architectural vision, shaped through proportion, setting and detail. A development conceived as one connected whole.</p><a href={contact} target="_blank" rel="noreferrer">DISCUSS A DEVELOPMENT <b>↗</b></a></div>
      </section>

      <section className="ss-process" id="process">
        <div className="ss-process-head"><p className="ss-kicker">05 / OUR PROCESS</p><h2>Good work.<br /><em>A clear way forward.</em></h2><p>From the first conversation to the final handover, every stage has a purpose.</p></div>
        <div className="ss-process-grid">{steps.map(step => <article key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
      </section>

      <section className="ss-expertise" id="expertise">
        <div><p className="ss-kicker">06 / OUR EXPERTISE</p><h2>Built around<br /><em>what matters.</em></h2></div>
        <div className="ss-services">{services.map((service, index) => <Link href={`/business/structural/services/${service.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} key={service}><span>0{index + 1}</span>{service}<b>↗</b></Link>)}</div>
      </section>

      <section className="ss-faq">
        <div className="ss-faq-heading"><p className="ss-kicker">07 / A FEW GOOD QUESTIONS</p><h2>Good work<br />starts with <em>clarity.</em></h2><p>A little more about how we work and how to get started.</p></div>
        <div className="ss-faq-list">{questions.map(([question, answer], index) => <details key={question}><summary><span>0{index + 1}</span>{question}<b>+</b></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="ss-contact" id="contact">
        <div className="ss-contact-copy"><p className="ss-kicker">08 / BEGIN A CONVERSATION</p><h2>What would<br />you like to <em>build?</em></h2><p>Tell us about the project you have in mind. We would be glad to hear what you are planning.</p><a href={contact} target="_blank" rel="noreferrer" className="ss-button ss-button-light">DISCUSS YOUR PROJECT <span>↗</span></a></div>
        <div className="ss-contact-details"><span>YOU &amp; I STRUCTURAL</span><span>{descriptor}</span><span>ENGINEERING&nbsp; / &nbsp;CONSTRUCTION&nbsp; / &nbsp;DEVELOPMENT</span></div>
      </section>

      <footer className="ss-footer"><Link href="/" className="ss-footer-brand">YOU &amp; I <small>STRUCTURAL</small></Link><div className="ss-footer-links"><a href="#work">Our work</a><a href="#expertise">Expertise</a><a href="#project">The project</a><a href="#process">Our process</a><Link href="/">Group Home ↗</Link></div><span>© {new Date().getFullYear()} YOU &amp; I STRUCTURAL</span></footer>
    </main>
  );
}
