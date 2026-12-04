import Link from "next/link";
import GroupHeader from "@/components/group-header";

const pillars = [
  { number: "01", title: "A connected group of capabilities", text: "Bring together complementary expertise across interiors, media, cleaning, automobiles and construction." },
  { number: "02", title: "Solutions shaped around you", text: "Every collaboration starts with your objectives, then takes shape around the right people, services and scope." },
  { number: "03", title: "Professional delivery", text: "We value clear communication, dependable service, quality standards and accountability at every stage." },
  { number: "04", title: "Relationships built for value", text: "We focus on meaningful partnerships that support sustainable growth and long-term opportunity." },
];

const opportunities = [
  ["Strategic & Corporate Partnerships", "Work with our group on initiatives that combine expertise, resources and shared business goals."],
  ["Business & Project Collaboration", "Collaborate with our companies on projects, service delivery, expansion and practical solutions."],
  ["Brand & Marketing Partnerships", "Create meaningful visibility through relevant campaigns, brand activations, media and promotional opportunities."],
  ["Investment & Growth Partnerships", "Explore responsible opportunities to support innovation, sustainable growth and long-term value."],
];

const companies = [
  ["You & I Creation", "Interior design, decoration, renovation and interior products.", "INTERIORS & RENOVATION"],
  ["You & I Management", "Talent management, public relations, marketing, branding and digital media.", "TALENT, PR & MEDIA"],
  ["Sweep Feet Cleaning Services", "Professional cleaning, post-construction cleaning, chair washing and fumigation.", "CLEANING & FACILITY CARE"],
  ["You & I Autos", "Automobile sales and customer-focused vehicle solutions.", "AUTOMOTIVE"],
  ["Structural", "Civil engineering, structural works and construction solutions.", "ENGINEERING & CONSTRUCTION"],
];

export default function PartnerWithUsPage() {
  return (
    <main className="partnership-page">
      <GroupHeader />
      <section className="partnership-hero">
        <div className="partnership-hero-image" />
        <div className="partnership-wrap partnership-hero-inner">
          <div className="partnership-hero-copy">
            <span className="partnership-kicker">PARTNERSHIPS · COLLABORATION · GROWTH</span>
            <h1>Great things happen when we <em>build together.</em></h1>
            <p>Partner with YOU &amp; I GROUP OF COMPANIES to turn shared ambition into practical solutions, meaningful opportunities and lasting value.</p>
            <div className="partnership-actions partnership-hero-actions">
              <a className="partnership-primary" href="#opportunities">Explore opportunities <span>↘</span></a>
              <a className="partnership-text-link" href="#why-partner">Why partner with us</a>
            </div>
          </div>
          <div className="partnership-hero-note"><span>ONE GROUP</span><b>Five business areas.</b><span>One commitment to excellence.</span></div>
        </div>
        <div className="partnership-hero-foot"><span>YOU &amp; I GROUP OF COMPANIES</span><span>INNOVATE · CREATE · DELIVER</span></div>
      </section>

      <section className="partnership-section partnership-why" id="why-partner">
        <div className="partnership-wrap">
          <div className="partnership-section-heading">
            <div><span className="partnership-kicker">THE VALUE OF WORKING TOGETHER</span><h2>More than a partnership.<br /><em>A shared direction.</em></h2></div>
            <p>Our group brings together businesses across multiple industries. That breadth creates room for coordinated services, fresh ideas and partnerships designed around real objectives.</p>
          </div>
          <div className="partnership-benefits">
            {pillars.map((item) => <article key={item.number}><span className="partnership-number">{item.number}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-section partnership-opportunity-section" id="opportunities">
        <div className="partnership-wrap">
          <span className="partnership-kicker">WAYS WE CAN WORK TOGETHER</span>
          <div className="partnership-section-heading"><h2>Different goals.<br /><em>Room to collaborate.</em></h2><p>Whether you represent an established organisation, an emerging brand or an ambitious project, we are open to exploring the right fit.</p></div>
          <div className="partnership-opportunities">
            {opportunities.map(([title, text], index) => <article key={title}><span className="partnership-number">0{index + 1}</span><div><h3>{title}</h3><p>{text}</p></div><span className="partnership-arrow">↗</span></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-section partnership-businesses">
        <div className="partnership-wrap">
          <span className="partnership-kicker">THE GROUP PORTFOLIO</span>
          <div className="partnership-section-heading"><h2>Five businesses.<br /><em>Connected by purpose.</em></h2><p>Our specialist companies bring distinct capabilities to the group, creating multiple ways to build a valuable working relationship.</p></div>
          <div className="partnership-companies">
            {companies.map(([name, description, category], index) => <article key={name}><span className="partnership-company-index">0{index + 1} / 05</span><span className="partnership-company-rule" /><span className="partnership-company-category">{category}</span><h3>{name}</h3><p>{description}</p></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-contact" id="contact">
        <div className="partnership-wrap partnership-contact-inner">
          <span className="partnership-kicker">LET’S START A CONVERSATION</span>
          <h2>Have an opportunity<br /><em>worth exploring?</em></h2>
          <p>Tell us about your organisation, idea or project. Our team will be glad to understand your objectives and discuss a suitable way forward.</p>
          <div className="partnership-actions">
            <a className="partnership-primary" href="mailto:youandigroupofcompanies@gmail.com?subject=Partnership%20Enquiry">Email our team <span>↗</span></a>
            <a className="partnership-secondary" href="https://wa.me/2349162534308?text=Hello%2C%20I%20would%20like%20to%20discuss%20a%20partnership%20with%20YOU%20%26%20I%20GROUP%20OF%20COMPANIES." target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
          </div>
          <Link className="partnership-back" href="/">← Return to the group homepage</Link>
          <div className="partnership-contact-footer"><span>YOU &amp; I GROUP OF COMPANIES</span><span>INNOVATE · CREATE · DELIVER</span></div>
        </div>
      </section>
    </main>
  );
}
