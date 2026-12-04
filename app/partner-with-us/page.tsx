import Link from "next/link";
import GroupHeader from "@/components/group-header";

const opportunities = [
  { title: "Strategic & Corporate Partnerships", text: "Work with our group on initiatives that combine expertise, resources and shared business goals." },
  { title: "Business & Project Collaboration", text: "Collaborate with our companies on projects, service delivery, expansion and practical solutions." },
  { title: "Brand & Marketing Partnerships", text: "Create meaningful visibility through relevant campaigns, brand activations, media and promotional opportunities." },
  { title: "Investment & Growth Partnerships", text: "Explore responsible opportunities to support innovation, sustainable growth and long-term value." },
];

const companies = [
  ["You & I Creation", "Interior design, decoration, renovation and interior products."],
  ["You & I Management", "Talent management, public relations, marketing, branding and digital media."],
  ["Sweep Feet Cleaning Services", "Professional cleaning, post-construction cleaning, chair washing and fumigation."],
  ["You & I Autos", "Automobile sales and customer-focused vehicle solutions."],
  ["Structural", "Civil engineering, structural works and construction solutions."],
];

export default function PartnerWithUsPage() {
  return (
    <main className="partnership-page">
      <GroupHeader />
      <section className="partnership-hero">
        <div className="partnership-wrap">
          <span className="partnership-kicker">GROW WITH US</span>
          <h1>Let’s Build Something Exceptional Together</h1>
          <p>Partnership is how great ideas become meaningful results. YOU &amp; I GROUP OF COMPANIES welcomes organisations, brands, investors, entrepreneurs and professionals who share our commitment to innovation, quality and lasting value.</p>
          <a className="partnership-primary" href="#start">Explore Partnership Opportunities <span>↓</span></a>
        </div>
      </section>

      <section className="partnership-section">
        <div className="partnership-wrap">
          <span className="partnership-kicker">WHY PARTNER WITH US</span>
          <h2>One Group. Diverse Expertise. Shared Ambition.</h2>
          <p className="partnership-intro">Our group brings together businesses across multiple industries. This gives partners access to a broad range of capabilities, coordinated service opportunities and a team focused on delivering dependable work.</p>
          <div className="partnership-benefits">
            <article><b>01</b><h3>Multi-industry capabilities</h3><p>Connect with complementary services across design, media, cleaning, automobiles and construction.</p></article>
            <article><b>02</b><h3>Practical, tailored solutions</h3><p>We listen to each opportunity and shape a collaboration around its goals, scope and audience.</p></article>
            <article><b>03</b><h3>Quality and accountability</h3><p>We value clear communication, professional standards and responsible delivery at every stage.</p></article>
            <article><b>04</b><h3>Long-term value</h3><p>We aim to build relationships that create measurable value and room for sustainable growth.</p></article>
          </div>
        </div>
      </section>

      <section className="partnership-section partnership-alt" id="start">
        <div className="partnership-wrap">
          <span className="partnership-kicker">WAYS TO COLLABORATE</span>
          <h2>Find the Right Way to Work Together</h2>
          <div className="partnership-opportunities">
            {opportunities.map((item, index) => <article key={item.title}><span>0{index + 1}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-section">
        <div className="partnership-wrap">
          <span className="partnership-kicker">OUR BUSINESSES</span>
          <h2>Expertise Across Five Business Areas</h2>
          <div className="partnership-companies">
            {companies.map(([name, description]) => <article key={name}><h3>{name}</h3><p>{description}</p></article>)}
          </div>
        </div>
      </section>

      <section className="partnership-contact">
        <div className="partnership-wrap">
          <span className="partnership-kicker">START A CONVERSATION</span>
          <h2>Have an Opportunity in Mind?</h2>
          <p>Tell us about your organisation, idea or project. Our team will be glad to understand your objectives and discuss a suitable way forward.</p>
          <div className="partnership-actions">
            <a className="partnership-primary" href="mailto:youandigroupofcompanies@gmail.com?subject=Partnership%20Enquiry">Email Our Team</a>
            <a className="partnership-secondary" href="https://wa.me/2349162534308?text=Hello%2C%20I%20would%20like%20to%20discuss%20a%20partnership%20with%20YOU%20%26%20I%20GROUP%20OF%20COMPANIES." target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
          </div>
          <Link className="partnership-back" href="/">← Back to the Group Homepage</Link>
        </div>
      </section>
    </main>
  );
}
