"use client";
import {useEffect,useState} from "react";
type Vehicle={id:string;make:string;model:string;model_year:number;availability:string;is_active:boolean};
type Customer={id:string;full_name:string;phone:string;email?:string|null};
type Sale={id:string;vehicleId:string;customerId:string;salePrice:string;paidAmount:string;balance:string;saleDate:string;status:string;customerName:string;phone:string;make:string;model:string;modelYear:number};
const field:React.CSSProperties={width:"100%",boxSizing:"border-box",padding:11,border:"1px solid #d8d8d3",borderRadius:8,fontSize:14};
const label:React.CSSProperties={display:"grid",gap:6,fontSize:12,fontWeight:700,color:"#555"};
const primary:React.CSSProperties={background:"#171717",color:"#fff",border:0,borderRadius:8,padding:"11px 14px",fontWeight:700,cursor:"pointer"};
const money=(v:number)=>"₦"+Number(v||0).toLocaleString("en-NG",{maximumFractionDigits:2});
export default function AutosSalesManager({canManage}:{canManage:boolean}){
 const [vehicles,setVehicles]=useState<Vehicle[]>([]),[customers,setCustomers]=useState<Customer[]>([]),[sales,setSales]=useState<Sale[]>([]);
 const [form,setForm]=useState({vehicleId:"",customerId:"",salePrice:"",deposit:"0",paymentMethod:"Transfer",reference:"",status:"pending",notes:""});
 const [newCustomer,setNewCustomer]=useState({fullName:"",phone:"",email:"",address:""}),[pay,setPay]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){const responses=await Promise.all([fetch("/api/autos/vehicles",{cache:"no-store"}),fetch("/api/autos/customers",{cache:"no-store"}),fetch("/api/autos/sales",{cache:"no-store"})]);const data=await Promise.all(responses.map(x=>x.json()));const bad=responses.findIndex(x=>!x.ok);if(bad>=0)throw new Error(data[bad].error||"Could not load sales workspace.");setVehicles((data[0].vehicles||[]).filter((v:Vehicle)=>v.is_active&&v.availability!=="sold"));setCustomers(data[1].customers||[]);setSales(data[2].sales||[]);}
 useEffect(()=>{load().catch(e=>setError(e.message||"Could not load sales."));},[]);
 async function createCustomer(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/autos/customers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(newCustomer)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not save customer.");await load();setForm(f=>({...f,customerId:d.customer.id}));setNewCustomer({fullName:"",phone:"",email:"",address:""});setNotice("Customer added and selected for the sale.");}catch(e){setError(e instanceof Error?e.message:"Could not save customer.");}finally{setBusy(false);}}
 async function createSale(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setNotice("");try{const r=await fetch("/api/autos/sales",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not record sale.");setForm(f=>({...f,vehicleId:"",customerId:"",salePrice:"",deposit:"0",reference:"",notes:""}));await load();setNotice("Sale recorded. The vehicle has been reserved or marked sold according to the selected status.");}catch(e){setError(e instanceof Error?e.message:"Could not record sale.");}finally{setBusy(false);}}
 async function act(id:string,action:string){setBusy(true);setError("");try{const r=await fetch("/api/autos/sales",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({saleId:id,action})}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not update sale.");await load();setNotice(action==="complete"?"Sale marked completed.":"Sale cancelled and reserved vehicle released.");}catch(e){setError(e instanceof Error?e.message:"Could not update sale.");}finally{setBusy(false);}}
 async function payment(id:string){setBusy(true);setError("");try{const r=await fetch("/api/autos/sales",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({saleId:id,action:"payment",amount:pay[id],paymentMethod:"Transfer"})}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not record payment.");setPay(p=>({...p,[id]:""}));await load();setNotice("Payment recorded against the outstanding balance.");}catch(e){setError(e instanceof Error?e.message:"Could not record payment.");}finally{setBusy(false);}}
 return <section>
 {error&&<p role="alert" style={{background:"#fff1ef",color:"#922",padding:12,borderRadius:8}}>{error}</p>}{notice&&<p role="status" style={{background:"#edf8f0",color:"#176b37",padding:12,borderRadius:8}}>{notice}</p>}
 {canManage&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:14,marginBottom:22}}>
  <form onSubmit={createCustomer} style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:12,padding:16,display:"grid",gap:10}}>
   <h3 style={{margin:0}}>Add customer</h3>
   <label style={label}>Customer full name<input required style={field} value={newCustomer.fullName} onChange={e=>setNewCustomer({...newCustomer,fullName:e.target.value})}/></label>
   <label style={label}>Phone number<input required style={field} value={newCustomer.phone} onChange={e=>setNewCustomer({...newCustomer,phone:e.target.value})}/></label>\n   <label style={label}>Email address (for sale and instalment updates)<input type="email" style={field} value={newCustomer.email} onChange={e=>setNewCustomer({...newCustomer,email:e.target.value})}/></label>\n   <label style={label}>Customer address<input required style={field} value={newCustomer.address} onChange={e=>setNewCustomer({...newCustomer,address:e.target.value})}/></label>
   <button disabled={busy} style={primary}>Save customer</button>
  </form>
  <form onSubmit={createSale} style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:12,padding:16,display:"grid",gap:10}}>
   <h3 style={{margin:0}}>Record vehicle sale</h3>
   <label style={label}>Vehicle<select required style={field} value={form.vehicleId} onChange={e=>setForm({...form,vehicleId:e.target.value})}><option value="">Select vehicle</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.model_year} {v.make} {v.model} · {v.availability}</option>)}</select></label>
   <label style={label}>Customer<select required style={field} value={form.customerId} onChange={e=>setForm({...form,customerId:e.target.value})}><option value="">Select customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.full_name} · {c.phone}</option>)}</select></label>
   <label style={label}>Agreed sale price (₦)<input required type="number" min="1" step="0.01" style={field} value={form.salePrice} onChange={e=>setForm({...form,salePrice:e.target.value})}/></label>
   <label style={label}>Initial deposit (₦)<input type="number" min="0" step="0.01" style={field} value={form.deposit} onChange={e=>setForm({...form,deposit:e.target.value})}/></label>
   <label style={label}>Sale status<select style={field} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="pending">Pending / instalments</option><option value="completed">Completed sale</option></select></label>
   <label style={label}>Deposit payment method<select style={field} value={form.paymentMethod} onChange={e=>setForm({...form,paymentMethod:e.target.value})}>{["Transfer","Cash","POS","Card","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
   <label style={label}>Payment reference<input style={field} value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/></label>
   <label style={label}>Notes<input style={field} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
   <button disabled={busy} style={primary}>{busy?"Saving…":"Record sale"}</button>
  </form>
 </div>}
 <h3 style={{fontSize:19}}>Sales register ({sales.length})</h3>
 <div style={{display:"grid",gap:10}}>{sales.map(s=><article key={s.id} style={{background:"#fff",border:"1px solid #e5e5e0",borderRadius:11,padding:15}}>
  <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><strong>{s.modelYear} {s.make} {s.model} · {s.customerName}</strong><strong>{money(Number(s.salePrice))}</strong></div>
  <p style={{fontSize:13,color:"#777",margin:"6px 0"}}>{s.phone} · {s.status} · {new Date(s.saleDate).toLocaleDateString("en-NG")}</p>
  <p style={{fontSize:13,margin:"6px 0"}}>Received: {money(Number(s.paidAmount))} · Outstanding: <strong>{money(Number(s.balance))}</strong></p>
  {canManage&&s.status==="pending"&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button disabled={busy} onClick={()=>act(s.id,"complete")} style={{...primary,background:"#176b37"}}>Mark completed</button><button disabled={busy} onClick={()=>act(s.id,"cancel")} style={{...primary,background:"#fff",color:"#922",border:"1px solid #e2caca"}}>Cancel sale</button></div>}
  {canManage&&s.status!=="cancelled"&&Number(s.balance)>0&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><input aria-label="Payment amount" type="number" min="0.01" max={s.balance} step="0.01" placeholder="Payment amount (₦)" style={{...field,maxWidth:230}} value={pay[s.id]||""} onChange={e=>setPay(p=>({...p,[s.id]:e.target.value}))}/><button disabled={busy||!pay[s.id]} onClick={()=>payment(s.id)} style={primary}>Record instalment</button></div>}
 </article>)}{!sales.length&&<p style={{padding:20,color:"#777",background:"#fff",borderRadius:10}}>No sales recorded yet.</p>}</div>
 <p style={{fontSize:12,color:"#777",marginTop:14,lineHeight:1.6}}>Vehicle sale revenue, deposits and later instalments are also posted to the shared Group finance ledger. Acquisition and preparation costs are posted there when recorded.</p>
 </section>;
}