"use client";

import { useEffect, useState } from "react";

type Vehicle = {
  id:string; make:string; model:string; model_year:number; trim:string|null; vehicle_type:string;
  mileage_km:number|null; condition:string; price_ngn:string; purchase_cost_ngn:string;
  sold_price_ngn:string|null; description:string; transmission:string|null; fuel_type:string|null;
  exterior_color:string|null; availability:string; is_active:boolean;
};
type Draft = {
  make:string;model:string;model_year:string;trim:string;vehicle_type:string;mileage_km:string;
  condition:string;price_ngn:string;purchase_cost_ngn:string;sold_price_ngn:string;
  description:string;transmission:string;fuel_type:string;exterior_color:string;availability:string;
};
const empty:Draft={make:"",model:"",model_year:String(new Date().getFullYear()),trim:"",vehicle_type:"Car",mileage_km:"",condition:"foreign_used",price_ngn:"",purchase_cost_ngn:"",sold_price_ngn:"",description:"",transmission:"",fuel_type:"",exterior_color:"",availability:"available"};
const input:React.CSSProperties={width:"100%",boxSizing:"border-box",padding:11,border:"1px solid #d8d8d3",borderRadius:8,fontSize:14};
const label:React.CSSProperties={display:"grid",gap:6,fontSize:12,fontWeight:700,color:"#555"};
const button:React.CSSProperties={border:0,borderRadius:8,padding:"10px 14px",background:"#171717",color:"#fff",fontWeight:700,cursor:"pointer"};
const money=(v:string|number)=>"₦"+Number(v||0).toLocaleString("en-NG",{maximumFractionDigits:0});
export default function AutosVehiclesManager({canManage,showCosts}:{canManage:boolean;showCosts:boolean}){
 const [vehicles,setVehicles]=useState<Vehicle[]>([]),[draft,setDraft]=useState<Draft>(empty),[editing,setEditing]=useState(""),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[search,setSearch]=useState(""),[filter,setFilter]=useState("all");
 async function load(){const r=await fetch("/api/autos/vehicles",{cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load vehicles.");setVehicles(d.vehicles||[]);}
 useEffect(()=>{load().catch(e=>setError(e.message||"Could not load vehicles."));},[]);
 const active=vehicles.filter(v=>v.is_active);
 const visible=active.filter(v=>(filter==="all"||v.availability===filter)&&(`${v.make} ${v.model} ${v.model_year}`).toLowerCase().includes(search.toLowerCase()));
 const update=(key:keyof Draft,value:string)=>setDraft(current=>({...current,[key]:value}));
 function startEdit(v:Vehicle){setEditing(v.id);setDraft({make:v.make,model:v.model,model_year:String(v.model_year),trim:v.trim||"",vehicle_type:v.vehicle_type||"Car",mileage_km:v.mileage_km===null?"":String(v.mileage_km),condition:v.condition,price_ngn:String(v.price_ngn),purchase_cost_ngn:String(v.purchase_cost_ngn||0),sold_price_ngn:v.sold_price_ngn===null?"":String(v.sold_price_ngn),description:v.description,transmission:v.transmission||"",fuel_type:v.fuel_type||"",exterior_color:v.exterior_color||"",availability:v.availability});setOpen(true);}
 function close(){setOpen(false);setEditing("");setDraft(empty);}
 async function save(event:React.FormEvent){event.preventDefault();setBusy(true);setError("");setNotice("");try{const payload={...draft,model_year:Number(draft.model_year),mileage_km:draft.mileage_km?Number(draft.mileage_km):null,price_ngn:Number(draft.price_ngn),purchase_cost_ngn:Number(draft.purchase_cost_ngn||0),sold_price_ngn:draft.sold_price_ngn===""?null:Number(draft.sold_price_ngn),id:editing||undefined};const r=await fetch("/api/autos/vehicles",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Vehicle could not be saved.");await load();close();setNotice(editing?"Vehicle details updated.":"Vehicle added to inventory.");}catch(e){setError(e instanceof Error?e.message:"Vehicle could not be saved.");}finally{setBusy(false);}}
 async function archive(id:string){if(!window.confirm("Archive this vehicle from active inventory?"))return;setBusy(true);setError("");try{const r=await fetch("/api/autos/vehicles?id="+encodeURIComponent(id),{method:"DELETE"}),d=await r.json();if(!r.ok)throw new Error(d.error||"Vehicle could not be archived.");await load();setNotice("Vehicle archived. Its record has been retained.");}catch(e){setError(e instanceof Error?e.message:"Vehicle could not be archived.");}finally{setBusy(false);}}
 return <section>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:10,marginBottom:20}}>
   {[[ "Active vehicles",active.length ],["Available",active.filter(v=>v.availability==="available").length],["Reserved",active.filter(v=>v.availability==="reserved").length],["Sold",active.filter(v=>v.availability==="sold").length]].map(([k,v])=><div key={String(k)} style={{background:"#fff",border:"1px solid #e7e7e2",borderRadius:10,padding:14}}><span style={{fontSize:12,color:"#777"}}>{k}</span><strong style={{display:"block",fontSize:24,marginTop:5}}>{v}</strong></div>)}
  </div>
  {notice&&<p role="status" style={{padding:12,background:"#edf8f0",color:"#176b37",borderRadius:8}}>{notice}</p>}
  {error&&<p role="alert" style={{padding:12,background:"#fff2f0",color:"#922",borderRadius:8}}>{error}</p>}
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:14}}>
   <div><h2 style={{fontSize:20,margin:"0 0 5px"}}>Vehicle inventory</h2><p style={{fontSize:13,color:"#777",margin:0}}>Add, update and archive vehicle records. Archiving preserves the record.</p></div>
   {canManage&&<button style={button} onClick={()=>{close();setOpen(true);}}>＋ Add vehicle</button>}
  </div>
  {open&&canManage&&<form onSubmit={save} style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:12,padding:17,marginBottom:18}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><h3 style={{margin:0}}>{editing?"Edit vehicle":"Add vehicle"}</h3><button type="button" onClick={close} style={{border:0,background:"transparent",fontSize:22,cursor:"pointer"}}>×</button></div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:12}}>
    <label style={label}>Make<input required maxLength={100} style={input} value={draft.make} onChange={e=>update("make",e.target.value)}/></label>
    <label style={label}>Model<input required maxLength={100} style={input} value={draft.model} onChange={e=>update("model",e.target.value)}/></label>
    <label style={label}>Year<input required type="number" min="1900" max="2100" style={input} value={draft.model_year} onChange={e=>update("model_year",e.target.value)}/></label>
    <label style={label}>Trim<input style={input} value={draft.trim} onChange={e=>update("trim",e.target.value)}/></label>
    <label style={label}>Vehicle type<select style={input} value={draft.vehicle_type} onChange={e=>update("vehicle_type",e.target.value)}>{["Car","SUV","Truck","Bus","Van","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
    <label style={label}>Mileage (km)<input type="number" min="0" style={input} value={draft.mileage_km} onChange={e=>update("mileage_km",e.target.value)}/></label>
    <label style={label}>Condition<select style={input} value={draft.condition} onChange={e=>update("condition",e.target.value)}><option value="brand_new">Brand new</option><option value="foreign_used">Foreign used</option><option value="nigerian_used">Nigerian used</option></select></label>
    <label style={label}>Asking price (₦)<input required type="number" min="0" step="0.01" style={input} value={draft.price_ngn} onChange={e=>update("price_ngn",e.target.value)}/></label>
    {showCosts&&<label style={label}>Purchase cost (₦)<input type="number" min="0" step="0.01" style={input} value={draft.purchase_cost_ngn} onChange={e=>update("purchase_cost_ngn",e.target.value)}/></label>}
    {showCosts&&<label style={label}>Actual sale price (₦)<input type="number" min="0" step="0.01" style={input} value={draft.sold_price_ngn} onChange={e=>update("sold_price_ngn",e.target.value)}/></label>}
    <label style={label}>Availability<select style={input} value={draft.availability} onChange={e=>update("availability",e.target.value)}><option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option></select></label>
    <label style={label}>Transmission<input style={input} value={draft.transmission} onChange={e=>update("transmission",e.target.value)}/></label>
    <label style={label}>Fuel type<input style={input} value={draft.fuel_type} onChange={e=>update("fuel_type",e.target.value)}/></label>
    <label style={label}>Exterior colour<input style={input} value={draft.exterior_color} onChange={e=>update("exterior_color",e.target.value)}/></label>
   </div>
   <label style={{...label,marginTop:12}}>Vehicle description<textarea required rows={4} maxLength={5000} style={input} value={draft.description} onChange={e=>update("description",e.target.value)}/></label>
   <p style={{fontSize:12,color:"#777"}}>Vehicle photo/video uploads and ownership documents are not part of this form. Ownership documents remain Group Owner-only.</p>
   <div style={{display:"flex",gap:9,marginTop:14}}><button disabled={busy} style={{...button,opacity:busy?.6:1}}>{busy?"Saving…":editing?"Save changes":"Add vehicle"}</button><button type="button" onClick={close} style={{...button,background:"#eee",color:"#222"}}>Cancel</button></div>
  </form>}
  <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:12}}>
   <input aria-label="Search vehicles" placeholder="Search make, model or year" value={search} onChange={e=>setSearch(e.target.value)} style={{...input,maxWidth:320}}/>
   <select aria-label="Filter vehicle status" value={filter} onChange={e=>setFilter(e.target.value)} style={{...input,maxWidth:180}}><option value="all">All statuses</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option></select>
  </div>
  <div style={{overflowX:"auto",background:"#fff",border:"1px solid #e5e5e0",borderRadius:12}}>
   <table style={{width:"100%",minWidth:760,borderCollapse:"collapse",fontSize:13}}>
    <thead><tr>{["Vehicle","Year / Type","Condition","Asking price",...(showCosts?["Purchase cost"]:[]),"Status",...(canManage?["Actions"]:[])].map(x=><th key={x} style={{textAlign:"left",padding:12,borderBottom:"1px solid #ddd",color:"#555"}}>{x}</th>)}</tr></thead>
    <tbody>{visible.map(v=><tr key={v.id}>
     <td style={{padding:12,borderBottom:"1px solid #eee"}}><strong>{v.make} {v.model}</strong>{v.trim&&<div style={{color:"#777"}}>{v.trim}</div>}</td>
     <td style={{padding:12,borderBottom:"1px solid #eee"}}>{v.model_year} · {v.vehicle_type}</td>
     <td style={{padding:12,borderBottom:"1px solid #eee"}}>{v.condition.replaceAll("_"," ")}</td>
     <td style={{padding:12,borderBottom:"1px solid #eee"}}>{money(v.price_ngn)}</td>
     {showCosts&&<td style={{padding:12,borderBottom:"1px solid #eee"}}>{money(v.purchase_cost_ngn)}</td>}
     <td style={{padding:12,borderBottom:"1px solid #eee"}}>{v.availability}</td>
     {canManage&&<td style={{padding:12,borderBottom:"1px solid #eee",whiteSpace:"nowrap"}}><button onClick={()=>startEdit(v)} style={{...button,padding:"7px 10px",marginRight:6}}>Edit</button><button disabled={busy} onClick={()=>archive(v.id)} style={{...button,padding:"7px 10px",background:"#fff",color:"#922",border:"1px solid #e4caca"}}>Archive</button></td>}
    </tr>)}
    {!visible.length&&<tr><td colSpan={canManage?(showCosts?7:6):(showCosts?6:5)} style={{padding:24,textAlign:"center",color:"#777"}}>{active.length?"No vehicles match this search.":"No active vehicles are recorded yet."}</td></tr>}</tbody>
   </table>
  </div>
  <p style={{fontSize:12,color:"#777",lineHeight:1.6,marginTop:14}}>This page manages vehicle details only. Sales, payments, acquisition-cost ledger, photo/video storage and document workflows are separate integrations. Ownership documents are never shown here.</p>
 </section>;
}
