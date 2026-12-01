"use client";
import { useEffect, useMemo, useState } from "react";
type Entry={id:string;entryType:"INCOME"|"EXPENSE";clientName:string|null;description:string;amountKobo:string;entryDate:string;paymentMethod:string|null;reference:string|null;source:"MANUAL"|"ONLINE_PAYMENT"};
type Month={month:string;income:string;expenses:string};
const input:React.CSSProperties={width:"100%",padding:12,border:"1px solid #d8d8d2",borderRadius:9,boxSizing:"border-box",fontSize:15,background:"#fff"};
const money=(k:any)=>"₦"+(Number(k||0)/100).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
export default function FinancePage(){
 const [entries,setEntries]=useState<Entry[]>([]),[monthly,setMonthly]=useState<Month[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[form,setForm]=useState({entryType:"INCOME",clientName:"",description:"",amountNaira:"",entryDate:new Date().toISOString().slice(0,16),paymentMethod:"Transfer",reference:""});
 async function load(){const r=await fetch("/api/finance",{cache:"no-store"}),j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to load records.");setEntries(j.entries||[]);setMonthly(j.monthly||[]);}
 useEffect(()=>{load().catch(e=>setError(e.message));},[]);
 const currentMonth=new Date().toISOString().slice(0,7);
 const current=monthly.find(x=>x.month===currentMonth);
 const currentIncome=Number(current?.income||0),currentExpenses=Number(current?.expenses||0);
 const allIncome=useMemo(()=>entries.filter(x=>x.entryType==="INCOME").reduce((n,x)=>n+Number(x.amountKobo||0),0),[entries]);
 const allExpenses=useMemo(()=>entries.filter(x=>x.entryType==="EXPENSE").reduce((n,x)=>n+Number(x.amountKobo||0),0),[entries]);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/finance",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)}),j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to save.");setForm({...form,clientName:"",description:"",amountNaira:"",reference:""});await load();}catch(e){setError(e instanceof Error?e.message:"Unable to save transaction.");}finally{setBusy(false);}}
 return <main style={{maxWidth:1100,margin:"0 auto",padding:"30px 18px 60px"}}>
  <a href="/dashboard" style={{color:"#555",textDecoration:"none"}}>← Back to You & I Creation admin</a>
  <header style={{margin:"20px 0"}}><p style={{fontSize:12,letterSpacing:2,fontWeight:700,color:"#777",marginBottom:7}}>YOU & I CREATION · FINANCIAL CONTROL</p><h1 style={{fontSize:30,margin:"0 0 8px"}}>Earnings & Expenses</h1><p style={{color:"#666",margin:0}}>Track money received, business expenses and monthly net profit. Verified online order payments are added automatically; record cash, transfer and other offline transactions below.</p></header>
  {error&&<p role="alert" style={{color:"#a32121",background:"#fff0ef",padding:12,borderRadius:9}}>{error}</p>}
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,margin:"22px 0"}}>
   {[[ "Income this month",money(currentIncome)],["Expenses this month",money(currentExpenses)],["Net profit this month",money(currentIncome-currentExpenses)],["Recorded income (latest 500)",money(allIncome)],["Recorded expenses (latest 500)",money(allExpenses)]].map(([label,value])=><section key={label} style={{background:"#fff",border:"1px solid #e6e6e0",borderRadius:13,padding:17}}><span style={{color:"#777",fontSize:13}}>{label}</span><strong style={{display:"block",fontSize:23,marginTop:9}}>{value}</strong></section>)}
  </div>
  <form onSubmit={save} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:13,padding:20,border:"1px solid #e5e5df",borderRadius:14,background:"#fff"}}>
   <h2 style={{gridColumn:"1/-1",fontSize:20,margin:0}}>Record a transaction</h2>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Type<select style={input} value={form.entryType} onChange={e=>setForm({...form,entryType:e.target.value})}><option value="INCOME">Money received (income)</option><option value="EXPENSE">Business expense</option></select></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Client / supplier<input style={input} value={form.clientName} onChange={e=>setForm({...form,clientName:e.target.value})} placeholder="Name"/></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Amount (₦)<input required type="number" min="0.01" step="0.01" style={input} value={form.amountNaira} onChange={e=>setForm({...form,amountNaira:e.target.value})}/></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Date & time<input required type="datetime-local" style={input} value={form.entryDate} onChange={e=>setForm({...form,entryDate:e.target.value})}/></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Payment method<select style={input} value={form.paymentMethod} onChange={e=>setForm({...form,paymentMethod:e.target.value})}>{["Transfer","Cash","POS","Card","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Reference (optional)<input style={input} value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/></label>
   <label style={{gridColumn:"1/-1",display:"grid",gap:6,fontSize:13,fontWeight:650}}>Description<input required style={input} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="e.g. Interior design deposit, furniture sale, materials, transport"/></label>
   <button disabled={busy} style={{gridColumn:"1/-1",padding:14,border:0,borderRadius:9,background:"#171717",color:"#fff",fontWeight:700,fontSize:15}}>{busy?"Saving…":"Save transaction"}</button>
  </form>
  <h2 style={{margin:"30px 0 12px"}}>Monthly performance</h2>
  <div style={{overflowX:"auto",background:"#fff",border:"1px solid #e6e6e0",borderRadius:12}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:520}}><thead><tr>{["Month","Income","Expenses","Net profit"].map(x=><th key={x} style={{padding:13,textAlign:"left",borderBottom:"1px solid #ddd",fontSize:13}}>{x}</th>)}</tr></thead><tbody>{monthly.map(x=><tr key={x.month}>{[x.month,money(x.income),money(x.expenses),money(Number(x.income)-Number(x.expenses))].map((v,i)=><td key={i} style={{padding:13,borderBottom:"1px solid #eee"}}>{v}</td>)}</tr>)}{monthly.length===0&&<tr><td colSpan={4} style={{padding:18,color:"#777"}}>No financial activity recorded yet.</td></tr>}</tbody></table></div>
  <h2 style={{margin:"30px 0 12px"}}>Recent transactions</h2>
  <div style={{display:"grid",gap:9}}>{entries.map(x=><article key={x.id} style={{padding:15,border:"1px solid #e5e5df",borderRadius:11,background:"#fff"}}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><strong>{x.description}</strong><strong style={{color:x.entryType==="INCOME"?"#23713c":"#a33"}}>{x.entryType==="INCOME"?"+":"−"}{money(x.amountKobo)}</strong></div><div style={{fontSize:12,color:"#777",marginTop:6}}>{x.clientName||"No client/supplier"} · {new Date(x.entryDate).toLocaleString("en-NG")} · {x.paymentMethod||"—"} · {x.reference||"No reference"}</div><div style={{fontSize:11,color:"#777",marginTop:5}}>{x.source==="ONLINE_PAYMENT"?"Automatically recorded from verified online payment":"Manually recorded transaction"}</div></article>)}{entries.length===0&&<p style={{color:"#777"}}>No transactions recorded yet.</p>}</div>
 </main>;
}
