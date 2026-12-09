"use client";
import { useCallback,useEffect,useState } from "react";
type Row={id:string;subject:string|null;status:string;businessName:string;businessSlug:string;customerName:string|null;customerEmail:string|null;customerPhone:string|null;lastMessage:string|null;lastMessageAt:string|null};
type Message={id:string;senderType:string;body:string;createdAt:string;staffName:string|null};
type Detail={id:string;subject:string|null;status:string;businessName:string;businessSlug:string;customerName:string|null;customerEmail:string|null;customerPhone:string|null;orderReference:string|null};
const statuses=["OPEN","ASSIGNED","WAITING_FOR_CUSTOMER","RESOLVED","CLOSED"];
const pretty=(v:string)=>v.replaceAll("_"," ").toLowerCase().replace(/^./,c=>c.toUpperCase());
export default function SupportInbox(){
 const [rows,setRows]=useState<Row[]>([]),[selected,setSelected]=useState<Detail|null>(null),[messages,setMessages]=useState<Message[]>([]),[reply,setReply]=useState(""),[status,setStatus]=useState("OPEN"),[filter,setFilter]=useState("ALL"),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{try{const r=await fetch("/api/support",{cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.conversations||[])}catch(e){setError(e instanceof Error?e.message:"Unable to load inbox.")}},[]);
 const open=useCallback(async(id:string)=>{try{const r=await fetch("/api/support?id="+encodeURIComponent(id),{cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error);setSelected(d.conversation);setMessages(d.messages||[]);setStatus(d.conversation.status)}catch(e){setError(e instanceof Error?e.message:"Unable to open conversation.")}},[]);
 useEffect(()=>{void load();const t=setInterval(load,10000);return()=>clearInterval(t)},[load]);
 useEffect(()=>{if(!selected)return;const t=setInterval(()=>void open(selected.id),5000);return()=>clearInterval(t)},[selected?.id,open]);
 async function save(message:string,nextStatus:string){if(!selected)return;setBusy(true);setError("");try{const r=await fetch("/api/support",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:selected.id,message,status:nextStatus})}),d=await r.json();if(!r.ok)throw new Error(d.error);setReply("");await open(selected.id);await load()}catch(e){setError(e instanceof Error?e.message:"Unable to save update.")}finally{setBusy(false)}}
 const visible=rows.filter(r=>filter==="ALL"||r.status===filter);
 return <main style={{maxWidth:1240,margin:"0 auto",padding:"30px 18px 60px",color:"#24231f"}}>
 <a href="/dashboard" style={{color:"#80683f",textDecoration:"none",fontSize:13}}>← Dashboard</a>
 <header style={{margin:"22px 0"}}><p style={{fontSize:11,letterSpacing:2,color:"#a78650",fontWeight:700}}>CUSTOMER EXPERIENCE</p><h1 style={{fontFamily:"Georgia,serif",fontSize:32,fontWeight:400,margin:"5px 0"}}>Customer support</h1><p style={{color:"#777",fontSize:14}}>Read and respond to conversations from your authorised business workspace.</p></header>
 {error&&<p role="alert" style={{padding:12,background:"#fff1ef",color:"#9b2525",borderRadius:8}}>{error}</p>}
 <div className="support-admin-grid" style={{display:"grid",gridTemplateColumns:"minmax(270px,.85fr) minmax(0,1.5fr)",gap:16,alignItems:"start"}}>
 <section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",flexWrap:"wrap"}}><h2 style={heading}>Messages ({visible.length})</h2><select value={filter} onChange={e=>setFilter(e.target.value)} style={field}><option value="ALL">All messages</option>{statuses.map(s=><option key={s} value={s}>{pretty(s)}</option>)}</select></div>
 <div style={{display:"grid",gap:8,marginTop:14}}>{visible.map(r=><button key={r.id} onClick={()=>void open(r.id)} style={{...item,borderColor:selected?.id===r.id?"#ad8a50":"#e8e5df"}}><strong>{r.subject||"Customer support"}</strong><span style={muted}>{r.customerName||"Guest customer"} · {r.businessName}</span><span style={{fontSize:13,color:"#555",overflowWrap:"anywhere"}}>{r.lastMessage||"No messages yet"}</span><small style={muted}>{pretty(r.status)} · {r.lastMessageAt?new Date(r.lastMessageAt).toLocaleString():""}</small></button>)}{!visible.length&&<p style={muted}>No conversations in this view.</p>}</div></section>
 <section style={{...panel,minHeight:500}}>{!selected?<p style={muted}>Select a conversation to read and respond.</p>:<>
 <div style={{borderBottom:"1px solid #eee",paddingBottom:12}}><h2 style={heading}>{selected.subject||"Customer support"}</h2><p style={muted}>{selected.customerName?selected.customerName+" · "+(selected.customerEmail||"No email")+(selected.customerPhone?" · "+selected.customerPhone:""):"Guest customer · No contact details provided"}</p><p style={muted}>{selected.businessName}{selected.orderReference?" · Order "+selected.orderReference:""}</p></div>
 <div style={{display:"grid",gap:10,maxHeight:460,overflowY:"auto",padding:"16px 0"}}>{messages.map(m=><div key={m.id} style={{justifySelf:m.senderType==="CUSTOMER"?"start":"end",maxWidth:"88%",background:m.senderType==="CUSTOMER"?"#f4f2ee":"#edf0f3",padding:12,borderRadius:11,overflowWrap:"anywhere"}}><p style={{margin:"0 0 6px",whiteSpace:"pre-wrap"}}>{m.body}</p><small style={{color:"#777"}}>{m.senderType==="CUSTOMER"?"Customer":m.staffName||"Support"} · {new Date(m.createdAt).toLocaleString()}</small></div>)}</div>
 <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",borderTop:"1px solid #eee",paddingTop:12}}><label htmlFor="support-status" style={muted}>Status</label><select id="support-status" value={status} onChange={e=>{setStatus(e.target.value);void save("",e.target.value)}} style={field}>{statuses.map(s=><option key={s} value={s}>{pretty(s)}</option>)}</select></div>
 {selected.status!=="CLOSED"&&<form onSubmit={e=>{e.preventDefault();if(reply.trim())void save(reply.trim(),"")}} style={{display:"flex",gap:8,marginTop:12}}><textarea value={reply} onChange={e=>setReply(e.target.value)} maxLength={3000} rows={3} placeholder="Write a reply…" style={{...field,flex:1,minWidth:0,resize:"vertical"}}/><button disabled={busy||!reply.trim()} style={send}>{busy?"Sending…":"Send reply"}</button></form>}
 </>}</section></div>
 <style jsx>{\`@media(max-width:760px){.support-admin-grid{grid-template-columns:1fr!important}}\`}</style>
 </main>;
}
const panel:React.CSSProperties={background:"#fff",border:"1px solid #e8e5df",borderRadius:14,padding:16};
const heading:React.CSSProperties={fontSize:19,fontWeight:600,margin:0};
const muted:React.CSSProperties={fontSize:12,color:"#777",lineHeight:1.55};
const field:React.CSSProperties={padding:"10px 11px",border:"1px solid #dcd8d0",borderRadius:8,background:"#fff",font:"inherit",fontSize:13,color:"#292823"};
const item:React.CSSProperties={display:"grid",gap:6,textAlign:"left",padding:13,border:"1px solid #e8e5df",borderRadius:10,background:"#fff",cursor:"pointer",width:"100%"};
const send:React.CSSProperties={padding:"10px 15px",border:0,borderRadius:8,background:"#24231f",color:"#fff",fontWeight:700,cursor:"pointer"};
