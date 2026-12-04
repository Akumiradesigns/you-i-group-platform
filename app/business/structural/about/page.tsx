import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Structural | Civil Engineering & Construction",
  description: "Discover Structural, established in 2022 and focused on civil engineering, construction, project management and property development."
};

const capabilities = [
  { title: "Civil Engineering", text: "Practical engineering thinking for infrastructure and built-environment projects." },
  { title: "Building & Construction", text: "A considered approach to turning project plans into carefully executed spaces and structures." },
  { title: "Project Management", text: "Coordinating scope, planning and delivery with attention to the details that matter." },
  { title: "Property Development", text: "Supporting development ideas with clear project direction and purposeful execution." },
  { title: "Site Assessment", text: "Understanding site conditions and project requirements before the work moves forward." },
  { title: "Technical Consultation", text: "Helping clients make informed decisions at important stages of a project." }
];

export default function StructuralAboutPage() {
  return (
    <main className="structural-about">
      <div className="about-topline"><span>YOU & I GROUP OF COMPANIES</span><div className="about-topline-actions"><Link href="/business/structural">← STRUCTURAL HOME</Link><Link href="/">← GROUP HOME</Link></div></div>
      <header className="about-nav">
        <Link href="/business/structural" className="about-logo">STRUCTURAL<small>CIVIL ENGINEERING</small></Link>
        <nav className="about-nav-links"><Link href="/business/structural">Home</Link><a href="#our-story">Our Story</a><a href="#expertise">Expertise</a><Link href="/business/structural/impact">Our Impact</Link></nav>
        <Link className="about-nav-cta" href="/business/structural#enquiry">START A PROJECT ↗</Link>
      </header>

      <section className="about-hero">
        <div className="about-wrap about-hero-copy">
          <p className="about-kicker">ABOUT STRUCTURAL&nbsp; / &nbsp;EST. 2022</p>
          <h1>Engineering the Future.<br/><em>Building with Purpose.</em></h1>
          <p>We bring thoughtful planning, technical understanding and a commitment to quality to the world of civil engineering and construction. Every project deserves a strong foundation—not only in structure, but in the decisions behind it.</p>
          <div className="about-year"><strong>2022</strong><span>THE YEAR OUR JOURNEY BEGAN</span></div>
        </div>
      </section>

      <section className="about-wrap about-intro" id="our-story">
        <div><p className="about-side-label">01 / OUR STORY</p><h2>Strong foundations.<br/><em>Clear direction.</em></h2></div>
        <div className="about-intro-copy">
          <p>Established in 2022, Structural is a civil engineering and construction company built around a clear principle: every successful project begins with sound planning, technical understanding and a commitment to quality.</p>
          <p>From the first site assessment to project delivery, we approach every assignment with care, precision and purpose. Our work spans civil engineering, building and construction, project management and property development.</p>
          <p>Our goal is to turn ideas into well-planned, carefully executed projects—and to create structures and developments grounded in quality, safety and lasting value.</p>
        </div>
      </section>

      <div className="about-divider" />
      <section className="about-wrap about-capabilities" id="expertise">
        <div className="about-section-heading">
          <div><p className="about-kicker">02 / WHAT WE DO</p><h2>Expertise that<br/><em>moves projects forward.</em></h2></div>
          <p>From early-stage thinking to on-site delivery, we focus on the disciplines that help bring projects together with clarity and care.</p>
        </div>
        <div className="about-cap-grid">
          {capabilities.map((item, index) => <article className="about-cap" key={item.title}><span>0{index + 1}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}
        </div>
      </section>

      <section className="about-values">
        <div className="about-wrap">
          <div className="about-values-heading"><div><p className="about-kicker">03 / OUR PURPOSE</p><h2>What guides<br/>every decision.</h2></div><p>Good projects are shaped by more than drawings and materials. They require purpose, accountability and a consistent focus on the people who place their trust in the process.</p></div>
          <div className="about-values-grid">
            <article className="about-value"><h3>Our Mission</h3><p>To deliver dependable engineering and construction solutions through thoughtful planning, professional execution and a commitment to quality, safety and our clients’ project objectives.</p></article>
            <article className="about-value"><h3>Our Vision</h3><p>To contribute to a built environment where every project reflects sound judgement, responsible development and standards that stand the test of time.</p></article>
            <article className="about-value"><h3>Our Approach</h3><p>Listen carefully. Understand the site. Plan with purpose. Execute with attention to detail. Keep the project objectives and required standards in view at every stage.</p></article>
            <article className="about-value"><h3>Our Commitment</h3><p>To treat every brief with seriousness, communicate clearly and pursue outcomes that reflect care, integrity and respect for the client's investment.</p></article>
          </div>
        </div>
      </section>

      <section className="about-wrap about-manifesto">
        <p>THE STRUCTURAL STANDARD</p>
        <h2>Built on quality.<br/><em>Driven by purpose.</em></h2>
      </section>

      <section className="about-wrap about-final-cta">
        <div><h2>Have a project in mind?</h2><p>Let’s start with a conversation about your vision, your site and what you want to achieve.</p></div>
        <Link href="/business/structural#enquiry">DISCUSS YOUR PROJECT ↗</Link>
      </section>
      <footer className="about-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>STRUCTURAL · EST. 2022</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
