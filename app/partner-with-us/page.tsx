import Link from "next/link";
import GroupHeader from "@/components/group-header";

const reasons = [
  ["MULTI-INDUSTRY EXPERTISE", "Access capabilities across five specialist businesses."],
  ["COLLABORATIVE APPROACH", "Work with a team focused on your goals and practical solutions."],
  ["LONG-TERM VALUE", "Build relationships grounded in professionalism and shared growth."],
];

const companies = [
  ["You & I Creation", "Interiors, decoration & renovation"],
  ["You & I Management", "Talent, PR, marketing & digital media"],
  ["Sweep Feet Cleaning Services", "Cleaning, chair washing & fumigation"],
  ["You & I Autos", "Automobile sales"],
  ["Structural", "Civil engineering & construction"],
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
            <h1>Let’s build <em>something exceptional.</em></h1>
            <p>Partner with YOU &amp; I GROUP OF COMPANIES for expertise, fresh opportunities and lasting value.</p>
            <div className="partnership-actions partnership-hero-actions">
              <a className="partnership-primary" href="#contact">Start a conversation <span>↘</span></a>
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
            <div><span className="partnership-kicker">WHY WORK WITH US</span><h2>Good partnerships<br /><em>create better outcomes.</em></h2></div>
            <p>We bring complementary services and a collaborative mindset together to help turn shared goals into meaningful results.</p>
          </div>
          <div className="partnership-benefits">
            {reasons.map(([title, text], index) => <article key={title}><span className="partnership-number">0{index + 1}</span><div><h3>{title}</h3><p>{text}</p></div></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-section partnership-businesses">
        <div className="partnership-wrap">
          <span className="partnership-kicker">OUR BUSINESSES</span>
          <div className="partnership-section-heading"><h2>Five specialist businesses.<br /><em>One connected group.</em></h2><p>Explore the areas where we can work together.</p></div>
          <div className="partnership-companies">
            {companies.map(([name, description], index) => <article key={name}><span className="partnership-company-index">0{index + 1} / 05</span><span className="partnership-company-rule" /><h3>{name}</h3><p>{description}</p></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-contact" id="contact">
        <div className="partnership-wrap partnership-contact-inner">
          <span className="partnership-kicker">LET’S WORK TOGETHER</span>
          <h2>Have a partnership<br /><em>in mind?</em></h2>
          <p>Tell us about your organisation, idea or project. Let’s explore what we can achieve together.</p>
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
