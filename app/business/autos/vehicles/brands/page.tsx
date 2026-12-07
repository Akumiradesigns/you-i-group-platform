"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Vehicle = { id:string; make:string; model:string; year:number; condition:string; priceKobo:string; images:{url:string;altText:string|null}[] };
const brands = [
  { name:"Mercedes-Benz", match:["mercedes"] },
  { name:"Range Rover", match:["range rover","land rover"] },
  { name:"Lexus", match:["lexus"] },
  { name:"Toyota", match:["toyota"] },
  { name:"Jetour", match:["jetour"] },
  { name:"Mitsubishi", match:["mitsubishi"] },
  { name:"Kia", match:["kia"] },
  { name:"Honda", match:["honda"] },
  { name:"Nissan", match:["nissan"] },
  { name:"Ferrari", match:["ferrari"] },
  { name:"Lamborghini", match:["lamborghini"] },
  { name:"Hyundai", match:["hyundai"] },
  { name:"Audi", match:["audi"] },
  { name:"BMW", match:["bmw"] },
  { name:"Porsche", match:["porsche"] },
  { name:"AVATR", match:["avatr","avatar"] },
  { name:"Bentley", match:["bentley"] },
  { name:"Rolls-Royce", match:["rolls-royce","rolls royce","rollsroyce"] },
  { name:"Bugatti", match:["bugatti"] }
];
const norm=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,"");
const brandImages:Record<string,string> = {
 "Mercedes-Benz":"/autos-media/mercedes-benz.jpg.PNG",
 "Range Rover":"/autos-media/range-rover.jpg.jpg",
 "Lexus":"/autos-media/lexus.jpg.jpg",
 "Toyota":"/autos-media/toyota.jpg.jpg",
 "Jetour":"/autos-media/jetour.jpg.jpg",
 "Mitsubishi":"/autos-media/mitsubishi.jpg.jpg",
 "Kia":"/autos-media/kia.jpg.jpg",
 "Honda":"/autos-media/honda.jpg.jpg",
 "Nissan":"/autos-media/nissan.jpg.jpg",
 "Ferrari":"/autos-media/ferrari.jpg.jpg",
 "Lamborghini":"/autos-media/lamborghini.jpg.PNG",
 "Hyundai":"/autos-media/hyundai.jpg.jpg",
 "Audi":"/autos-media/audi.jpg.jpg",
 "BMW":"/autos-media/bmw.jpg.jpg",
 "Porsche":"/autos-media/porsche.jpg.jpg",
 "AVATR":"/autos-media/avatr.jpg.jpg",
 "Bentley":"/autos-media/bentley.jpg.PNG",
 "Rolls-Royce":"/autos-media/rolls-royce.jpg.PNG",
 "Bugatti":"/autos-media/bugatti.jpg.jpg"
};
function inCollection(v:Vehicle, c:string) {
 const x=norm(v.condition||"");
 if(!c || c==="ALL") return true;
 if(c==="BRAND_NEW") return x.includes("brandnew") || x==="new" || x.includes("preorder");
 if(c==="FOREIGN_USED") return x.includes("foreignused") || x.includes("foreign");
 if(c==="NIGERIAN_USED") return x.includes("nigerianused") || x.includes("nigerian");
 return x.includes("used") || x.includes("foreign") || x.includes("nigerian");
}
export default function AutosBrandGallery() {
 const [vehicles,setVehicles]=useState<Vehicle[]>([]);
 const [loading,setLoading]=useState(true);
 const [collection,setCollection]=useState("BRAND_NEW");
 const [locked,setLocked]=useState(false);
 useEffect(()=>{ const q=new URLSearchParams(window.location.search); const requested=q.get("condition"); const browseAll=q.get("browse")==="all"; setLocked(Boolean(requested)&&!browseAll); setCollection(browseAll?"BRAND_NEW":requested||"BRAND_NEW"); },[]);
 useEffect(()=>{let live=true;fetch("/api/vehicles?business=autos",{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error();return r.json();}).then(d=>{if(live)setVehicles(d.vehicles||[]);}).catch(()=>{if(live)setVehicles([]);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false};},[]);
 const filtered=useMemo(()=>vehicles.filter(v=>inCollection(v,collection)),[vehicles,collection]);
 const title=collection==="BRAND_NEW"?"Brand New & Pre-Order":collection==="FOREIGN_USED"?"Foreign Used":collection==="NIGERIAN_USED"?"Nigerian Used":"Pre-Owned Collection";
 const hrefFor=(brand:string)=>"/business/autos/vehicles/brands/"+encodeURIComponent(brand.toLowerCase().replace(/[^a-z0-9]+/g,"-"))+"?condition="+collection;
 return <main id="autos-brand-gallery">
  <header className="bg-header"><Link href="/business/autos">← YOU &amp; I AUTOS</Link><span>YOU &amp; I <i>AUTOS</i></span><a href="https://wa.me/2349162534308" target="_blank" rel="noreferrer">PERSONAL ASSISTANCE ↗</a></header>
  <section className="bg-intro"><p>THE YOU &amp; I COLLECTION</p><h1>Explore by brand.</h1><div className="bg-subtitle">{title}<span>{loading?"—":filtered.length+" VEHICLES"}</span></div><p>{locked ? "Browse the brands below. Select any brand card to view the vehicles available in this collection." : "Choose a vehicle collection below, then select any brand card to explore its available vehicles."}</p>
   {locked ? <div className="bg-collection-lock" aria-label="Selected vehicle collection">{title} · COLLECTION ONLY</div> : <nav className="bg-collection-tabs" aria-label="Choose vehicle collection">{[{id:"BRAND_NEW",label:"Brand New & Pre-Order"},{id:"FOREIGN_USED",label:"Foreign Used"},{id:"NIGERIAN_USED",label:"Nigerian Used"}].map(tab=><button type="button" key={tab.id} className={collection===tab.id?"active":""} aria-pressed={collection===tab.id} onClick={()=>setCollection(tab.id)}>{tab.label}</button>)}</nav>}
  </section>
  <section className="bg-brand-list" aria-label="Vehicle brands">{brands.map(b=>{const all=vehicles.filter(v=>b.match.some(m=>norm(v.make).includes(norm(m))||norm(m).includes(norm(v.make))));const inSet=filtered.filter(v=>b.match.some(m=>norm(v.make).includes(norm(m))||norm(m).includes(norm(v.make))));const source=inSet.find(v=>v.images?.some(i=>i.url))||all.find(v=>v.images?.some(i=>i.url));const image=source?.images?.find(i=>i.url);const displayImage=brandImages[b.name];return <Link className="bg-brand-card" href={hrefFor(b.name)} key={b.name} aria-label={"Explore "+b.name+" vehicles"}><h2>{b.name}</h2><span className="bg-feature">{displayImage?<img src={displayImage} alt={b.name+" brand display"}/>:image?.url?<img src={image.url} alt={image.altText||b.name+" vehicle"}/>:<span className="bg-fallback"><span>YOU &amp; I AUTOS</span><strong>{b.name}</strong></span>}</span><span className="bg-view-more">View More <span>→</span></span></Link>})}</section>
  <footer className="bg-footer"><Link href="/business/autos">BACK TO AUTOS HOME</Link><span>SELECT YOUR BRAND. DISCOVER YOUR DRIVE.</span><a href="https://wa.me/2349162534308" target="_blank" rel="noreferrer">SPEAK WITH OUR TEAM ↗</a></footer>
  <style jsx global>{`
   #autos-brand-gallery{width:100%;max-width:100%;overflow-x:hidden}
   #autos-brand-gallery .bg-brand-list{width:100%;max-width:1050px;margin:0 auto;padding:24px clamp(16px,5vw,76px) 70px;display:flex;flex-direction:column;gap:42px;background:#f8f8f6}
   #autos-brand-gallery .bg-brand-card{display:flex;flex-direction:column;align-items:center;min-width:0;width:100%;background:transparent}
   #autos-brand-gallery .bg-brand-card h2{font:700 clamp(19px,2.4vw,27px)/1.3 "Avenir Next","Montserrat",sans-serif;text-align:center;margin:0 0 18px;color:#171a17}
   #autos-brand-gallery .bg-feature{position:relative;display:block;width:100%;aspect-ratio:1.65;overflow:hidden;background:#e7e8e3}
   #autos-brand-gallery .bg-feature img{display:block;width:100%;height:100%;max-width:100%;object-fit:cover}
   #autos-brand-gallery .bg-fallback{position:absolute;inset:0;width:100%;height:100%;display:flex;flex-direction:column;justify-content:flex-end;padding:22px;background:linear-gradient(145deg,#d9d9d4,#a9aaa3 58%,#555b55);color:#fff}
   #autos-brand-gallery .bg-view-more{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-width:180px;margin:18px auto 0;padding:13px 24px;background:#e8752d;color:#fff!important;font-size:16px;font-weight:600;letter-spacing:.2px}
   #autos-brand-gallery .bg-view-more span{font-size:20px}
   #autos-brand-gallery .bg-brand-arrow,#autos-brand-gallery .bg-card-meta{display:none!important}
   #autos-brand-gallery .bg-brand-card{display:block;min-width:0;width:100%;background:transparent}
   #autos-brand-gallery .bg-brand-card{cursor:pointer}
   #autos-brand-gallery .bg-brand-card:focus-visible{outline:2px solid #a88960;outline-offset:5px}
   #autos-brand-gallery .bg-brand-card:hover .bg-feature img{transform:scale(1.025)}
   #autos-brand-gallery .bg-feature{position:relative;display:block;width:100%;aspect-ratio:1.28;min-height:220px;overflow:hidden;background:#e7e8e3}
   #autos-brand-gallery .bg-feature img{display:block;width:100%;height:100%;max-width:100%;object-fit:cover}
   #autos-brand-gallery .bg-fallback{width:100%;height:100%;display:flex;flex-direction:column;justify-content:flex-end;padding:22px;background:linear-gradient(145deg,#d9d9d4,#a9aaa3 58%,#555b55);color:#fff}
   #autos-brand-gallery .bg-brand-arrow{position:absolute;right:14px;bottom:14px;width:38px;height:38px;display:grid;place-items:center;background:#fff;color:#202722;font-size:20px}
   #autos-brand-gallery .bg-brand-card h2{font:600 clamp(16px,2vw,22px)/1.3 Georgia,serif;margin:13px 0 8px}
   #autos-brand-gallery .bg-card-meta{display:flex;align-items:center;justify-content:space-between;gap:12px}
   #autos-brand-gallery .bg-card-meta>span{font-size:9px;letter-spacing:1px;color:#8b8f88}
   #autos-brand-gallery .bg-card-meta a{font-size:11px;color:#9b754e;white-space:nowrap}
   #autos-brand-gallery .bg-card-meta b{font-size:16px;margin-left:8px}
   @media(max-width:700px){#autos-brand-gallery .bg-brand-list{gap:30px;padding:20px 14px 45px}#autos-brand-gallery .bg-brand-card h2{font-size:19px;margin-bottom:12px}#autos-brand-gallery .bg-feature{aspect-ratio:1.25}#autos-brand-gallery .bg-fallback{padding:13px}#autos-brand-gallery .bg-view-more{min-width:165px;margin-top:13px;padding:12px 20px;font-size:15px}}

   #autos-brand-gallery{min-height:100vh;background:#f8f8f6;color:#171a17;font-family:"Avenir Next","Montserrat","Helvetica Neue",sans-serif}
   #autos-brand-gallery *{box-sizing:border-box}
   #autos-brand-gallery a{text-decoration:none;color:inherit}
   .bg-header{height:70px;padding:0 clamp(18px,5vw,76px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;border-bottom:1px solid #e5e5df;background:#fff}
   .bg-header>a,.bg-header>a:last-child{font-size:10px;letter-spacing:1.3px;font-weight:700;color:#777}
   .bg-header>span{font-size:15px;letter-spacing:3px;font-weight:800}.bg-header>span i{font-style:normal;font-weight:400}
   .bg-header>a:last-child{justify-self:end;color:#98784e}
   .bg-intro{padding:clamp(38px,6vw,76px) clamp(20px,8vw,120px) 30px;background:#fff}
   .bg-intro>p:first-child{font-size:10px;letter-spacing:2px;color:#9b7a50;font-weight:700;margin:0 0 13px}
   .bg-intro h1{font:400 clamp(42px,6vw,72px)/1.04 Georgia,serif;letter-spacing:-1.8px;margin:0}
   .bg-subtitle{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:15px;font-size:16px;font-weight:700}
   .bg-subtitle span{font-size:10px;letter-spacing:1px;color:#8a908a}
   .bg-intro>p:nth-of-type(2){color:#737a74;font-size:14px;line-height:1.7;margin:9px 0 0}
   .bg-collection-lock{display:inline-flex;align-items:center;margin-top:23px;padding:10px 15px;border-left:2px solid #a88960;background:#f5f3ef;color:#6f604b;font-size:10px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase}\n   #autos-brand-gallery .bg-collection-tabs{display:flex;flex-wrap:wrap;gap:10px;margin-top:23px}\n   #autos-brand-gallery .bg-collection-tabs button{appearance:none;border:1px solid #d8d6d0;background:#fff;color:#343a35;padding:12px 17px;min-height:44px;font:600 11px/1.3 "Avenir Next","Montserrat",sans-serif;letter-spacing:.45px;cursor:pointer}\n   #autos-brand-gallery .bg-collection-tabs button.active{background:#202722;border-color:#202722;color:#fff}\n   #autos-brand-gallery .bg-collection-tabs button:focus-visible{outline:2px solid #a88960;outline-offset:3px}
   .bg-grid{max-width:1500px;margin:0 auto;padding:30px clamp(16px,5vw,76px) 70px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:30px 22px}
   .bg-card{min-width:0;display:block}
   .bg-photo{position:relative;aspect-ratio:1.28;background:#e9eae6;overflow:hidden}
   .bg-photo img{width:100%;height:100%;display:block;object-fit:cover;transition:transform .5s}
   .bg-card:hover .bg-photo img{transform:scale(1.035)}
   .bg-fallback{height:100%;display:flex;flex-direction:column;justify-content:flex-end;padding:22px;background:linear-gradient(145deg,#d9d9d4,#a9aaa3 58%,#555b55);color:#fff}
   .bg-fallback span{font-size:9px;letter-spacing:2px;opacity:.8}.bg-fallback strong{font:400 clamp(22px,3vw,36px) Georgia,serif;margin-top:8px}
   .bg-arrow{position:absolute;right:13px;bottom:13px;width:35px;height:35px;display:grid;place-items:center;background:#fff;color:#202722;font-size:18px}
   .bg-card-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 1px 0}
   .bg-card-foot h2{font-size:clamp(15px,1.6vw,20px);font-weight:600;margin:0}
   .bg-card-foot>span{font-size:9px;letter-spacing:.6px;color:#8b7659;white-space:nowrap}.bg-card-foot b{font-size:14px;margin-left:6px}
   .bg-footer{padding:25px clamp(18px,5vw,76px);background:#202722;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
   .bg-footer a,.bg-footer span{font-size:9px;letter-spacing:1.1px;color:#d4c4ac}
   @media(max-width:700px){#autos-brand-gallery .bg-collection-tabs{display:grid;grid-template-columns:1fr;gap:8px}#autos-brand-gallery .bg-collection-tabs button{width:100%;text-align:left;padding:13px 15px}.bg-header{height:58px;padding:0 14px}.bg-header>span{font-size:11px;letter-spacing:1.3px}.bg-header>a,.bg-header>a:last-child{font-size:8px;letter-spacing:.5px}.bg-intro{padding:35px 17px 22px}.bg-intro h1{font-size:43px}.bg-subtitle{font-size:14px}.bg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 12px;padding:20px 12px 45px}.bg-photo{aspect-ratio:1.05}.bg-card-foot{align-items:flex-start;flex-direction:column;gap:5px}.bg-card-foot h2{font-size:15px}.bg-card-foot>span{font-size:8px}.bg-fallback{padding:13px}.bg-footer{padding:22px 16px}}
  `}</style>
 </main>;
}
