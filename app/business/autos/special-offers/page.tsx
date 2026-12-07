import Link from "next/link";

const whatsapp = "https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20ask%20about%20your%20current%20special%20offers.";

const highlights = [
  { number: "01", title: "Opportunities worth exploring", copy: "Ask about selected vehicles, current availability and any offer that may apply to the vehicle you have in mind." },
  { number: "02", title: "Clear information before you decide", copy: "Speak with our team about the vehicle details, price and applicable terms before taking the next step." },
  { number: "03", title: "Personal assistance", copy: "Get direct guidance from You & I Autos as you consider the right vehicle and the right way forward." },
];

const steps = [
  { number: "01", title: "Choose a vehicle", copy: "Browse our current collection or tell us the make and model you are interested in." },
  { number: "02", title: "Request the offer details", copy: "Message our team and ask what current opportunity, if any, is available for that vehicle." },
  { number: "03", title: "Review and decide", copy: "We will discuss confirmed availability, pricing and applicable terms with you before you make a decision." },
];

export default function AutosSpecialOffersPage() {
  return (
    <main className="special-offers-page">
      <header className="so-header">
        <Link className="so-brand" href="/business/autos" aria-label="You & I Autos home">
          <span>YOU <i>&amp;</i> I</span><small>AUTOS · LUXURY MOTORS</small>
        </Link>
        <nav aria-label="Autos navigation">
          <Link href="/">Group Home</Link>
          <Link href="/business/autos">Autos Home</Link>
        </nav>
      </header>

      <section className="so-hero">
        <div className="so-hero-image" />
        <div className="so-hero-overlay" />
        <div className="so-hero-content">
          <p className="so-eyebrow">SELECTED VEHICLES <span>·</span> EXCLUSIVE OPPORTUNITIES</p>
          <h1>A better way<br /><em>to make your move.</em></h1>
          <p className="so-lead">Discover selected vehicle opportunities from You &amp; I Autos. Tell us what you are looking for and let our team walk you through the details.</p>
          <div className="so-actions">
            <Link className="so-button" href="/business/autos/vehicles">EXPLORE VEHICLES <span>↗</span></Link>
            <a className="so-text-link" href={whatsapp} target="_blank" rel="noreferrer">Speak to our team <span>↗</span></a>
          </div>
        </div>
        <div className="so-hero-foot"><span>YOU &amp; I AUTOS</span><span>OPPORTUNITIES, CONSIDERED.</span></div>
      </section>

      <section className="so-intro">
        <p className="so-section-tag">SPECIAL OFFERS · THE EXPERIENCE</p>
        <div className="so-intro-grid">
          <h2>Find an opportunity<br />that feels right.</h2>
          <div>
            <p>Our Special Offers page is where you can enquire about selected vehicles and any current opportunities available through You &amp; I Autos.</p>
            <p>Every offer is vehicle-specific. Contact our team for the latest confirmed details on availability, pricing and applicable terms—so you can make an informed decision.</p>
          </div>
        </div>
      </section>

      <section className="so-highlights">
        <div className="so-highlights-heading">
          <p className="so-section-tag">THE YOU &amp; I AUTOS DIFFERENCE</p>
          <h2>More clarity.<br /><em>More confidence.</em></h2>
          <p>A considered buying experience starts with the right information.</p>
        </div>
        <div className="so-highlight-list">
          {highlights.map((item) => (
            <article key={item.number}>
              <span>{item.number}</span>
              <div><h3>{item.title}</h3><p>{item.copy}</p></div>
              <b aria-hidden="true">↗</b>
            </article>
          ))}
        </div>
      </section>

      <section className="so-process">
        <div className="so-process-heading">
          <p className="so-section-tag">YOUR NEXT MOVE, MADE SIMPLE</p>
          <h2>How to get an offer</h2>
          <p>Three straightforward steps to get the information you need.</p>
        </div>
        <div className="so-steps">
          {steps.map((step) => (
            <article key={step.number}>
              <span>{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="so-final">
        <p className="so-section-tag">LET'S TALK ABOUT YOUR NEXT VEHICLE</p>
        <h2>Your next opportunity<br /><em>could be right here.</em></h2>
        <p>Tell us which vehicle has caught your eye. Our team will help you understand the current offer details.</p>
        <a className="so-button" href={whatsapp} target="_blank" rel="noreferrer">GET OFFER ON WHATSAPP <span>↗</span></a>
        <small>YOU &amp; I AUTOS · +234 916 253 4308</small>
      </section>

      <footer className="so-footer">
        <Link href="/business/autos">YOU &amp; I AUTOS</Link>
        <span>A MEMBER OF YOU &amp; I GROUP OF COMPANIES</span>
        <Link href="/">GROUP HOME ↗</Link>
      </footer>

      <style>{`
        .special-offers-page{min-height:100vh;background:#0a0b0c;color:#f5f1eb;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .special-offers-page *{box-sizing:border-box}
        .so-header{height:74px;padding:0 clamp(22px,6vw,88px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff20;background:#090a0b}
        .so-brand{display:flex;flex-direction:column;gap:4px;color:#fff;text-decoration:none}.so-brand>span{font-size:18px;letter-spacing:3px}.so-brand i{font:italic 18px Georgia,serif}.so-brand small{font-size:8px;letter-spacing:2.6px;color:#c4a48c}
        .so-header nav{display:flex;gap:28px}.so-header nav a{font-size:12px;color:#ded9d2;text-decoration:none}
        .so-hero{min-height:680px;height:min(790px,86vh);position:relative;display:flex;align-items:center;background:#111;overflow:hidden}
        .so-hero-image{position:absolute;inset:0;background:url('/autos-media/mercedes-hero-fire.PNG') center 53%/cover no-repeat;transform:scale(1.015)}
        .so-hero-overlay{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,5,6,.94) 0%,rgba(4,5,6,.76) 43%,rgba(4,5,6,.14) 100%),linear-gradient(0deg,rgba(4,5,6,.52),transparent 45%)}
        .so-hero-content{position:relative;z-index:1;margin-left:clamp(25px,10vw,150px);max-width:650px;padding:60px 24px 70px 0}
        .so-eyebrow,.so-section-tag{font-size:11px;letter-spacing:2.5px;color:#d0ad91;margin:0 0 23px;font-weight:600}.so-eyebrow span{padding:0 7px;color:#fff}
        .so-hero h1,.so-highlights h2,.so-final h2{font:400 clamp(48px,6.4vw,76px)/1.04 Georgia,'Times New Roman',serif;letter-spacing:-1.8px;margin:0}
        .so-hero h1 em,.so-highlights h2 em,.so-final h2 em{font-weight:400;color:#d0ad91}
        .so-lead{max-width:510px;color:#e0dcd6;font-size:17px;line-height:1.8;margin:25px 0 30px}
        .so-actions{display:flex;align-items:center;gap:27px;flex-wrap:wrap}
        .so-button{display:inline-flex;align-items:center;justify-content:center;gap:24px;padding:17px 22px;background:#c7a489;color:#111;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:1.2px;transition:background .2s}.so-button:hover{background:#dfbea3}.so-button span{font-size:16px}
        .so-text-link{font-size:13px;color:#f3eee8;text-decoration:none;border-bottom:1px solid #c7a489;padding:0 0 8px}
        .so-hero-foot{position:absolute;left:clamp(25px,6vw,88px);right:clamp(25px,6vw,88px);bottom:25px;display:flex;justify-content:space-between;color:#ded5cc;font-size:9px;letter-spacing:2px}
        .so-intro{padding:100px clamp(25px,10vw,150px);background:#eee9e2;color:#171615}
        .so-intro .so-section-tag,.so-process .so-section-tag{color:#92745e}
        .so-intro-grid{display:grid;grid-template-columns:1fr .9fr;gap:9%;align-items:start}
        .so-intro-grid h2{font:400 clamp(38px,4.5vw,54px)/1.12 Georgia,serif;letter-spacing:-1px;margin:0}
        .so-intro-grid>div p{font-size:17px;line-height:1.85;color:#5e5851;margin:0 0 17px}
        .so-highlights{display:grid;grid-template-columns:.85fr 1.15fr;gap:10%;padding:105px clamp(25px,10vw,150px);background:#101112}
        .so-highlights h2{font-size:clamp(43px,5.4vw,62px)}
        .so-highlights-heading>p:last-child{max-width:330px;font-size:15px;line-height:1.8;color:#aaa39c;margin-top:22px}
        .so-highlight-list article{display:grid;grid-template-columns:42px 1fr 18px;gap:18px;align-items:start;padding:26px 0;border-bottom:1px solid #ffffff24}
        .so-highlight-list article:first-child{border-top:1px solid #ffffff24}
        .so-highlight-list article>span{font:17px Georgia,serif;color:#c7a489}.so-highlight-list article>b{font-weight:400;color:#c7a489}
        .so-highlight-list h3{font:400 23px Georgia,serif;margin:0 0 9px}.so-highlight-list p{font-size:16px;line-height:1.8;color:#b9b2aa;margin:0;max-width:470px}
        .so-process{padding:100px clamp(25px,10vw,150px);background:#e9e4dc;color:#171615}
        .so-process-heading{text-align:center;max-width:620px;margin:0 auto 55px}
        .so-process h2{font:400 clamp(38px,4.8vw,56px)/1.1 Georgia,serif;letter-spacing:-1px;margin:0}
        .so-process-heading>p:last-child{font-size:16px;line-height:1.7;color:#68615a;margin:16px auto 0}
        .so-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #c9c0b6}
        .so-steps article{padding:27px 28px 10px 0;border-right:1px solid #c9c0b6}.so-steps article+article{padding-left:28px}.so-steps article:last-child{border-right:0}
        .so-steps article>span{display:block;font:23px Georgia,serif;color:#9a765d;margin-bottom:28px}
        .so-steps h3{font:400 23px Georgia,serif;margin:0 0 11px}.so-steps p{font-size:15px;line-height:1.8;color:#69615a;margin:0}
        .so-final{text-align:center;padding:105px 24px 100px;background:radial-gradient(ellipse at 50% 0%,#30251e 0%,#111112 55%,#090a0b 100%)}
        .so-final h2{font-size:clamp(43px,5.7vw,66px)}
        .so-final>p:not(.so-section-tag){max-width:500px;margin:21px auto 27px;color:#c4beb7;font-size:16px;line-height:1.8}
        .so-final small{display:block;margin-top:19px;font-size:10px;letter-spacing:2px;color:#b6aaa0}
        .so-footer{min-height:78px;padding:22px clamp(20px,6vw,88px);border-top:1px solid #ffffff20;display:flex;align-items:center;justify-content:space-between;gap:18px}
        .so-footer a,.so-footer span{font-size:9px;letter-spacing:1.7px;color:#b9b0a8;text-decoration:none}
        @media(max-width:700px){
          .so-header{height:64px;padding:0 17px}.so-brand>span{font-size:15px}.so-brand small{font-size:7px;letter-spacing:2px}.so-header nav{gap:13px}.so-header nav a{font-size:11px}
          .so-hero{height:690px;min-height:600px;max-height:86svh}.so-hero-image{background-position:60% center}
          .so-hero-overlay{background:linear-gradient(90deg,rgba(4,5,6,.88),rgba(4,5,6,.42)),linear-gradient(0deg,rgba(4,5,6,.55),transparent 65%)}
          .so-hero-content{margin:0 23px;padding:25px 0;max-width:470px}.so-eyebrow,.so-section-tag{font-size:10px;letter-spacing:2px;line-height:1.7}
          .so-hero h1{font-size:clamp(43px,11vw,56px);letter-spacing:-1px}.so-lead{font-size:16px;line-height:1.75;max-width:360px}
          .so-button{font-size:10px;padding:16px 17px;gap:17px}.so-actions{gap:19px}.so-hero-foot{left:22px;right:22px;bottom:18px;font-size:8px;letter-spacing:1.5px}
          .so-intro,.so-highlights,.so-process{padding:68px 23px}.so-intro-grid,.so-highlights{grid-template-columns:1fr;gap:28px}
          .so-intro-grid h2{font-size:39px}.so-intro-grid>div p{font-size:16px;line-height:1.8}
          .so-highlights h2{font-size:48px}.so-highlight-list article{grid-template-columns:31px 1fr 14px;gap:12px;padding:22px 0}
          .so-highlight-list h3{font-size:22px}.so-highlight-list p{font-size:15px;line-height:1.8}
          .so-process-heading{text-align:left;margin-bottom:35px}.so-process h2{font-size:39px}
          .so-steps{grid-template-columns:1fr;border-top:0}.so-steps article,.so-steps article+article{display:grid;grid-template-columns:35px 1fr;gap:12px;padding:21px 0;border-right:0;border-top:1px solid #c9c0b6}
          .so-steps article>span{margin:0;font-size:20px}.so-steps h3{font-size:21px}.so-steps p{font-size:15px;line-height:1.8}
          .so-final{padding:75px 22px}.so-final h2{font-size:clamp(42px,10vw,52px)}.so-final>p:not(.so-section-tag){font-size:15px}
          .so-footer{flex-wrap:wrap;justify-content:center;text-align:center;padding:21px 15px}.so-footer span{width:100%;order:3}
        }
      `}
      </style>
    </main>
  );
}
