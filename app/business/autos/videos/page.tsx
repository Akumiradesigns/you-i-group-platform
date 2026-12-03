import Link from "next/link";

const videos = [
  {
    title: "You & I Autos — Vehicle Video",
    description: "Watch the vehicle presentation and explore more details.",
    src: "/autos-media/AQNBCbpmmksAah4TqOntew1RtaxjkMdMuzeyxj-ddac9qdQphTSNXD07xNIcFv9TgFtgxjH3XRqTKL_WA8ZhT7sJYoA9Qd0gXHlq1jBqwzzhpQ.mov",
    type: "video/quicktime",
  },
];

export default function AutosVideoGalleryPage() {
  return (
    <main className="autos-video-gallery">
      <header className="avg-header">
        <Link href="/business/autos" className="avg-back">← You &amp; I Autos</Link>
        <p className="avg-eyebrow">YOU &amp; I AUTOS · VIDEO COLLECTION</p>
        <h1>Vehicle <em>Video Gallery</em></h1>
        <p className="avg-intro">Explore vehicle videos, walkarounds and presentations from You &amp; I Autos.</p>
      </header>
      <section className="avg-content">
        <div className="avg-section-title"><div><p>WATCH &amp; EXPLORE</p><h2>Our vehicle videos</h2></div><span>{videos.length} video{videos.length === 1 ? "" : "s"}</span></div>
        <div className="avg-grid">
          {videos.map((video) => (
            <article className="avg-card" key={video.src}>
              <div className="avg-player"><video controls playsInline preload="metadata" aria-label={video.title}><source src={video.src} type={video.type} />Your browser does not support embedded videos.</video></div>
              <div className="avg-card-copy"><p>YOU &amp; I AUTOS</p><h3>{video.title}</h3><span>{video.description}</span></div>
            </article>
          ))}
        </div>
        <p className="avg-note">More vehicle videos will appear here as they are added to the gallery.</p>
      </section>
      <footer className="avg-footer"><Link href="/business/autos">← Back to Autos homepage</Link></footer>
      <style>{`
        .autos-video-gallery{min-height:100vh;background:#f5f5f3;color:#17191c;font-family:Arial,Helvetica,sans-serif}
        .avg-header{background:#101215;color:#fff;padding:38px clamp(22px,7vw,100px) 58px}
        .avg-back{display:inline-block;color:#fff;text-decoration:none;font-size:14px;margin-bottom:48px}
        .avg-eyebrow{color:#d7a2a5;font-size:11px;letter-spacing:2.5px;font-weight:700;margin:0 0 15px}
        .avg-header h1{font-size:clamp(38px,6vw,68px);line-height:1.05;margin:0 0 18px}
        .avg-header h1 em{font-family:Georgia,serif;font-weight:400}
        .avg-intro{max-width:620px;color:#d8dadd;font-size:16px;line-height:1.7;margin:0}
        .avg-content{padding:52px clamp(18px,6vw,88px) 70px}
        .avg-section-title{display:flex;justify-content:space-between;align-items:end;gap:18px;margin-bottom:24px}
        .avg-section-title p,.avg-card-copy>p{font-size:11px;letter-spacing:2px;font-weight:700;color:#b51f2a;margin:0 0 9px}
        .avg-section-title h2{font-size:clamp(26px,4vw,38px);margin:0}
        .avg-section-title>span{font-size:13px;color:#656a70}
        .avg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
        .avg-card{background:#fff;border:1px solid #e6e6e3;box-shadow:0 8px 24px #1616160a;min-width:0}
        .avg-player{background:#090a0c;aspect-ratio:16/9}
        .avg-player video{width:100%;height:100%;display:block;object-fit:contain}
        .avg-card-copy{padding:22px}
        .avg-card-copy h3{font-size:21px;margin:0 0 9px}
        .avg-card-copy>span{font-size:14px;color:#666d73;line-height:1.6}
        .avg-note{margin:26px 0 0;color:#62676c;font-size:14px}
        .avg-footer{padding:0 clamp(18px,6vw,88px) 48px}
        .avg-footer a{color:#b51f2a;text-decoration:none;font-weight:700}
        @media(max-width:680px){.avg-content{padding:34px 16px 52px}.avg-grid{grid-template-columns:1fr;gap:18px}.avg-card-copy{padding:17px}.avg-card-copy h3{font-size:19px}}
      `}</style>
    </main>
  );
}
