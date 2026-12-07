"use client";
import { useEffect,useMemo,useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
type Vehicle={id:string;make:string;model:string;year:number;trim?:string|null;vehicleType:string;condition:string;priceKobo:string;mileageKm?:number|null;transmission?:string|null;fuelType?:string|null;images:{url:string;altText:string|null}[]};
const norm=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,"");
const brands=[{slug:"mercedes-benz",name:"Mercedes-Benz",match:["mercedes"]},{slug:"range-rover",name:"Range Rover",match:["range rover","land rover"]},{slug:"lexus",name:"Lexus",match:["lexus"]},{slug:"toyota",name:"Toyota",match:["toyota"]},{slug:"jetour",name:"Jetour",match:["jetour"]},{slug:"mitsubishi",name:"Mitsubishi",match:["mitsubishi"]},{slug:"kia",name:"Kia",match:["kia"]},{slug:"honda",name:"Honda",match:["honda"]},{slug:"nissan",name:"Nissan",match:["nissan"]},{slug:"ferrari",name:"Ferrari",match:["ferrari"]},{slug:"lamborghini",name:"Lamborghini",match:["lamborghini"]},{slug:"hyundai",name:"Hyundai",match:["hyundai"]},{slug:"audi",name:"Audi",match:["audi"]},{slug:"bmw",name:"BMW",match:["bmw"]},{slug:"porsche",name:"Porsche",match:["porsche"]},{slug:"avatr",name:"AVATR",match:["avatr","avatar"]},{slug:"bentley",name:"Bentley",match:["bentley"]},{slug:"rolls-royce",name:"Rolls-Royce",match:["rolls-royce","rolls royce","rollsroyce"]},{slug:"bugatti",name:"Bugatti",match:["bugatti"]}];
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
 return <main id="autos-brand-vehicles"><header><Link href={"/business/autos/vehicles/brands?condition="+condition}>← ALL BRANDS</Link><span>YOU &amp; I <i>AUTOS</i></span><a href="https://wa.me/2349162534308" target="_blank" rel="noreferrer">PERSONAL ASSISTANCE ↗</a></header><section className="intro"><p>THE YOU &amp; I COLLECTION / {title.toUpperCase()}</p><h1>{brand?.name||"Vehicle Brand"}</h1><p>Explore available {brand?.name||"brand"} vehicles in our {title.toLowerCase()} collection.</p><strong>{loading?"—":filtered.length+(filtered.length===1?" VEHICLE":" VEHICLES")}</strong></section>
 <section className="inventory">{loading?<p>Loading vehicles…</p>:filtered.length?<div className="grid">{filtered.map((v,i)=>{const image=v.images?.[indexes[v.id]??0];return <article key={v.id}><Link className="photo" href={"/business/autos/vehicles/"+encodeURIComponent(v.id)}>{image?.url?<img src={image.url} alt={image.altText||v.make+" "+v.model} onError={()=>setIndexes(s=>({...s,[v.id]:(s[v.id]??0)+1}))}/>:<div className="placeholder">YOU &amp; I AUTOS</div>}<span>{String(i+1).padStart(2,"0")} / {String(filtered.length).padStart(2,"0")}</span></Link><div className="details"><div><small>{v.year} • {v.vehicleType}</small><h2>{v.make} {v.model}</h2>{v.trim&&<p>{v.trim}</p>}</div><strong>{price(v.priceKobo)}</strong><div className="specs">{v.condition}{v.mileageKm!=null?" • "+v.mileageKm.toLocaleString("en-NG")+" KM":""}{v.transmission?" • "+v.transmission:""}{v.fuelType?" • "+v.fuelType:""}</div><Link className="view" href={"/business/autos/vehicles/"+encodeURIComponent(v.id)}>VIEW CAR <b>↗</b></Link></div></article>})}</div>:<div className="empty"><span>COLLECTION IN PROGRESS</span><h2>No {brand?.name||"brand"} vehicles are listed here yet.</h2><p>New listings will appear automatically when they are added to this collection.</p></div>}</section><footer><Link href="/business/autos">BACK TO AUTOS HOME</Link><Link href={"/business/autos/vehicles/brands?condition="+condition}>EXPLORE OTHER BRANDS</Link></footer>
 <style jsx global>{`
 #autos-brand-vehicles{width:100%;min-height:100svh;display:flex;flex-direction:column;background:#fbfaf8;color:#171717;font-family:"Avenir Next","Montserrat","Helvetica Neue",sans-serif}#autos-brand-vehicles *{box-sizing:border-box}#autos-brand-vehicles a{text-decoration:none;color:inherit}
 #autos-brand-vehicles>header{height:72px;padding:0 clamp(18px,5vw,78px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;background:#090909;color:#f5f1e9;border-bottom:1px solid rgba(190,162,119,.35)}
 #autos-brand-vehicles>header a{font-size:10px;letter-spacing:1.3px;color:#c7b18e;font-weight:700}#autos-brand-vehicles>header span{font-size:15px;letter-spacing:3px;font-weight:800;color:#fff}#autos-brand-vehicles>header i{font-style:normal;font-weight:400;color:#d5c6ad}#autos-brand-vehicles>header a:last-child{justify-self:end}
 #autos-brand-vehicles .intro{position:relative;overflow:hidden;padding:clamp(42px,6vw,76px) clamp(20px,8vw,120px) 42px;background:radial-gradient(ellipse at 86% 12%,rgba(190,160,115,.16),transparent 36%),linear-gradient(115deg,#090909,#171717 72%,#0c0c0c);color:#f8f5ef;border-bottom:1px solid #b99a6b}
 #autos-brand-vehicles .intro:after{content:"";position:absolute;right:7%;top:16%;width:190px;height:190px;border:1px solid rgba(196,168,126,.18);border-radius:50%;box-shadow:0 0 0 22px rgba(196,168,126,.035),0 0 0 44px rgba(196,168,126,.025);pointer-events:none}
 #autos-brand-vehicles .intro>p:first-child{position:relative;z-index:1;font-size:10px;letter-spacing:2.5px;color:#c5a77c;font-weight:700;margin:0 0 15px}
 #autos-brand-vehicles h1{position:relative;z-index:1;font:400 clamp(43px,6vw,72px)/1.04 Georgia,serif;letter-spacing:-1.6px;margin:0 0 14px;color:#fff}
 #autos-brand-vehicles .intro>p:nth-of-type(2){position:relative;z-index:1;max-width:620px;font-size:15px;color:#d0d0c8;line-height:1.75;margin:0}
 #autos-brand-vehicles .intro>strong{position:absolute;z-index:1;right:clamp(20px,8vw,120px);bottom:42px;color:#d4b78d;font-size:11px;letter-spacing:1.5px}
 #autos-brand-vehicles .inventory{width:100%;max-width:1500px;flex:1 0 auto;margin:0 auto;padding:24px clamp(16px,5vw,76px) 26px;background:#fbfaf8}
 #autos-brand-vehicles .grid{display:grid;grid-template-columns:minmax(0,1fr);gap:38px;max-width:1180px;margin:0 auto}\n #autos-brand-vehicles article{width:100%;min-width:0;background:#fff;border:1px solid #e9e3d8;padding:0;box-shadow:0 12px 34px rgba(35,29,20,.055)}
 #autos-brand-vehicles .photo{display:block;position:relative;width:100%;aspect-ratio:16/9;max-height:650px;background:#fff;overflow:hidden}
 #autos-brand-vehicles .photo img{width:100%;height:100%;object-fit:contain;object-position:center;background:#fff;display:block;transition:transform .45s;padding:0}
 #autos-brand-vehicles article:hover .photo img{transform:scale(1.025)}
 #autos-brand-vehicles .photo>span{position:absolute;left:12px;bottom:12px;background:rgba(255,255,255,.94);padding:8px 10px;font-size:9px;letter-spacing:1px;color:#555}
 #autos-brand-vehicles .placeholder{height:100%;display:grid;place-items:center;color:#8e9189;font-size:10px;letter-spacing:2px}
 #autos-brand-vehicles .details{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:14px 20px;padding:22px 26px 18px}
 #autos-brand-vehicles .details small{font-size:10px;letter-spacing:1px;color:#9a805d}
 #autos-brand-vehicles .details h2{font:400 clamp(18px,2vw,25px)/1.2 Georgia,serif;margin:7px 0 0;color:#20241f}
 #autos-brand-vehicles .details p{margin:5px 0;color:#888;font-size:12px}
 #autos-brand-vehicles .details>strong{font-size:clamp(14px,1.5vw,18px);white-space:nowrap;color:#252a24}
 #autos-brand-vehicles .specs{grid-column:1/-1;padding:11px 0;border-top:1px solid #e9e5dd;border-bottom:1px solid #e9e5dd;color:#777d75;font-size:10px;letter-spacing:.4px}
 #autos-brand-vehicles .view{grid-column:1/-1;display:flex;justify-content:space-between;color:#98784f;font-size:10px;letter-spacing:1.2px;font-weight:700;padding:4px 0}
 #autos-brand-vehicles .empty{position:relative;isolation:isolate;overflow:hidden;max-width:920px;min-height:300px;margin:12px auto 0;padding:52px clamp(22px,6vw,70px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;background:linear-gradient(120deg,#101010,#252525);border:1px solid #b99a6b;box-shadow:0 18px 44px rgba(0,0,0,.12);color:#fff}
 #autos-brand-vehicles .empty:before{content:"";position:absolute;z-index:-1;right:-55px;bottom:-125px;width:360px;height:360px;border:1px solid rgba(203,177,139,.28);border-radius:50%;box-shadow:0 0 0 24px rgba(203,177,139,.045),0 0 0 50px rgba(203,177,139,.035)}
 #autos-brand-vehicles .empty>span{color:#c7a77b;font-size:10px;letter-spacing:2.4px;font-weight:700}
 #autos-brand-vehicles .empty h2{max-width:650px;font:400 clamp(30px,4vw,43px)/1.18 Georgia,serif;margin:17px 0 12px;color:#fff}
 #autos-brand-vehicles .empty p{max-width:560px;color:#d0d2cb;font-size:14px;line-height:1.7;margin:0}
 #autos-brand-vehicles .empty:after{content:"YOU & I  /  AUTOS";margin-top:30px;padding-top:15px;border-top:1px solid rgba(204,180,145,.35);width:100%;color:#c7b18e;font-size:9px;letter-spacing:2.2px}
 #autos-brand-vehicles footer{display:flex;justify-content:space-between;gap:16px;padding:18px clamp(18px,5vw,76px);margin-top:auto;background:#090909;color:#d6c4a7;border-top:1px solid #b99a6b}
 #autos-brand-vehicles footer a{font-size:10px;letter-spacing:1.2px;color:#d6c4a7}
 @media(max-width:620px){
  #autos-brand-vehicles>header{height:60px;padding:0 13px}#autos-brand-vehicles>header span{font-size:10px;letter-spacing:1.2px}#autos-brand-vehicles>header a{font-size:8px;letter-spacing:.5px}
  #autos-brand-vehicles .intro{padding:36px 18px 30px}#autos-brand-vehicles h1{font-size:45px;max-width:85%}#autos-brand-vehicles .intro>p:nth-of-type(2){font-size:13px;max-width:90%}#autos-brand-vehicles .intro>strong{position:static;display:inline-block;margin-top:18px}
  #autos-brand-vehicles .inventory{padding:18px 13px 24px}#autos-brand-vehicles .grid{grid-template-columns:minmax(0,1fr);gap:26px}#autos-brand-vehicles .photo{aspect-ratio:4/3;max-height:560px}\n  #autos-brand-vehicles .details{grid-template-columns:minmax(0,1fr) auto;gap:10px 14px;padding:17px 16px 15px}#autos-brand-vehicles .details h2{font-size:16px}#autos-brand-vehicles .details>strong{font-size:14px}#autos-brand-vehicles .specs{font-size:9px;line-height:1.5}
  #autos-brand-vehicles .empty{min-height:260px;margin:4px 0;padding:30px 22px}#autos-brand-vehicles .empty h2{font-size:32px}#autos-brand-vehicles .empty p{font-size:13px}
  #autos-brand-vehicles footer{padding:18px 14px}#autos-brand-vehicles footer a{font-size:8px;letter-spacing:.7px}
 }
 `}</style></main>;
}
