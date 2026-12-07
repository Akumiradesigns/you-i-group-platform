"use client";
import { useEffect,useMemo,useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
type Vehicle={id:string;make:string;model:string;year:number;trim?:string|null;vehicleType:string;condition:string;priceKobo:string;mileageKm?:number|null;transmission?:string|null;fuelType?:string|null;images:{url:string;altText:string|null}[]};
const norm=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,"");
const brands=[{slug:"mercedes-benz",name:"Mercedes-Benz",match:["mercedes"]},{slug:"range-rover",name:"Range Rover",match:["range rover","land rover"]},{slug:"lexus",name:"Lexus",match:["lexus"]},{slug:"toyota",name:"Toyota",match:["toyota"]},{slug:"jetour",name:"Jetour",match:["jetour"]},{slug:"mitsubishi",name:"Mitsubishi",match:["mitsubishi"]},{slug:"kia",name:"Kia",match:["kia"]},{slug:"honda",name:"Honda",match:["honda"]},{slug:"nissan",name:"Nissan",match:["nissan"]}];
function matches(v:Vehicle,c:string){const x=norm(v.condition||"");if(!c||c==="ALL")return true;if(c==="BRAND_NEW")return x.includes("brandnew")||x==="new"||x.includes("preorder");if(c==="FOREIGN_USED")return x.includes("foreignused")||x.includes("foreign");if(c==="NIGERIAN_USED")return x.includes("nigerianused")||x.includes("nigerian");return x.includes("used")||x.includes("foreign")||x.includes("nigerian");}
function price(v:string){const n=Number(v)/100;return Number.isFinite(n)?"₦"+n.toLocaleString("en-NG",{maximumFractionDigits:0}):"Contact for price";}
export default function AutosBrandVehicles(){
 const routeParams=useParams<{brand:string}>(); const searchParams=useSearchParams();
 const brandSlug=routeParams.brand;
 const brand=brands.find(b=>b.slug===brandSlug)||brands.find(b=>b.name.toLowerCase()===decodeURIComponent(brandSlug).replace(/-/g," "));
 const [vehicles,setVehicles]=useState<Vehicle[]>([]);const [loading,setLoading]=useState(true);const [indexes,setIndexes]=useState<Record<string,number>>({});
 const condition=searchParams.get("condition")||"BRAND_NEW";
 useEffect(()=>{let live=true;fetch("/api/vehicles?business=autos",{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error();return r.json();}).then(d=>{if(live)setVehicles(d.vehicles||[]);}).catch(()=>{if(live)setVehicles([]);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false};},[]);
 const filtered=useMemo(()=>vehicles.filter(v=>brand&&brand.match.some(m=>norm(v.make).includes(norm(m))||norm(m).includes(norm(v.make)))&&matches(v,condition)),[vehicles,brand,condition]);
 const title=condition==="BRAND_NEW"?"Brand New & Pre-Order":condition==="FOREIGN_USED"?"Foreign Used":condition==="NIGERIAN_USED"?"Nigerian Used":"Pre-Owned Collection";
 return <main id="autos-brand-vehicles"><header><Link href={"/business/autos/vehicles/brands?condition="+condition}>← ALL BRANDS</Link><span>YOU &amp; I <i>AUTOS</i></span><a href="https://wa.me/2349162534308" target="_blank" rel="noreferrer">PERSONAL ASSISTANCE ↗</a></header><section className="intro"><p>THE YOU &amp; I COLLECTION / {title.toUpperCase()}</p><h1>{brand?.name||"Vehicle Brand"}</h1><p>Explore available {brand?.name||"brand"} vehicles in our {title.toLowerCase()} collection.</p><strong>{loading?"—":filtered.length+" VEHICLES"}</strong></section>
 <section className="inventory">{loading?<p>Loading vehicles…</p>:filtered.length?<div className={filtered.length===1?"grid single":"grid"}>{filtered.map((v,i)=>{const image=v.images?.[indexes[v.id]??0];return <article key={v.id}><Link className="photo" href={"/business/autos/vehicles/"+encodeURIComponent(v.id)}>{image?.url?<img src={image.url} alt={image.altText||v.make+" "+v.model} onError={()=>setIndexes(s=>({...s,[v.id]:(s[v.id]??0)+1}))}/>:<div className="placeholder">YOU &amp; I AUTOS</div>}<span>{String(i+1).padStart(2,"0")} / {String(filtered.length).padStart(2,"0")}</span></Link><div className="details"><div><small>{v.year} • {v.vehicleType}</small><h2>{v.make} {v.model}</h2>{v.trim&&<p>{v.trim}</p>}</div><strong>{price(v.priceKobo)}</strong><div className="specs">{v.condition}{v.mileageKm!=null?" • "+v.mileageKm.toLocaleString("en-NG")+" KM":""}{v.transmission?" • "+v.transmission:""}{v.fuelType?" • "+v.fuelType:""}</div><Link className="view" href={"/business/autos/vehicles/"+encodeURIComponent(v.id)}>VIEW CAR <b>↗</b></Link></div></article>})}</div>:<div className="empty"><span>COLLECTION IN PROGRESS</span><h2>No {brand?.name||"brand"} vehicles are listed here yet.</h2><p>New listings will appear automatically when they are added to this collection.</p></div>}</section><footer><Link href="/business/autos">BACK TO AUTOS HOME</Link><Link href={"/business/autos/vehicles/brands?condition="+condition}>EXPLORE OTHER BRANDS</Link></footer>
 <style jsx global>{`
 #autos-brand-vehicles{min-height:100vh;background:#f5f3ef;color:#191b19;font-family:"Avenir Next","Montserrat","Helvetica Neue",sans-serif}#autos-brand-vehicles *{box-sizing:border-box}#autos-brand-vehicles a{text-decoration:none;color:inherit}
 #autos-brand-vehicles>header{height:72px;padding:0 clamp(18px,5vw,78px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;background:#111512;color:#f5f1e9;border-bottom:1px solid rgba(190,162,119,.35)}
 #autos-brand-vehicles>header a{font-size:10px;letter-spacing:1.3px;color:#c7b18e;font-weight:700}#autos-brand-vehicles>header span{font-size:15px;letter-spacing:3px;font-weight:800;color:#fff}#autos-brand-vehicles>header i{font-style:normal;font-weight:400;color:#d5c6ad}#autos-brand-vehicles>header a:last-child{justify-self:end}
 #autos-brand-vehicles .intro{position:relative;overflow:hidden;padding:clamp(42px,6vw,76px) clamp(20px,8vw,120px) 42px;background:radial-gradient(ellipse at 85% 15%,rgba(160,126,83,.2),transparent 38%),linear-gradient(115deg,#171c18,#252923 72%,#171b18);color:#f8f5ef;border-bottom:2px solid #a88960}
 #autos-brand-vehicles .intro:after{content:"";position:absolute;right:7%;top:16%;width:190px;height:190px;border:1px solid rgba(196,168,126,.18);border-radius:50%;box-shadow:0 0 0 22px rgba(196,168,126,.035),0 0 0 44px rgba(196,168,126,.025);pointer-events:none}
 #autos-brand-vehicles .intro>p:first-child{position:relative;z-index:1;font-size:10px;letter-spacing:2.5px;color:#c5a77c;font-weight:700;margin:0 0 15px}
 #autos-brand-vehicles h1{position:relative;z-index:1;font:400 clamp(43px,6vw,72px)/1.04 Georgia,serif;letter-spacing:-1.6px;margin:0 0 14px;color:#fff}
 #autos-brand-vehicles .intro>p:nth-of-type(2){position:relative;z-index:1;max-width:620px;font-size:15px;color:#d0d0c8;line-height:1.75;margin:0}
 #autos-brand-vehicles .intro>strong{position:absolute;z-index:1;right:clamp(20px,8vw,120px);bottom:42px;color:#d4b78d;font-size:11px;letter-spacing:1.5px}
 #autos-brand-vehicles .inventory{max-width:1500px;margin:auto;padding:30px clamp(16px,5vw,76px) 42px;background:#f5f3ef}
 #autos-brand-vehicles .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:30px 24px}\n #autos-brand-vehicles .grid.single{grid-template-columns:minmax(0,1fr)}\n #autos-brand-vehicles .grid.single article{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:0 28px;align-items:center;max-width:1120px;margin:0 auto;padding:16px}\n #autos-brand-vehicles .grid.single .photo{grid-row:1;grid-column:1;aspect-ratio:1.2}\n #autos-brand-vehicles .grid.single .details{grid-column:2;grid-row:1;align-content:center;padding:22px 8px}
 #autos-brand-vehicles article{min-width:0;background:#fff;border:1px solid #e7e1d7;padding:10px;box-shadow:0 12px 30px rgba(28,30,26,.045)}
 #autos-brand-vehicles .photo{display:block;position:relative;aspect-ratio:1.35;background:#fff;overflow:hidden}
 #autos-brand-vehicles .photo img{width:100%;height:100%;object-fit:contain;background:#fff;display:block;transition:transform .45s}
 #autos-brand-vehicles article:hover .photo img{transform:scale(1.025)}
 #autos-brand-vehicles .photo>span{position:absolute;left:12px;bottom:12px;background:rgba(255,255,255,.94);padding:8px 10px;font-size:9px;letter-spacing:1px;color:#555}
 #autos-brand-vehicles .placeholder{height:100%;display:grid;place-items:center;color:#8e9189;font-size:10px;letter-spacing:2px}
 #autos-brand-vehicles .details{display:grid;grid-template-columns:1fr auto;gap:10px;padding:16px 7px 7px}
 #autos-brand-vehicles .details small{font-size:10px;letter-spacing:1px;color:#9a805d}
 #autos-brand-vehicles .details h2{font:400 clamp(18px,2vw,25px)/1.2 Georgia,serif;margin:7px 0 0;color:#20241f}
 #autos-brand-vehicles .details p{margin:5px 0;color:#888;font-size:12px}
 #autos-brand-vehicles .details>strong{font-size:clamp(14px,1.5vw,18px);white-space:nowrap;color:#252a24}
 #autos-brand-vehicles .specs{grid-column:1/-1;padding:11px 0;border-top:1px solid #e9e5dd;border-bottom:1px solid #e9e5dd;color:#777d75;font-size:10px;letter-spacing:.4px}
 #autos-brand-vehicles .view{grid-column:1/-1;display:flex;justify-content:space-between;color:#98784f;font-size:10px;letter-spacing:1.2px;font-weight:700;padding:4px 0}
 #autos-brand-vehicles .empty{position:relative;isolation:isolate;overflow:hidden;max-width:920px;min-height:300px;margin:12px auto 0;padding:52px clamp(22px,6vw,70px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;background:linear-gradient(120deg,#202721,#30372f);border:1px solid #b59a72;box-shadow:0 18px 44px rgba(31,35,29,.12);color:#fff}
 #autos-brand-vehicles .empty:before{content:"";position:absolute;z-index:-1;right:-55px;bottom:-125px;width:360px;height:360px;border:1px solid rgba(203,177,139,.28);border-radius:50%;box-shadow:0 0 0 24px rgba(203,177,139,.045),0 0 0 50px rgba(203,177,139,.035)}
 #autos-brand-vehicles .empty>span{color:#c7a77b;font-size:10px;letter-spacing:2.4px;font-weight:700}
 #autos-brand-vehicles .empty h2{max-width:650px;font:400 clamp(30px,4vw,43px)/1.18 Georgia,serif;margin:17px 0 12px;color:#fff}
 #autos-brand-vehicles .empty p{max-width:560px;color:#d0d2cb;font-size:14px;line-height:1.7;margin:0}
 #autos-brand-vehicles .empty:after{content:"YOU & I  /  AUTOS";margin-top:30px;padding-top:15px;border-top:1px solid rgba(204,180,145,.35);width:100%;color:#c7b18e;font-size:9px;letter-spacing:2.2px}
 #autos-brand-vehicles footer{display:flex;justify-content:space-between;gap:16px;padding:18px clamp(18px,5vw,76px);background:#f5f3ef;color:#6d624f;border-top:1px solid #ded5c7}
 #autos-brand-vehicles footer a{font-size:10px;letter-spacing:1.2px;color:#8b7454}
 @media(max-width:620px){
  #autos-brand-vehicles>header{height:60px;padding:0 13px}#autos-brand-vehicles>header span{font-size:10px;letter-spacing:1.2px}#autos-brand-vehicles>header a{font-size:8px;letter-spacing:.5px}
  #autos-brand-vehicles .intro{padding:36px 18px 30px}#autos-brand-vehicles h1{font-size:45px;max-width:85%}#autos-brand-vehicles .intro>p:nth-of-type(2){font-size:13px;max-width:90%}#autos-brand-vehicles .intro>strong{position:static;display:inline-block;margin-top:18px}
  #autos-brand-vehicles .inventory{padding:20px 12px 28px}#autos-brand-vehicles .grid{gap:20px 11px}#autos-brand-vehicles article{padding:7px}#autos-brand-vehicles .photo{aspect-ratio:1.03}\n  #autos-brand-vehicles .grid.single article{display:block;max-width:100%;padding:9px}\n  #autos-brand-vehicles .grid.single .photo{aspect-ratio:1.25}\n  #autos-brand-vehicles .grid.single .details{display:grid;grid-template-columns:1fr;gap:9px;padding:15px 6px 7px}
  #autos-brand-vehicles .details{grid-template-columns:1fr;gap:7px;padding:11px 4px 5px}#autos-brand-vehicles .details h2{font-size:16px}#autos-brand-vehicles .details>strong{font-size:14px}#autos-brand-vehicles .specs{font-size:9px;line-height:1.5}
  #autos-brand-vehicles .empty{min-height:320px;margin:4px 0;padding:35px 23px}#autos-brand-vehicles .empty h2{font-size:32px}#autos-brand-vehicles .empty p{font-size:13px}
  #autos-brand-vehicles footer{padding:18px 14px}#autos-brand-vehicles footer a{font-size:8px;letter-spacing:.7px}
 }
 `}</style></main>;
}
