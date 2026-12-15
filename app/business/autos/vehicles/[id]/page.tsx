"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { useParams } from "next/navigation";
type VehicleImage = { url: string; altText: string | null };
type Vehicle = { id:string; make:string; model:string; year:number; trim?:string|null; vehicleType:string; bodyType?:string|null; condition:string; priceKobo:string; description?:string|null; mileageKm?:number|null; transmission?:string|null; fuelType?:string|null; exteriorColor?:string|null; images:VehicleImage[] };
function price(value:string){const amount=Number(value)/100;return Number.isFinite(amount)?"₦"+amount.toLocaleString("en-NG",{maximumFractionDigits:0}):"Contact for price";}
export default function AutosVehicleDetailsPage(){
 const params=useParams<{id:string}>(); const id=String(params.id??"");
 const { addItem } = useCart();
 const [vehicle,setVehicle]=useState<Vehicle|null>(null); const [loading,setLoading]=useState(true); const [activeImage,setActiveImage]=useState(0);
 useEffect(()=>{let active=true;fetch("/api/vehicles?business=autos",{cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error("Inventory unavailable");return r.json();}).then(data=>{if(active)setVehicle((data.vehicles??[]).find((item:Vehicle)=>item.id===id)??null);}).catch(()=>{if(active)setVehicle(null);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id]);
 const images=useMemo(()=>vehicle?.images?.filter(item=>item.url)??[],[vehicle]);
 const addVehicleToCart=()=>{if(!vehicle)return;addItem({businessSlug:"autos",businessName:"YOU & I Autos",itemType:"vehicle",itemId:vehicle.id,name:[vehicle.year,vehicle.make,vehicle.model,vehicle.trim].filter(Boolean).join(" "),priceKobo:vehicle.priceKobo,maxQuantity:1,imageUrl:images[0]?.url??null});};
 return <main className="autos-vehicle-detail">
  <header className="avd-header"><Link href="/business/autos">← YOU &amp; I AUTOS</Link><Link href="/business/autos/vehicles">ALL VEHICLES</Link></header>
  {loading?<div className="avd-state">Loading vehicle details…</div>:!vehicle?<div className="avd-state"><h1>Vehicle not found</h1><p>This vehicle may no longer be available in the published catalogue.</p><Link href="/business/autos/vehicles">Browse available vehicles</Link></div>:<section className="avd-main">
   <div className="avd-gallery"><div className="avd-main-image">{images[activeImage]?<img src={images[activeImage].url} alt={images[activeImage].altText??`${vehicle.year} ${vehicle.make} ${vehicle.model}`}/>:<div className="avd-no-image">YOU &amp; I AUTOS</div>}<span>{vehicle.condition}</span></div>
   {images.length>1&&<div className="avd-thumbnails">{images.map((item,index)=><button type="button" key={item.url+index} className={activeImage===index?"active":""} onClick={()=>setActiveImage(index)} aria-label={`View vehicle photo ${index+1}`}><img src={item.url} alt={item.altText??`Vehicle photo ${index+1}`}/></button>)}</div>}</div>
   <div className="avd-info"><p className="avd-eyebrow">YOU &amp; I AUTOS · VEHICLE DETAILS</p><p className="avd-meta">{vehicle.year} <span>·</span> {vehicle.bodyType || vehicle.vehicleType} <span>·</span> {vehicle.condition}</p><h1>{vehicle.make} {vehicle.model}</h1>{vehicle.trim&&<p className="avd-trim">{vehicle.trim}</p>}<strong className="avd-price">{price(vehicle.priceKobo)}</strong>{vehicle.description&&<p className="avd-description">{vehicle.description}</p>}
    <div className="avd-specs">{vehicle.mileageKm!=null&&<div><span>MILEAGE</span><b>{vehicle.mileageKm.toLocaleString("en-NG")} km</b></div>}{vehicle.transmission&&<div><span>TRANSMISSION</span><b>{vehicle.transmission}</b></div>}{vehicle.fuelType&&<div><span>FUEL TYPE</span><b>{vehicle.fuelType}</b></div>}{vehicle.exteriorColor&&<div><span>EXTERIOR COLOUR</span><b>{vehicle.exteriorColor}</b></div>}<div><span>BODY TYPE</span><b>{vehicle.bodyType || vehicle.vehicleType}</b></div><div><span>YEAR</span><b>{vehicle.year}</b></div></div>
    <button className="avd-enquire" type="button" data-analytics-event="add_to_cart" onClick={addVehicleToCart}>ADD TO ORDER <span>＋</span></button><Link className="avd-back" href="/cart?business=autos">VIEW YOUR ORDER →</Link><Link className="avd-back" href="/business/autos/vehicles">← Browse all vehicles</Link></div>
  </section>}
  <style jsx global>{`
   .autos-vehicle-detail{min-height:100vh;background:#f5f5f3;color:#17191c;font-family:Arial,Helvetica,sans-serif}.autos-vehicle-detail *{box-sizing:border-box}
   .avd-header{height:76px;padding:0 clamp(20px,6vw,84px);display:flex;align-items:center;justify-content:space-between;background:#090b0e;color:#fff}.avd-header a{color:#fff;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:1.5px}
   .avd-main{max-width:1440px;margin:0 auto;padding:56px clamp(20px,6vw,84px) 90px;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(320px,.8fr);gap:clamp(28px,5vw,72px);align-items:start}
   .avd-main-image{height:clamp(340px,43vw,620px);position:relative;background:#fff;display:flex;align-items:center;justify-content:center;padding:24px}.avd-main-image img{width:100%;height:100%;object-fit:contain;display:block}.avd-main-image>span{position:absolute;top:18px;left:18px;background:#f1f1ef;padding:9px 12px;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase}.avd-no-image{display:grid;place-items:center;width:100%;height:100%;color:#888;letter-spacing:2px}
   .avd-thumbnails{display:flex;gap:10px;overflow-x:auto;padding-top:12px}.avd-thumbnails button{width:86px;height:72px;flex:0 0 auto;border:1px solid #ddd;background:#fff;padding:4px}.avd-thumbnails button.active{border:2px solid #b51f2a}.avd-thumbnails img{width:100%;height:100%;object-fit:contain}
   .avd-info{padding:10px 0}.avd-eyebrow{font-size:10px;letter-spacing:2px;color:#b51f2a;font-weight:700;margin:0 0 24px}.avd-meta{font-size:14px;color:#777;margin:0 0 14px}.avd-meta span{padding:0 6px;color:#b51f2a}.avd-info h1{font-size:clamp(34px,4vw,54px);line-height:1.08;letter-spacing:-1.5px;margin:0 0 8px}.avd-trim{font-size:16px;color:#777;margin:0 0 16px}.avd-price{display:block;font-size:clamp(24px,3vw,34px);margin:22px 0}.avd-description{font-size:15px;line-height:1.8;color:#555b61;margin:0 0 26px}
   .avd-specs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px;border-top:1px solid #ddd;margin:25px 0 30px}.avd-specs div{padding:15px 0;border-bottom:1px solid #ddd;display:flex;flex-direction:column;gap:7px}.avd-specs span{font-size:9px;letter-spacing:1.5px;color:#888;font-weight:700}.avd-specs b{font-size:14px;font-weight:600}
   .avd-enquire{width:100%;min-height:56px;display:flex;align-items:center;justify-content:center;gap:20px;background:#b51f2a;color:#fff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1px}.avd-enquire span{font-size:18px}.avd-back{display:inline-block;margin-top:22px;color:#333;text-decoration:none;font-size:13px;font-weight:600}
   .avd-state{max-width:800px;margin:0 auto;padding:100px 24px;text-align:center}.avd-state a{color:#b51f2a;font-weight:700}
   @media(max-width:760px){.avd-header{height:64px;padding:0 18px}.avd-header a{font-size:9px}.avd-main{grid-template-columns:1fr;padding:24px 16px 60px;gap:28px}.avd-main-image{height:clamp(270px,76vw,440px);padding:14px}.avd-info{padding:0 4px}.avd-info h1{font-size:36px}.avd-price{font-size:27px}}
  `}</style>
 </main>;
}
