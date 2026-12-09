"use client";
import {useCallback,useEffect,useState} from "react";
type Row={id:string;subject:string;status:string;businessName:string;businessSlug:string;customerName:string|null;customerEmail:string|null;customerPhone:string|null;lastMessage:string|null;lastMessageAt:string|null};
type Message={id:string;senderType:string;body:string;createdAt:string;staffName:string|null};
type Detail={id:string;subject:string;status:string;businessName:string;businessSlug:string;customerName:string|null;customerEmail:string|null;customerPhone:string|null;orderReference:string|null};
const statuses=["OPEN","ASSIGNED","WAITING_FOR_CUSTOMER","RESOLVED","CLOSED"];
export default function SupportInbox(){
 const [rows,setRows]=useState<Row[]>([]),[selected,setSelected]=useState<Detail|null>(null),[messages,setMessages]=useState<Message[]>([]),[reply,setReply]=useState(""),[status,setStatus]=useState("OPEN"),[filter,setFilter]=useState("ALL"),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{try{const r=await fetch("/api/support",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.conversations||[])}catch(e){setError(e instanceof Error?e.message:"Unable to load inbox")}},[]);
 const open=useCallback(async(id:string)=>{try{const r=await fetch("/api/support?id="+encodeURIComponent(id),{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error);setSelected(d.conversation);setMessages(d.messages||[]);setStatus(d.conversation.status)}catch(e){setError(e instanceof Error?e.message:"Unable to load conversation")}},[]);
 useEffect(()=>{void load();const t=setInterval(load,10000);return()=>clearInterval(t)},[load]);
 useEffect(()=>{if(!selected)return;const t=setInterval(()=>void open(selected.id),5000);return()=>clearInterval(t)},[selected?.id,open]);
 async function update(message:string,nextStatus:string){if(!selected)return;setBusy(true);setError("");try{const r=await fetch("/api/support",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:selected.id,message,status:nextStatus})});const d=await r.json();if(!r.ok)throw new Error(d.error);setReply("");await open(selected.id);await load()}catch(e){setError(e instanceof Error?e.message:"Unable to save update")}finally{setBusy(false)}}
 const visible=rows.filter(r=>filter==="ALL"||r.status===filter);
 const label=(v:string)=>v.replaceAll("_"," ").toLowerCase().replace(/^./,c=>c.toUpperCase());
 return <main style={{maxWidth:1200,margin:"0 auto",padding:"30px 18px 60px"}}>
  <a href="/dashboard" style={{color:"#555",textDecoration:"none",fontSize:13}}>← Dashboard</a>
  <header style={{margin:"22px 0"}}><p style={{fontSize:11,letterSpacing:2,color:"#8a7048",fontWeight:700}}>CUSTOMER EXPERIENCE</p><h1 style={{fontSize:30,margin:"6px 0"}}>Customer Support Inbox</h1><p style={{color:"#666"}}>Customer conversations for your authorised business workspace.</p></header>
  {error&&<p role="alert" style={{padding:12,background:"#fff1ef",color:"#9b2525",borderRadius:8}}>{error}</p>}
  <div style={{display:"grid",gridTemplateColumns:"minmax(280px,.9fr) minmax(0,1.5fr)",gap:16,alignItems:"start"}}>
   <section style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}><h2 style={h2}>Conversations ({visible.length})</h2><select value={filter} onChange={e=>setFilter(e.target.value)} style={input}><option value="ALL">All</option>{statuses.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></div>
    <div style={{display:"grid",gap:8,marginTop:12}}>{visible.map(r=><button key={r.id} onClick={()=>void open(r.id)} style={{...item,borderColor:selected?.id===r.id?"#8a7048":"#e8e5df"}}><strong>{r.subject||"Customer enquiry"}</strong><span style={muted}>{r.customerName || "Guest customer"} · {r.businessName}</span><span style={{fontSize:12,color:"#555"}}>{r.lastMessage||"No messages"}</span><span style={muted}>{label(r.status)} · {r.lastMessageAt?new Date(r.lastMessageAt).toLocaleString():""}</span></button>)}{!visible.length&&<p style={muted}>No conversations in this view.</p>}</div>
   </section>
   <section style={{...panel,minHeight:480}}>
    {!selected?<p style={muted}>Select a conversation to read and respond.</p>:<>
     <div style={{borderBottom:"1px solid #eee",paddingBottom:12}}><h2 style={h2}>{selected.subject}</h2><p style={muted}>{selected.customerName ? selected.customerName + " · " + (selected.customerEmail || "No email") + (selected.customerPhone ? " · " + selected.customerPhone : "") : "Guest conversation · No contact details provided"}</p><p style={muted}>{selected.businessName}{selected.orderReference?" · Order "+selected.orderReference:""}</p></div>
     <div style={{display:"grid",gap:10,maxHeight:420,overflowY:"auto",padding:"16px 0"}}>{messages.map(m=><div key={m.id} style={{justifySelf:m.senderType==="CUSTOMER"?"start":"end",maxWidth:"88%",background:m.senderType==="CUSTOMER"?"#f3f1ed":"#eceff3",padding:12,borderRadius:10}}><p style={{margin:"0 0 6px",whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{m.body}</p><small style={{color:"#777"}}>{m.senderType==="CUSTOMER"?"Customer":m.staffName||"Support"} · {new Date(m.createdAt).toLocaleString()}</small></div>)}</div>
     <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0"}}><select value={status} onChange={e=>{setStatus(e.target.value);void update("",e.target.value)}} style={input}>{statuses.map(s=><option key={s} value={s}>{label(s)}</option>)}</select><span style={muted}>Status updates are saved immediately.</span></div>
     {selected.status!=="CLOSED"&&<form onSubmit={e=>{e.preventDefault();if(reply.trim())void update(reply.trim(),"")}} style={{display:"flex",gap:8}}><textarea value={reply} onChange={e=>setReply(e.target.value)} maxLength={3000} rows={3} placeholder="Write a response to the customer…" style={{...input,flex:1,resize:"vertical"}}/><button disabled={busy||!reply.trim()} style={sendButton}>{busy?"Sending…":"Send reply"}</button></form>}
    </>}
   </section>
  </div>
 </main>
}
const panel:React.CSSProperties={background:"#fff",border:"1px solid #e8e5df",borderRadius:12,padding:16};
const h2:React.CSSProperties={fontSize:18,margin:0};
const muted:React.CSSProperties={fontSize:12,color:"#777",lineHeight:1.5};
const input:React.CSSProperties={padding:"9px 10px",border:"1px solid #ddd",borderRadius:7,background:"#fff",font:"inherit",fontSize:13};
const item:React.CSSProperties={display:"grid",gap:5,textAlign:"left",padding:12,border:"1px solid #e8e5df",borderRadius:9,background:"#fff",cursor:"pointer"};
const sendButton:React.CSSProperties={padding:"10px 14px",border:0,borderRadius:8,background:"#171717",color:"#fff",fontWeight:700,cursor:"pointer"};
