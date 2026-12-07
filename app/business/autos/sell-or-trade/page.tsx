import Link from "next/link";

const whatsapp = "https://wa.me/2349162534308?text=Hello%20You%20%26%20I%20Autos%2C%20I%20would%20like%20to%20sell%20or%20trade%20in%20my%20vehicle.";

export default function SellOrTradePage() {
  return (
    <main className="sell-trade-page">
      <header><Link href="/business/autos">YOU <i>&amp;</i> I <b>AUTOS</b></Link><nav><Link href="/">Group Home</Link><Link href="/business/autos">Autos Home</Link></nav></header>
      <section className="sell-trade-hero">
        <div className="shade" />
        <div className="copy"><span>YOU &amp; I AUTOS · SELL OR TRADE</span><h1>Ready to sell your car<br/><i>or exchange it?</i></h1><p>You &amp; I Autos gives you the opportunity to sell your current vehicle or trade it in towards another vehicle of your choice.</p></div>
      </section>
      <section className="sell-trade-content">
        <p className="eyebrow">TWO WAYS TO MAKE YOUR MOVE</p><h2>Choose how you want to move forward.</h2>
        <div className="options">
          <article><span>01</span><h3>Sell Your Car</h3><p>Have a vehicle you no longer need or want to sell? Get in touch with us to discuss selling it through You &amp; I Autos.</p></article>
          <article><span>02</span><h3>Trade In Your Car</h3><p>Want a different vehicle? You can offer your current car as part payment towards another vehicle available through You &amp; I Autos.</p></article>
        </div>
        <div className="steps"><p className="eyebrow">HOW TO GET STARTED</p><p><b>01</b> Contact us on WhatsApp.</p><p><b>02</b> Share your vehicle details and what you intend to do.</p><p><b>03</b> Our team will discuss the next steps with you.</p></div>
        <a className="whatsapp" href={whatsapp} target="_blank" rel="noreferrer">LET’S DISCUSS YOUR VEHICLE <span>↗</span></a>
        <p className="number">WhatsApp · +234 916 253 4308</p>
      </section>
      <footer><Link href="/business/autos">YOU &amp; I AUTOS</Link><Link href="/">YOU &amp; I GROUP OF COMPANIES</Link></footer>
      <style>{`
        .sell-trade-page{min-height:100vh;background:#090a0b;color:#f7f4ef;font-family:Arial,Helvetica,sans-serif}.sell-trade-page *{box-sizing:border-box}
        .sell-trade-page header{height:68px;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(20px,6vw,80px);border-bottom:1px solid #ffffff20}
        .sell-trade-page header>a,.sell-trade-page footer a{color:#fff;text-decoration:none;letter-spacing:2px;font-size:13px}.sell-trade-page header i{font-family:Georgia,serif;font-weight:400}.sell-trade-page header b{font-size:9px;letter-spacing:3px;margin-left:8px}.sell-trade-page nav{display:flex;gap:24px}.sell-trade-page nav a{color:#ddd;text-decoration:none;font-size:12px}
        .sell-trade-hero{height:390px;position:relative;display:flex;align-items:center;background:#17191b url('/autos-media/sell-or-trade.png.PNG?v=20261207-2') center 55%/cover no-repeat}.sell-trade-hero .shade{position:absolute;inset:0;background:linear-gradient(90deg,#070809eF,#07080999 55%,#07080922)}.sell-trade-hero .copy{position:relative;margin-left:clamp(24px,10vw,140px);max-width:600px}.sell-trade-hero span,.eyebrow{font-size:10px;letter-spacing:2.4px;color:#c5a48a}.sell-trade-hero h1{font:400 clamp(42px,6vw,64px)/1.05 Georgia,serif;margin:17px 0}.sell-trade-hero h1 i{color:#d0b49e;font-weight:400}.sell-trade-hero p{font-size:14px;line-height:1.7;color:#e0ddd8}
        .sell-trade-content{max-width:960px;margin:auto;padding:62px 26px 70px}.sell-trade-content h2{font:400 clamp(30px,4vw,42px)/1.18 Georgia,serif;margin:12px 0 32px}.options{display:grid;grid-template-columns:1fr 1fr;gap:22px}.options article{background:#141516;border:1px solid #ffffff18;padding:25px}.options article>span{color:#bd9b80;font-size:11px;letter-spacing:2px}.options h3{font:400 25px Georgia,serif;margin:15px 0 10px}.options p,.steps p{font-size:14px;line-height:1.75;color:#c5c1bc}.steps{margin:38px 0 30px}.steps .eyebrow{margin-bottom:15px}.steps p:not(.eyebrow){border-bottom:1px solid #ffffff18;padding:10px 0;margin:0}.steps b{color:#c5a48a;margin-right:14px;font-size:11px}.whatsapp{display:inline-flex;align-items:center;gap:24px;background:#c3a187;color:#101010;text-decoration:none;padding:16px 22px;font-size:11px;letter-spacing:1.4px;font-weight:700}.number{font-size:12px;color:#aaa;margin-top:14px}.sell-trade-page footer{border-top:1px solid #ffffff18;padding:24px clamp(20px,6vw,80px);display:flex;justify-content:space-between;gap:15px}.sell-trade-page footer a{font-size:9px;color:#aaa}
        @media(max-width:600px){.sell-trade-page header{padding:0 17px}.sell-trade-page nav{gap:12px}.sell-trade-page nav a{font-size:10px}.sell-trade-hero{height:350px}.sell-trade-hero .copy{margin:0 24px}.options{grid-template-columns:1fr}.sell-trade-content{padding:48px 20px 55px}.sell-trade-page footer{padding:20px 16px}.sell-trade-page footer a{font-size:8px;letter-spacing:1px}}
      `}</style>
    </main>
  );
}
