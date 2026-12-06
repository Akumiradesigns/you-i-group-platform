"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const AUTOS_ADMIN = "https://you-i-group-admin-production.up.railway.app";

type VehicleFilm = { id:string; title:string; category:string; description:string; src:string; poster?:string|null; contentType?:string };

export default function AutosVideoGalleryPage() {
  const [vehicleVideos,setVehicleVideos] = useState<VehicleFilm[]>([]);
  const [loading,setLoading] = useState(true);
  const [playingFilm,setPlayingFilm] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetch(AUTOS_ADMIN + "/api/public/autos-film-collection", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("Film collection unavailable"); return response.json(); })
      .then(data => { if (active) setVehicleVideos((data.films || []).map((film:VehicleFilm) => ({...film,src:AUTOS_ADMIN+film.src}))); })
      .catch(() => { if (active) setVehicleVideos([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return (
    <main className="autos-film-page">
      <section className="av-hero">
        <div className="av-hero-image" />
        <div className="av-hero-shade" />
        <div className="av-topbar">
          <Link href="/business/autos" className="av-back">← <span>You &amp; I Autos</span></Link>
          <span className="av-brand">YOU &amp; I <b>AUTOS</b></span>
        </div>
        <div className="av-hero-copy">
          <p className="av-kicker">THE YOU &amp; I AUTOS FILM COLLECTION</p>
          <h1>See every detail.<br /><em>Feel every drive.</em></h1>
          <p>Vehicle showcases, walkarounds and visual stories from You &amp; I Autos.</p>
          <a href="#av-films" className="av-hero-link">EXPLORE THE FILMS <span>↓</span></a>
        </div>
      </section>

      <section className="av-library" id="av-films">
        <div className="av-library-heading">
          <div>
            <p className="av-kicker-dark">WATCH THE COLLECTION</p>
            <h2>Featured <em>films</em></h2>
            <span className="av-subtitle">A closer look at the vehicles we bring to you.</span>
          </div>
          <span className="av-count">{loading ? "—" : String(vehicleVideos.length).padStart(2, "0")} FILM{vehicleVideos.length === 1 ? "" : "S"}</span>
        </div>

        <div className="av-film-grid">
          {vehicleVideos.map((video, index) => (
            <article className="av-film-card" key={video.src}>
              <div className="av-film-player">
                {playingFilm === video.id ? (
                  <video key={video.id + "-playing"} className="av-film-active" controls autoPlay playsInline preload="auto" aria-label={video.title}>
                    <source src={video.src} type={video.contentType || "video/mp4"} />
                    Your browser does not support this video.
                  </video>
                ) : (
                  <button className="av-film-preview" type="button" onClick={() => setPlayingFilm(video.id)} aria-label={`View full video: ${video.title}`}>
                    <video className="av-film-preview-video" muted autoPlay loop playsInline preload="auto" controls={false} disablePictureInPicture disableRemotePlayback controlsList="nodownload noplaybackrate noremoteplayback" aria-hidden="true"
                      onLoadedData={(event) => { const player = event.currentTarget; player.muted = true; if (player.currentTime === 0) { try { player.currentTime = 0.1; } catch {} } void player.play().catch(() => {}); }}
                      onCanPlay={(event) => { const player = event.currentTarget; player.muted = true; void player.play().catch(() => {}); }}>
                      <source src={video.src} type={video.contentType || "video/mp4"} />
                    </video>
                  </button>
                )}
                {playingFilm !== video.id ? (
                  <button className="av-film-view" type="button" onClick={() => setPlayingFilm(video.id)}>VIEW FULL VIDEO <span>↗</span></button>
                ) : null}
                <span className="av-film-index">FILM {String(index + 1).padStart(2, "0")}</span>
              </div>
              <div className="av-film-info">
                {video.category && <p>{video.category}</p>}
                <h3>{video.title}</h3>
                <span>{video.description}</span>
              </div>
            </article>
          ))}
        </div>
        {loading ? <div className="av-gallery-note"><span className="av-note-line" /><p>Loading the latest vehicle films…</p></div> : !vehicleVideos.length ? <div className="av-gallery-note"><span className="av-note-line" /><p>New vehicle films will appear here as they are uploaded by You &amp; I Autos.</p></div> : null}
      </section>

      <section className="av-bottom-cta">
        <p className="av-kicker">READY TO FIND YOUR NEXT VEHICLE?</p>
        <h2>Let’s get you <em>moving.</em></h2>
        <Link href="/business/autos#autos-vehicles">BROWSE AVAILABLE VEHICLES <span>↗</span></Link>
      </section>

      <style>{`
        .autos-film-page{background:#f4f3f0;color:#17191c;min-height:100vh;font-family:Arial,Helvetica,sans-serif}
        .autos-film-page *{box-sizing:border-box}
        .av-hero{position:relative;min-height:530px;background:#090b0e;color:#fff;overflow:hidden;display:flex;flex-direction:column}
        .av-hero-image{position:absolute;inset:0;background-image:url("/autos-media/IMG_9850.jpeg");background-size:cover;background-position:center 48%;transform:scale(1.015)}
        .av-hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.82) 0%,rgba(0,0,0,.53) 54%,rgba(0,0,0,.2) 100%),linear-gradient(0deg,rgba(0,0,0,.5),transparent 55%)}
        .av-topbar{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;padding:25px clamp(22px,6vw,86px);border-bottom:1px solid rgba(255,255,255,.2)}
        .av-back{color:#fff!important;text-decoration:none;font-size:14px;letter-spacing:.2px}
        .av-back span{margin-left:8px}
        .av-brand{font-size:13px;letter-spacing:2.5px;font-weight:700}
        .av-brand b{color:#d52c39}
        .av-hero-copy{position:relative;z-index:1;padding:76px clamp(22px,8vw,116px) 78px;max-width:950px}
        .av-kicker{font-size:11px;letter-spacing:3px;font-weight:700;color:#e2a0a4;margin:0 0 20px}
        .av-hero-copy h1{font-size:clamp(42px,7vw,78px);line-height:.99;letter-spacing:-2.5px;margin:0 0 22px;font-weight:750}
        .av-hero-copy h1 em,.av-library-heading h2 em,.av-bottom-cta h2 em{font-family:Georgia,serif;font-weight:400}
        .av-hero-copy>p:not(.av-kicker){max-width:560px;color:#e1e2e3;font-size:17px;line-height:1.7;margin:0 0 30px}
        .av-hero-link{display:inline-flex;align-items:center;gap:28px;color:#fff!important;text-decoration:none;background:#b51f2a;padding:17px 22px;font-size:11px;font-weight:700;letter-spacing:1.7px}
        .av-hero-link span{font-size:17px}
        .av-library{padding:68px clamp(18px,7vw,100px) 76px;max-width:1500px;margin:0 auto}
        .av-library-heading{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:30px}
        .av-kicker-dark{font-size:11px;letter-spacing:2.5px;font-weight:700;color:#b51f2a;margin:0 0 12px}
        .av-library-heading h2{font-size:clamp(32px,4.5vw,48px);letter-spacing:-1.3px;margin:0 0 10px}
        .av-subtitle{font-size:15px;line-height:1.6;color:#686d72}
        .av-count{font-size:11px;letter-spacing:1.8px;color:#73777b;border-bottom:1px solid #b51f2a;padding-bottom:8px;white-space:nowrap}
        .av-film-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}
        .av-film-card{background:#fff;border:1px solid #e4e2de;min-width:0;box-shadow:0 12px 34px rgba(20,20,20,.055)}
        .av-film-player{position:relative;background:#f4f3f0;overflow:hidden}
        .av-film-preview{position:relative;display:block;width:100%;height:auto;padding:0;border:0;background:#f4f3f0;cursor:pointer;overflow:hidden}
        .av-film-preview-video,.av-film-active{display:block;width:100%;height:auto;max-height:none;object-fit:contain;object-position:center;background:transparent}
        .av-film-preview-video{pointer-events:none;outline:0}
        .av-film-preview:hover{outline:2px solid rgba(181,31,42,.55);outline-offset:-2px}
        .av-film-view{display:flex;align-items:center;justify-content:center;gap:14px;width:100%;min-height:62px;padding:19px 22px;border:0;border-top:1px solid #8f1720;background:#b51f2a;color:#fff;cursor:pointer;font-size:13px;font-weight:800;letter-spacing:1.9px;transition:background .2s ease,transform .2s ease;box-shadow:0 5px 16px rgba(181,31,42,.2)}
        .av-film-view:hover{background:#8f1720;color:#fff;transform:translateY(-1px)}
        .av-film-view span{font-size:16px}
        .av-film-active{background:transparent}
        .av-film-index{position:absolute;top:14px;left:14px;background:rgba(0,0,0,.68);color:#fff;padding:8px 10px;font-size:10px;letter-spacing:1.8px;pointer-events:none}
        .av-film-info{padding:23px 25px 26px}
        .av-film-info>p{font-size:10px;font-weight:700;letter-spacing:2.2px;color:#b51f2a;margin:0 0 10px}
        .av-film-info h3{font-size:23px;line-height:1.25;margin:0 0 10px;letter-spacing:-.4px}
        .av-film-info>span{font-size:14px;color:#686d72;line-height:1.7}
        .av-gallery-note{display:flex;align-items:center;gap:15px;margin-top:28px;color:#73777b;font-size:13px}
        .av-note-line{width:34px;height:2px;background:#b51f2a;flex:none}
        .av-gallery-note p{margin:0}
        .av-bottom-cta{background:#111417;color:#fff;padding:52px clamp(22px,7vw,100px) 58px;text-align:center}
        .av-bottom-cta .av-kicker{margin-bottom:12px}
        .av-bottom-cta h2{font-size:clamp(30px,4.5vw,48px);margin:0 0 24px;letter-spacing:-1px}
        .av-bottom-cta>a{display:inline-flex;align-items:center;gap:24px;padding:16px 22px;border:1px solid rgba(255,255,255,.6);color:#fff!important;text-decoration:none;font-size:10px;font-weight:700;letter-spacing:1.6px}
        .av-bottom-cta>a span{font-size:16px}
        @media(max-width:700px){
          .av-hero{min-height:500px}
          .av-topbar{padding:20px 20px}
          .av-brand{font-size:10px;letter-spacing:1.5px}
          .av-hero-copy{padding:86px 23px 65px}
          .av-hero-copy h1{font-size:clamp(42px,11vw,60px);letter-spacing:-1.7px}
          .av-hero-copy>p:not(.av-kicker){font-size:15px;max-width:370px}
          .av-library{padding:43px 17px 52px}
          .av-library-heading{align-items:start}
          .av-library-heading h2{font-size:34px}
          .av-subtitle{font-size:13px}
          .av-count{font-size:9px}
          .av-film-grid{grid-template-columns:1fr;gap:18px}
          .av-film-info{padding:18px 19px 21px}\n          .av-film-view{min-height:64px;font-size:13px;letter-spacing:1.6px}
          .av-film-info h3{font-size:20px}
          .av-bottom-cta{padding:42px 20px 48px}
        }
      `}</style>
    </main>
  );
}
