"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Vehicle = { id:string; make:string; model:string; model_year:number; availability:string; is_active:boolean };
type Sale = { id:string; salePrice:string; paidAmount:string; balance:string; status:string };
type Customer = { id:string; full_name:string; phone:string };

const money = (value:number) => "₦" + value.toLocaleString("en-NG", { maximumFractionDigits:0 });
const card:React.CSSProperties = { background:"#fff", border:"1px solid #e7e5df", borderRadius:16, padding:18 };
const link:React.CSSProperties = { display:"flex", flexDirection:"column", gap:7, padding:18, border:"1px solid #e7e5df", borderRadius:14, background:"#fff", color:"#171717", textDecoration:"none", minHeight:112 };
const label:React.CSSProperties = { color:"#777", fontSize:12, fontWeight:700, letterSpacing:1, textTransform:"uppercase" };

export default function AutosWorkspace({ canManage, canSeeFinance }:{canManage:boolean;canSeeFinance:boolean}) {
  const [vehicles,setVehicles] = useState<Vehicle[]>([]);
  const [sales,setSales] = useState<Sale[]>([]);
  const [customers,setCustomers] = useState<Customer[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/autos/vehicles",{cache:"no-store"}),
      fetch("/api/autos/sales",{cache:"no-store"}),
      fetch("/api/autos/customers",{cache:"no-store"})
    ]).then(async responses => {
      const data = await Promise.all(responses.map(r=>r.json()));
      const failed = responses.findIndex(r=>!r.ok);
      if(failed>=0) throw new Error(data[failed].error || "Autos information could not be loaded.");
      if(active){setVehicles(data[0].vehicles||[]);setSales(data[1].sales||[]);setCustomers(data[2].customers||[]);}
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:"Autos information could not be loaded.");})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);
  const active = useMemo(()=>vehicles.filter(v=>v.is_active),[vehicles]);
  const totalSales = useMemo(()=>sales.filter(s=>s.status!=="cancelled").reduce((sum,s)=>sum+Number(s.salePrice||0),0),[sales]);
  const received = useMemo(()=>sales.reduce((sum,s)=>sum+Number(s.paidAmount||0),0),[sales]);
  const outstanding = useMemo(()=>sales.reduce((sum,s)=>sum+Number(s.balance||0),0),[sales]);
  const stats = [
    ["Vehicles in stock",active.filter(v=>v.availability==="available").length],
    ["Reserved",active.filter(v=>v.availability==="reserved").length],
    ["Sold",active.filter(v=>v.availability==="sold").length],
    ["Customers",customers.length],
    ["Sales recorded",sales.length]
  ];
  const sections = [
    {href:"/dashboard/autos-vehicles",title:"Vehicle inventory",desc:"Add vehicles, edit specifications, set asking prices and manage availability.",action:"Manage inventory"},
    {href:"/dashboard/autos-gallery",title:"Vehicle photos & videos",desc:"Choose a vehicle, upload multiple photos or films, and preview its customer-facing gallery.",action:"Open media centre"},
    {href:"/dashboard/autos-sales",title:"Sales & customers",desc:"Record a sale, capture customer details, deposits and instalments, and track balances.",action:"Manage sales"},
    ...(canSeeFinance ? [{href:"/dashboard/autos-costs",title:"Vehicle expenses",desc:"Record purchase, clearing, transport, inspection, repairs and preparation expenses.",action:"Manage expenses"}] : []),
    ...(canSeeFinance ? [{href:"/dashboard/autos-profitability",title:"Business performance",desc:"Review sales value, money received, outstanding balances, recorded costs and margins.",action:"View performance"}] : []),
    {href:"/dashboard/project-media?business=autos",title:"Private business files",desc:"Internal project photos and videos only. These files are not part of vehicle listings and are not shown to customers.",action:"Open private files"}
  ];
  return <main style={{maxWidth:1180,margin:"0 auto",padding:"28px 18px 64px"}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:16,flexWrap:"wrap",marginBottom:24}}>
      <div><p style={{...label,color:"#9a3d32",margin:"0 0 8px"}}>YOU &amp; I AUTOS · BUSINESS ADMIN</p><h1 style={{fontSize:32,letterSpacing:-1,margin:"0 0 8px"}}>Autos dashboard</h1><p style={{color:"#686868",margin:0,lineHeight:1.55}}>Your vehicle stock, customer sales and business records in one place.</p></div>
      <div style={{display:"flex",gap:9,flexWrap:"wrap"}}><Link href="/dashboard/autos-vehicles" style={{background:"#171717",color:"#fff",padding:"12px 16px",borderRadius:9,textDecoration:"none",fontWeight:700}}>＋ Add a vehicle</Link><Link href="/dashboard" style={{border:"1px solid #d8d6d0",background:"#fff",color:"#171717",padding:"12px 16px",borderRadius:9,textDecoration:"none",fontWeight:700}}>All workspaces</Link></div>
    </header>
    {error&&<p role="alert" style={{background:"#fff1ef",color:"#922",padding:13,borderRadius:10}}>{error}</p>}
    <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10,marginBottom:22}}>
      {stats.map(([name,value])=><article key={name} style={card}><span style={{fontSize:12,color:"#777"}}>{name}</span><strong style={{display:"block",fontSize:27,marginTop:7}}>{loading?"—":value}</strong></article>)}
    </section>
    {canSeeFinance&&<section style={{...card,marginBottom:24}}>
      <p style={{...label,margin:"0 0 13px"}}>Sales snapshot · all recorded sales</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:18}}>
        <div><span style={{fontSize:12,color:"#777"}}>Agreed sales value</span><strong style={{display:"block",fontSize:21,marginTop:5}}>{loading?"—":money(totalSales)}</strong></div>
        <div><span style={{fontSize:12,color:"#777"}}>Money received</span><strong style={{display:"block",fontSize:21,marginTop:5}}>{loading?"—":money(received)}</strong></div>
        <div><span style={{fontSize:12,color:"#777"}}>Outstanding balances</span><strong style={{display:"block",fontSize:21,marginTop:5}}>{loading?"—":money(outstanding)}</strong></div>
      </div>
      <p style={{fontSize:11,color:"#888",margin:"12px 0 0"}}>These figures reflect sales entered in this portal; they are not bank balances or audited accounts.</p>
    </section>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:12,flexWrap:"wrap",marginBottom:13}}><div><h2 style={{fontSize:21,margin:"0 0 5px"}}>Manage your business</h2><p style={{fontSize:13,color:"#777",margin:0}}>Choose what you want to do. Each area has one clear purpose.</p></div></div>
    <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(245px,1fr))",gap:12}}>
      {sections.map(item=><Link key={item.href} href={item.href} style={link}><strong style={{fontSize:17}}>{item.title}</strong><span style={{fontSize:13,color:"#666",lineHeight:1.5,flex:1}}>{item.desc}</span><span style={{fontSize:12,fontWeight:800,color:"#9a3d32"}}>{item.action} →</span></Link>)}
    </section>
  </main>;
}
