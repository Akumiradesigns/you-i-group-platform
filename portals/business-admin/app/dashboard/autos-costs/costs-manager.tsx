"use client";
import {useEffect,useState} from "react";
type Vehicle={id:string;make:string;model:string;model_year:number;is_active:boolean};
type Cost={id:string;vehicleId:string;costType:string;supplier:string|null;description:string;amount:string;costDate:string;reference:string|null;make:string;model:string;modelYear:number};
const field:React.CSSProperties={width:"100%",boxSizing:"border-box",padding:11,border:"1px solid #d8d8d3",borderRadius:8,fontSize:14};
const label:React.CSSProperties={display:"grid",gap:6,fontSize:12,fontWeight:700,color:"#555"};
const money=(v:number)=>"₦"+Number(v||0).toLocaleString("en-NG",{maximumFractionDigits:2});
export default function AutosVehicleCostsManager({canManage}:{canManage:boolean}){
 const [vehicles,setVehicles]=useState<Vehicle[]>([]),[costs,setCosts]=useState<Cost[]>([]),[total,setTotal]=useState(0),[form,setForm]=useState({vehicleId:"",costType:"clearing",supplier:"",description:"",amount:"",costDate:new Date().toISOString().slice(0,16),reference:""}),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){const [a,b]=await Promise.all([fetch("/api/autos/vehicles",{cache:"no-store"}),fetch("/api/autos/vehicle-costs",{cache:"no-store"})]);const [x,y]=await Promise.all([a.json(),b.json()]);if(!a.ok||!b.ok)throw new Error(x.error||y.error||"Could not load vehicle costs.");setVehicles((x.vehicles||[]).filter((v:Vehicle)=>v.is_active));setCosts(y.costs||[]);setTotal(Number(y.totalAmount||0));}
 useEffect(()=>{load().catch(e=>setError(e.message||"Could not load vehicle costs."));},[]);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setNotice("");try{const r=await fetch("/api/autos/vehicle-costs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not save vehicle cost.");setForm(f=>({...f,supplier:"",description:"",amount:"",reference:""}));await load();setNotice("Vehicle preparation cost recorded.");}catch(e){setError(e instanceof Error?e.message:"Could not save vehicle cost.");}finally{setBusy(false);}}
 return <section>
  <div style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:12,padding:16,marginBottom:16}}><span style={{fontSize:12,color:"#777"}}>Total recorded vehicle costs</span><strong style={{display:"block",fontSize:26,marginTop:5}}>{money(total)}</strong><p style={{fontSize:12,color:"#777",margin:"6px 0 0"}}>The purchase cost entered on the vehicle record is counted once. Add clearing, transport, inspection, documentation and other extra costs here; every saved cost is posted to the shared Group finance ledger.</p></div>
  {error&&<p role="alert" style={{background:"#fff1ef",color:"#922",padding:12,borderRadius:8}}>{error}</p>}{notice&&<p role="status" style={{background:"#edf8f0",color:"#176b37",padding:12,borderRadius:8}}>{notice}</p>}
  {canManage&&<form onSubmit={save} style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:12,padding:17,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12,marginBottom:22}}>
   <h3 style={{gridColumn:"1/-1",margin:0}}>Record acquisition or preparation cost</h3>
   <label style={label}>Vehicle<select required style={field} value={form.vehicleId} onChange={e=>setForm({...form,vehicleId:e.target.value})}><option value="">Select vehicle</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.model_year} {v.make} {v.model}</option>)}</select></label>
   <label style={label}>Cost category<select style={field} value={form.costType} onChange={e=>setForm({...form,costType:e.target.value})}>{["clearing","transport","repairs","inspection","documentation","commission","other"].map(x=><option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label>
   <label style={label}>Supplier / source<input style={field} value={form.supplier} onChange={e=>setForm({...form,supplier:e.target.value})}/></label>
   <label style={label}>Amount (₦)<input required type="number" min="0.01" step="0.01" style={field} value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label>
   <label style={label}>Date<input type="datetime-local" style={field} value={form.costDate} onChange={e=>setForm({...form,costDate:e.target.value})}/></label>
   <label style={label}>Reference<input style={field} value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/></label>
   <label style={{...label,gridColumn:"1/-1"}}>Description<input required style={field} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
   <button disabled={busy} style={{background:"#171717",color:"#fff",border:0,borderRadius:8,padding:12,fontWeight:700}}>{busy?"Saving…":"Save vehicle cost"}</button>
  </form>}
  <h3 style={{fontSize:19}}>Vehicle cost register ({costs.length})</h3>
  <div style={{display:"grid",gap:9}}>{costs.map(x=><article key={x.id} style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:10,padding:14}}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><strong>{x.modelYear} {x.make} {x.model} · {x.description}</strong><strong>{money(Number(x.amount))}</strong></div><p style={{color:"#777",fontSize:12,margin:"6px 0"}}>{x.costType} · {x.supplier||"No supplier"} · {new Date(x.costDate).toLocaleDateString("en-NG")}{x.reference?" · "+x.reference:""}</p></article>)}{!costs.length&&<p style={{color:"#777",padding:20,background:"#fff",borderRadius:10}}>No vehicle costs recorded yet.</p>}</div>
 </section>;
}