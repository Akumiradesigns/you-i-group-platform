"use client";
import { useEffect, useState } from "react";
const ADMIN = "https://you-i-group-admin-production.up.railway.app";
const groups = [
  ["brand-new-preorder","Brand New & Pre-Order"],
  ["foreign-used","Foreign Used"],
  ["nigerian-used","Nigerian Used"],
  ["full-car-collection","Full Car Collection"]
] as const;
type Item = { id:string; fileName:string; contentType:string; src:string };
export default function AutosDirectUploadGalleries(){
 const [galleries,setGalleries]=useState<Record<string,Item[]>>({});
 useEffect(()=>{let active=true;fetch(ADMIN+"/api/public/autos-gallery",{cache:"no-store"}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(active)setGalleries(d.galleries||{});}).catch(()=>{if(active)setGalleries({});});return()=>{active=false;};},[]);
 const hasItems=groups.some(([key])=>(galleries[key]||[]).length>0);
 if(!hasItems)return null;
 return <section className="autos-direct-galleries">
  {groups.map(([key,title])=>{const items=galleries[key]||[];if(!items.length)return null;return <div className="adg-group" key={key}>
   <div className="adg-heading"><p>YOU &amp; I AUTOS</p><h2>{title}</h2><span>{String(items.length).padStart(2,"0")} PHOTOS</span></div>
   <div className="adg-grid">{items.map(item=><a className="adg-photo" key={item.id} href={ADMIN+item.src} target="_blank" rel="noreferrer"><img src={ADMIN+item.src} alt={item.fileName} loading="lazy"/><span>{item.fileName}</span></a>)}</div>
  </div>;})}
  <style jsx>{`
   .autos-direct-galleries{background:#f4f3f0;padding:0 clamp(16px,6vw,80px) 50px;color:#191b1e}
   .adg-group{max-width:1400px;margin:0 auto;padding:30px 0;border-top:1px solid #deddd8}
   .adg-heading{position:relative;margin-bottom:18px}.adg-heading p{font-size:9px;letter-spacing:2px;color:#b51f2a;font-weight:700;margin:0 0 7px}.adg-heading h2{font-size:clamp(23px,3vw,34px);margin:0}.adg-heading>span{position:absolute;right:0;top:8px;font-size:10px;letter-spacing:1.5px;color:#777}
   .adg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.adg-photo{display:block;background:#fff;border:1px solid #e4e2de;color:#222;text-decoration:none;min-width:0}.adg-photo img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#e9e8e4}.adg-photo span{display:block;padding:10px;font-size:11px;overflow-wrap:anywhere}
   @media(max-width:800px){.adg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.autos-direct-galleries{padding-bottom:35px}}
  `}</style>
 </section>;
}
