"use client";
import {useEffect,useState} from "react";
type Report={summary:{completedSales:number;cashReceived:number;outstanding:number;recordedCosts:number;netAfterRecordedCosts:number};monthly:Array<{month:string;sales:string;costs:string}>;vehicles:Array<{id:string;make:string;model:string;year:number;availability:string;total_cost:string;sale_price:string;grossMargin:number}>};
const money=(v:number|string)=>"₦"+Number(v||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const card:React.CSSProperties={border:"1px solid #e5e5e0",borderRadius:12,padding:16,background:"#fff"};
export default function AutosProfitabilityManager(){
 const [data,setData]=useState<Report|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 useEffect(()=>{fetch("/api/autos/profitability",{cache:"no-store"}).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||"Could not load report.");setData(j);}).catch(e=>setError(e instanceof Error?e.message:"Could not load report.")).finally(()=>setLoading(false));},[]);
 if(loading)return <p>Loading vehicle profitability…</p>;
 if(error)return <p role="alert" style={{padding:14,borderRadius:8,background:"#fff1ef",color:"#922"}}>{error}</p>;
 if(!data)return <p>No report data available.</p>;
 const items=[["Completed vehicle sales",data.summary.completedSales],["Cash received",data.summary.cashReceived],["Customer balances outstanding",data.summary.outstanding],["All recorded vehicle costs",data.summary.recordedCosts],["Sales less recorded costs",data.summary.netAfterRecordedCosts]] as const;
 return <section>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,marginBottom:26}}>{items.map(([label,value])=><article key={label} style={card}><p style={{fontSize:12,color:"#666",margin:"0 0 8px"}}>{label}</p><strong style={{fontSize:22}}>{money(value)}</strong></article>)}</div>
  <h2 style={{fontSize:19}}>Monthly sales and costs</h2>
  <div style={{overflowX:"auto",marginBottom:28}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr>{["Month","Completed sales","Recorded costs","Difference"].map(x=><th key={x} style={{textAlign:"left",padding:10,borderBottom:"1px solid #ddd"}}>{x}</th>)}</tr></thead><tbody>{data.monthly.map(m=><tr key={m.month}><td style={{padding:10,borderBottom:"1px solid #eee"}}>{m.month}</td><td style={{padding:10,borderBottom:"1px solid #eee"}}>{money(m.sales)}</td><td style={{padding:10,borderBottom:"1px solid #eee"}}>{money(m.costs)}</td><td style={{padding:10,borderBottom:"1px solid #eee"}}>{money(Number(m.sales)-Number(m.costs))}</td></tr>)}</tbody></table>{!data.monthly.length&&<p style={{color:"#777"}}>No monthly transactions recorded yet.</p>}</div>
  <h2 style={{fontSize:19}}>Vehicle cost and margin register</h2>
  <div style={{display:"grid",gap:10}}>{data.vehicles.map(v=><article key={v.id} style={card}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><strong>{v.year} {v.make} {v.model}</strong><span style={{fontSize:12,color:"#666"}}>{v.availability}</span></div><p style={{fontSize:13,color:"#666",margin:"8px 0 0"}}>Recorded vehicle costs: {money(v.total_cost)} · Completed sale price: {money(v.sale_price)}</p><p style={{fontSize:14,margin:"8px 0 0"}}>Vehicle margin: <strong>{money(v.grossMargin)}</strong></p></article>)}</div>
  <p style={{fontSize:12,color:"#777",lineHeight:1.6,marginTop:18}}>This report combines vehicle sales, purchase costs and recorded preparation costs. Cash received and outstanding balances are separate from recognised sale revenue. Historical amounts not entered into the system are not included.</p>
 </section>;
}