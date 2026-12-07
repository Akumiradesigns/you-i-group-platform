import Link from "next/link";

const whatsapp = "https://wacme/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20am%20interested%20in%20consigning%20my%20vehicle.";

const benefits = [
  { n: "01", title: "Professional presentation", copy: "We help present your vehicle clearly and attractively to prospective buyers." },
  { n: "02", title: "A team to handle enquiries", copy: "Let our team be the point of contact for buyer enquiries and viewing arrangements." },
  { n: "03", title: "Guidance through the sale", copy: "We keep you informed as discussions progress and guide you through the agreed next steps." },
];

const steps = [
  { n: "01", title: "Tell us about your vehicle", copy: "Send us the make, model, year, condition, location and clear photos of your vehicle." },
  { n: "02", title: "Vehicle review & terms", copy: "We review the details with you and discuss suitability, asking price and the consignment terms before anything proceeds." },
  { n: "03", title: "Presentation to buyers", copy: "Once terms are agreed, we help present your vehicle and coordinate buyer enquiries and viewings." },
  { n: "04", title: "Sale & handover", copy: "When a buyer is confirmed, we guide you through the agreed sale, payment and handover arrangements." },
];

export default function AutosConsignPage() {
  return (
    <main className="consign-page">
      <header className="consign-header">
        <Link className="consign-brand" href="/business/autos"><span>YOU <i>&amp;</i> I</span><small>AUTOS · LUXURY MOTORS</small></Link>
        <nav><Link href="/">Group Home</Link><Link href="/business/autos">Autos Home</Link></nav>
      </header>

      <section className="consign-hero">
        <div className="consign-hero-image" />
        <div className="consign-hero-shade" />
        <div className="consign-hero-copy">
          <p className="consign-kicker">YOU &amp; I AUTOS · VEHICLE CONSIGNMENT</p>
          <h1>Your vehicle.<br /><em>Our sales expertise.</em></h1>
          <p className="consign-intro">Want to sell your vehicle without managing every buyer conversation yourself? Let You &amp; I Autos help bring your vehicle to the right audience.</p>
          <a className="consign-button" href={whatsapp} target="_blank" rel="noreferrer">DISCUSS CONSIGNING YOUR VEHICLE <span>↗</span></a>
        </div>
        <div className="consign-hero-note"><span>01 / 03</span><span>A MORE CONSIDERED WAY TO SELL</span></div>
      </section>

      <section className="consign-intro-section">
        <div className="consign-section-label"><span>01</span><span>WHAT WE DO</span></div>
        <div className="consign-intro-grid">
          <h2>We help take the work out of selling your car.</h2>
          <div><p>With vehicle consignment, you entrust You &amp; I Autos to represent your vehicle to prospective buyers under terms agreed with you.</p><p>We help present your vehicle, handle buyer enquiries, coordinate viewings and guide the sale process—while keeping you informed along the way.</p></div>
        </div>
      </section>

      <section className="consign-benefits">
        <div className="consign-benefits-head"><p className="consign-kicker">THE YOU &amp; I AUTOS APPROACH</p><h2>Why consign<br /><em>with us?</em></h2><p>More support. Less back-and-forth. A clearer route from listing to sale.</p></div>
        <div className="consign-benefit-list">
          {benefits.map((item) => <article key={item.n}><span>{item.n}</span><div><h3>{item.title}</h3><p>{item.copy}</p></div><b>↗</b></article>)}
        </div>
      </section>

      <section className="consign-process">
        <div className="consign-process-heading"><p className="consign-kicker">SIMPLE, CLEAR, GUIDED</p><h2>How the process works</h2><p>From the first conversation to the final handover, each step is discussed with you.</p></div>
        <div className="consign-steps">{steps.map((step) => <article key={step.n}><span>{step.n}</span><div><h3>{step.title}</h3><p>{step.copy}</p></div></article>)}</div>
      </section>

      <section className="consign-cta">
        <p className="consign-kicker">LET'S GET YOUR VEHICLE MOVING</p>
        <h2>Thinking of consigning<br /><em>your vehicle?</em></h2>
        <p>Start with a conversation. Tell us about your vehicle and our team will explain the next steps.</p>
        <a className="consign-button" href={whatsapp} target="_blank" rel="noreferrer">CHAT WITH YOU &amp; I AUTOS <span>↗</span></a>
        <small>WHATSAPP · +234 916 253 4308</small>
      </section>

      <footer className="consign-footer"><Link href="/business/autos">YOU &amp; I AUTOS</Link><span>A MEMBER OF YOU &amp; I GROUP OF COMPANIES</span><Link href="/">GROUP HOME ↗</Link></footer>

      <style>{`
        .consign-page{background:#090a0b;color:#f5f1eb;min-height:100vh;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
        .consign-page *{box-sizing:border-box}
        .consign-header{height:72px;padding:0 clamp(20px,6vw,84px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff20;background:#090a0b}
        .consign-brand{display:flex;flex-direction:column;gap:4px;text-decoration:none;color:#fff}.consign-brand>span{font-size:18px;letter-spacing:3px}.consign-brand i{font:italic 18px Georgia,serif}.consign-brand small{font-size:8px;letter-spacing:3px;color:#bca18d}
        .consign-header nav{display:flex;gap:26px}.consign-header nav a{font-size:11px;color:#ddd;text-decoration:none}
        .consign-hero{height:min(740px,82vh);min-height:590px;position:relative;display:flex;align-items:center;background:#151515}
        .consign-hero-image{position:absolute;inset:0;background:url('/autos-media/consign.png.PNG') center 54%/cover no-repeat;transform:scale(1.005)}
        .consign-hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,6,7,.94) 0%,rgba(5,6,7,.76) 42%,rgba(5,6,7,.12) 100%),linear-gradient(0deg,rgba(5,6,7,.42),transparent 40%)}
        .consign-hero-copy{position:relative;z-index:1;margin-left:clamp(25px,10vw,145px);max-width:610px;padding:55px 22px 55px 0}
        .consign-kicker{font-size:10px;letter-spacing:2.6px;color:#c5a58d;margin:0 0 20px}
        .consign-hero h1,.consign-benefits h2,.consign-process h2,.consign-cta h2{font:400 clamp(42px,6vw,70px)/1.04 Georgia,'Times New Roman',serif;letter-spacing:-1.8px;margin:0}
        .consign-hero h1 em,.consign-benefits h2 em,.consign-cta h2 em{font-weight:400;color:#d0ad91}
        .consign-intro{max-width:470px;color:#e0dcd6;font-size:16px;line-height:1.8;margin:23px 0 28px}
        .consign-button{display:inline-flex;align-items:center;gap:25px;padding:16px 21px;background:#c3a187;color:#111;text-decoration:none;font-size:10px;font-weight:700;letter-spacing:1.3px;transition:background .2s}.consign-button:hover{background:#d6b69d}.consign-button span{font-size:15px}
        .consign-hero-note{position:absolute;z-index:1;bottom:25px;left:clamp(25px,6vw,84px);right:clamp(25px,6vw,84px);display:flex;justify-content:space-between;color:#e0d8d0;font-size:9px;letter-spacing:2px}
        .consign-intro-section{padding:100px clamp(25px,10vw,145px);background:#f0ece6;color:#171615}
        .consign-section-label{display:flex;gap:18px;align-items:center;font-size:10px;letter-spacing:2px;color:#92745e;margin-bottom:34px}.consign-section-label span:first-child{font-family:Georgia,serif;font-size:18px}
        .consign-intro-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:9%;align-items:start}.consign-intro-grid h2{font:400 clamp(32px,4vw,49px)/1.13 Georgia,serif;letter-spacing:-1px;margin:0;max-width:520px}.consign-intro-grid>div{padding-top:5px}.consign-intro-grid p{font-size:16px;line-height:1.85;color:#5d5751;margin:0 0 17px}
        .consign-benefits{display:grid;grid-template-columns:.85fr 1.15fr;gap:10%;padding:100px clamp(25px,10vw,145px);background:#101112}
        .consign-benefits-head h2{font-size:clamp(40px,5vw,58px)}.consign-benefits-head>p:last-child{max-width:290px;font-size:13px;line-height:1.8;color:#aaa39d;margin-top:22px}
        .consign-benefit-list article{display:grid;grid-template-columns:40px 1fr 18px;gap:18px;padding:25px 0;border-bottom:1px solid #ffffff22;align-items:start}
        .consign-benefit-list article:first-child{border-top:1px solid #ffffff22}.consign-benefit-list article>span{font:16px Georgia,serif;color:#c3a187}.consign-benefit-list article>b{font-weight:400;color:#c3a187}
        .consign-benefit-list h3,.consign-steps h3{font:400 22px Georgia,serif;margin:0 0 8px}.consign-benefit-list p,.consign-steps p{font-size:15px;line-height:1.8;color:#aaa49d;margin:0;max-width:430px}
        .consign-process{padding:100px clamp(25px,10vw,145px);background:#e9e4dc;color:#171615}
        .consign-process-heading{text-align:center;max-width:600px;margin:0 auto 55px}.consign-process-heading .consign-kicker{color:#92745e}.consign-process h2{font-size:clamp(34px,4.5vw,52px)}.consign-process-heading>p:last-child{font-size:15px;color:#68615a;line-height:1.7;margin:16px auto 0}
        .consign-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border-top:1px solid #c9c0b6}
        .consign-steps article{padding:25px 20px 10px 0;border-right:1px solid #c9c0b6}.consign-steps article+article{padding-left:20px}.consign-steps article:last-child{border-right:0}
        .consign-steps article>span{display:block;font:22px Georgia,serif;color:#9a765d;margin-bottom:27px}.consign-steps h3{font-size:19px}.consign-steps p{color:#69615a;font-size:11px}
        .consign-cta{text-align:center;padding:100px 24px 95px;background:radial-gradient(ellipse at 50% 0%,#30251e 0%,#111112 53%,#090a0b 100%)}
        .consign-cta h2{font-size:clamp(39px,5.5vw,62px)}.consign-cta>p:not(.consign-kicker){max-width:450px;margin:20px auto 25px;color:#c4beb7;font-size:13px;line-height:1.8}.consign-cta small{display:block;margin-top:17px;font-size:9px;letter-spacing:2px;color:#b6aaa0}
        .consign-footer{min-height:76px;padding:22px clamp(20px,6vw,84px);border-top:1px solid #ffffff20;display:flex;align-items:center;justify-content:space-between;gap:18px}.consign-footer a,.consign-footer span{font-size:9px;letter-spacing:1.7px;color:#b9b0a8;text-decoration:none}
        @media(max-width:700px){
          .consign-header{height:62px;padding:0 17px}.consign-brand>span{font-size:15px}.consign-brand small{font-size:7px;letter-spacing:2px}.consign-header nav{gap:13px}.consign-header nav a{font-size:11px}
          .consign-hero{height:680px;min-height:0;max-height:82svh}.consign-hero-image{background-position:58% center}.consign-hero-shade{background:linear-gradient(90deg,rgba(5,6,7,.88),rgba(5,6,7,.42)),linear-gradient(0deg,rgba(5,6,7,.45),transparent 60%)}
          .consign-hero-copy{margin:0 23px;padding:20px 0;max-width:440px}.consign-hero h1{font-size:clamp(39px,11vw,53px);letter-spacing:-1px}.consign-intro{font-size:15px;line-height:1.75;max-width:340px}.consign-button{font-size:9px;gap:15px;padding:15px 16px}.consign-hero-note{left:22px;right:22px;bottom:19px;font-size:8px}
          .consign-intro-section,.consign-benefits,.consign-process{padding:65px 23px}.consign-intro-grid,.consign-benefits{grid-template-columns:1fr;gap:30px}.consign-intro-grid h2{font-size:35px}.consign-intro-grid p{font-size:15px}
          .consign-benefits h2{font-size:46px}.consign-benefit-list article{grid-template-columns:30px 1fr 14px;gap:12px;padding:21px 0}.consign-benefit-list h3{font-size:21px}
          .consign-process-heading{text-align:left;margin-bottom:35px}.consign-process h2{font-size:36px}.consign-steps{grid-template-columns:1fr;border-top:0}.consign-steps article,.consign-steps article+article{display:grid;grid-template-columns:36px 1fr;gap:12px;padding:20px 0;border-right:0;border-top:1px solid #c9c0b6}.consign-steps article>span{margin:0;font-size:19px}.consign-steps h3{font-size:19px}.consign-steps p{font-size:14px}
          .consign-cta{padding:72px 22px}.consign-cta h2{font-size:43px}.consign-footer{flex-wrap:wrap;justify-content:center;text-align:center;padding:20px 15px}.consign-footer span{width:100%;order:3}
        }
      `}</style>
    </main>
  );
}
