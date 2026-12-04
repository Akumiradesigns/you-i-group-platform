import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our Impact | Structural",
  description: "A look at Structural's people, completed projects and commitment to purposeful engineering and construction."
};

const principles = [
  { number: "01", title: "People first", text: "Our team brings practical knowledge, dedication and a shared commitment to doing the work properly." },
  { number: "02", title: "Purposeful delivery", text: "Every project deserves clear thinking, careful coordination and attention to the details that shape the final result." },
  { number: "03", title: "Quality in every stage", text: "We keep quality, safety and the project brief in view—from early conversations through execution." }
];

export default function StructuralImpactPage() {
  return (
    <main className="structural-impact">
      <div className="impact-topline"><span>YOU & I GROUP OF COMPANIES</span><Link href="/">RETURN TO GROUP</Link></div>
      <header className="impact-nav">
        <Link href="/business/structural" className="impact-logo">STRUCTURAL<small>CIVIL ENGINEERING</small></Link>
        <nav><Link href="/business/structural">Home</Link><Link href="/business/structural/about">About Us</Link><a href="#impact-numbers">Our Impact</a></nav>
        <Link className="impact-nav-cta" href="/business/structural#enquiry">START A PROJECT ↗</Link>
      </header>

      <section className="impact-hero">
        <div className="impact-wrap">
          <p className="impact-kicker">OUR IMPACT / THE NUMBERS BEHIND THE WORK</p>
          <h1>Progress you can count.<br/><em>Purpose you can trust.</em></h1>
          <p>Behind every completed project is a team of people, decisions and determined effort. These figures reflect the people at the heart of Structural and the work we have delivered together.</p>
        </div>
        <span className="impact-hero-index">STRUCTURAL · EST. 2022</span>
      </section>

      <section className="impact-wrap impact-stats" id="impact-numbers">
        <div className="impact-stat impact-stat-featured"><span className="impact-stat-label">OUR PEOPLE</span><strong>50</strong><h2>Employed Staff</h2><p>A team working together to bring knowledge, commitment and care to every assignment.</p><span className="impact-stat-index">01 / PEOPLE</span></div>
        <div className="impact-stat"><span className="impact-stat-label">OUR TRACK RECORD</span><strong>50</strong><h2>Projects Completed</h2><p>Projects delivered with a focus on planning, coordination and quality at every stage.</p><span className="impact-stat-index">02 / DELIVERY</span></div>
        <div className="impact-stat"><span className="impact-stat-label">OUR EXPERIENCE</span><strong>2022</strong><h2>Established</h2><p>Built on a clear purpose: to approach engineering and construction with care and responsibility.</p><span className="impact-stat-index">03 / EXPERIENCE</span></div>
        <div className="impact-stat"><span className="impact-stat-label">OUR EXPERTISE</span><strong>06</strong><h2>Core Capabilities</h2><p>From civil engineering and construction to project management, development, assessment and consultation.</p><span className="impact-stat-index">04 / EXPERTISE</span></div>
      </section>

      <section className="impact-belief">
        <div className="impact-wrap impact-belief-inner">
          <p className="impact-kicker">MORE THAN THE NUMBERS</p>
          <h2>Every figure represents<br/><em>people, effort and progress.</em></h2>
          <p>We measure meaningful progress not only by what is completed, but by how it is done. Our focus remains on responsible decisions, clear communication and work that reflects the trust placed in us.</p>
        </div>
      </section>

      <section className="impact-wrap impact-principles">
        <div className="impact-principles-head"><div><p className="impact-kicker">THE STRUCTURAL STANDARD</p><h2>What moves<br/><em>our work forward.</em></h2></div><p>Our approach is shaped by the people behind the work and the standards we bring to every project.</p></div>
        <div className="impact-principles-grid">{principles.map((item) => <article key={item.number}><span>{item.number}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
      </section>

      <section className="impact-cta"><div className="impact-wrap"><p className="impact-kicker">HAVE A PROJECT IN MIND?</p><h2>Let’s build something<br/><em>worth being proud of.</em></h2><Link href="/business/structural#enquiry">DISCUSS YOUR PROJECT ↗</Link></div></section>
      <footer className="impact-footer"><Link href="/">YOU & I GROUP OF COMPANIES</Link><span>STRUCTURAL · EST. 2022</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
