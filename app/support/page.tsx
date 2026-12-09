"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Conversation = { id: string; subject: string | null; status: string; createdAt: string; updatedAt: string; business: { name: string; slug: string }; messages: { body: string; createdAt: string; senderType: string }[] };
type Message = { id: string; senderType: string; body: string; createdAt: string };
type Detail = { id: string; subject: string; status: string; business: { name: string; slug: string }; messages: Message[] };
const businesses = [{slug:"creation",name:"You & I Creation"},{slug:"management",name:"You & I Management"},{slug:"sweep-feet",name:"Sweep Feet Cleaning Services"},{slug:"autos",name:"You & I Autos"},{slug:"structural",name:"Structural"}];

export default function SupportPage() {
  const [signedIn,setSignedIn]=useState(false), [conversations,setConversations]=useState<Conversation[]>([]);
  const [selected,setSelected]=useState<Detail|null>(null), [guestToken,setGuestToken]=useState("");
  const [businessSlug,setBusinessSlug]=useState("creation"), [subject,setSubject]=useState(""), [message,setMessage]=useState(""), [orderReference,setOrderReference]=useState("");
  const [name,setName]=useState(""), [email,setEmail]=useState(""), [phone,setPhone]=useState("");
  const [reply,setReply]=useState(""), [busy,setBusy]=useState(false), [error,setError]=useState(""), [showStartForm,setShowStartForm]=useState(true);
  const headers=(token=guestToken):Record<string,string>=>token?{"x-support-access-token":token}:{};
  const loadList=useCallback(async()=>{try{const r=await fetch("/api/support",{cache:"no-store"});if(r.ok){const d=await r.json();setConversations(d.conversations||[]);setSignedIn(true)}else setSignedIn(false)}catch{}},[]);
  const loadDetail=useCallback(async(id:string,token=guestToken)=>{try{const saved=token||localStorage.getItem("yi_support_guest_"+id)||"";const r=await fetch("/api/support/"+id,{headers:headers(saved),cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load conversation");setSelected(d.conversation)}catch(e){setError(e instanceof Error?e.message:"Unable to load conversation")}},[guestToken]);
  useEffect(()=>{void loadList()},[loadList]);
  useEffect(()=>{if(signedIn)return;const id=localStorage.getItem("yi_support_guest_conversation")||"";const token=id?localStorage.getItem("yi_support_guest_"+id)||"":"";if(id&&token){setGuestToken(token);setShowStartForm(false);void loadDetail(id,token)}},[signedIn,loadDetail]);
  useEffect(()=>{if(!selected)return;const timer=setInterval(()=>{void loadDetail(selected.id)},5000);return()=>clearInterval(timer)},[selected?.id,loadDetail]);
  async function start(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/support",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({businessSlug,subject,message,name,email,phone,orderReference})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to start chat");setMessage("");if(d.guestAccessToken){setGuestToken(d.guestAccessToken);localStorage.setItem("yi_support_guest_"+d.conversation.id,d.guestAccessToken);localStorage.setItem("yi_support_guest_conversation",d.conversation.id)}setShowStartForm(false);await loadDetail(d.conversation.id,d.guestAccessToken||"");await loadList()}catch(e){setError(e instanceof Error?e.message:"Unable to start chat")}finally{setBusy(false)}}
  async function send(e:React.FormEvent){e.preventDefault();if(!selected||!reply.trim())return;setBusy(true);setError("");try{const r=await fetch("/api/support/"+selected.id,{method:"POST",headers:{"Content-Type":"application/json",...headers()},body:JSON.stringify({message:reply})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to send message");setReply("");await loadDetail(selected.id)}catch(e){setError(e instanceof Error?e.message:"Unable to send message")}finally{setBusy(false)}}
  const status=(s:string)=>s.replaceAll("_"," ").toLowerCase().replace(/^./,c=>c.toUpperCase());
  return <main style={{maxWidth:980,margin:"0 auto",padding:"28px 16px 60px",color:"#171717"}}>
    <Link href="/" style={{color:"#555",textDecoration:"none",fontSize:13}}>← Group Home</Link>
    <header style={{margin:"28px 0"}}><p style={{letterSpacing:2,fontSize:11,color:"#8a7048",fontWeight:700}}>YOU & I GROUP OF COMPANIES</p><h1 style={{fontSize:32,margin:"8px 0"}}>Customer Support</h1><p style={{color:"#666",lineHeight:1.6}}>Tell us what you need help with. Your message will go directly to the relevant business support team.</p></header>
    {error&&<p role="alert" style={{background:"#fff2f0",padding:12,borderRadius:8,color:"#9b2525"}}>{error}</p>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",gap:18,alignItems:"start"}}>
      <section style={{border:"1px solid #e8e5df",borderRadius:14,padding:18,background:"#fff"}}>
        {selected&&!showStartForm?<><h2 style={{fontSize:18,marginTop:0}}>Your support chat</h2><p style={{fontSize:14,color:"#666",lineHeight:1.6}}>Your conversation is saved on this device. Continue in the chat beside this panel.</p><button type="button" onClick={()=>setShowStartForm(true)} style={smallButton}>Start a new conversation</button></>:<><h2 style={{fontSize:18,marginTop:0}}>Start a conversation</h2>
        <form onSubmit={start} style={{display:"grid",gap:12}}>
          <label style={{fontSize:13}}>Business<select value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)} style={field}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select></label>
          <label style={{fontSize:13}}>What do you need help with?<input required minLength={3} maxLength={120} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Help with my order" style={field}/></label>
          {!signedIn&&<><label style={{fontSize:13}}>Your name<input required value={name} onChange={e=>setName(e.target.value)} style={field}/></label><label style={{fontSize:13}}>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={field}/></label><label style={{fontSize:13}}>Phone number<input required value={phone} onChange={e=>setPhone(e.target.value)} style={field}/></label></>}
          <label style={{fontSize:13}}>Order reference (optional)<input value={orderReference} onChange={e=>setOrderReference(e.target.value)} placeholder="Enter your order reference if this is order-related" style={field}/></label>
          <label style={{fontSize:13}}>Your message<textarea required maxLength={3000} rows={5} value={message} onChange={e=>setMessage(e.target.value)} placeholder="How can we help?" style={{...field,resize:"vertical"}}/></label>
          <button disabled={busy} style={button}>{busy?"Sending…":"Start chat"}</button>
        </form></>}
      </section>
      <section style={{border:"1px solid #e8e5df",borderRadius:14,padding:18,background:"#fff",minHeight:320}}>
        <h2 style={{fontSize:18,marginTop:0}}>Your conversations</h2>
        {selected?<><button type="button" onClick={()=>setSelected(null)} style={{...smallButton,marginBottom:12}}>← All conversations</button><h3 style={{fontSize:16}}>{selected.subject}</h3><p style={{fontSize:12,color:"#777"}}>{selected.business.name} · {status(selected.status)}</p><div style={{display:"grid",gap:10,maxHeight:360,overflowY:"auto",padding:"8px 0"}}>{selected.messages.map(m=><div key={m.id} style={{justifySelf:m.senderType==="CUSTOMER"?"end":"start",maxWidth:"88%",background:m.senderType==="CUSTOMER"?"#f1eee8":"#f5f5f5",padding:12,borderRadius:12}}><p style={{margin:0,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{m.body}</p><small style={{color:"#777"}}>{m.senderType==="CUSTOMER"?"You":"Support"} · {new Date(m.createdAt).toLocaleString()}</small></div>)}</div>{selected.status!=="CLOSED"&&<form onSubmit={send} style={{display:"flex",gap:8,marginTop:12}}><input value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a reply…" maxLength={3000} style={{...field,flex:1,margin:0}}/><button disabled={busy||!reply.trim()} style={button}>Send</button></form>}</>:conversations.length? <div style={{display:"grid",gap:8}}>{conversations.map(c=><button key={c.id} onClick={()=>void loadDetail(c.id)} style={conversationButton}><strong>{c.subject||"Customer enquiry"}</strong><span style={{fontSize:12,color:"#777"}}>{c.business.name} · {status(c.status)}</span><span style={{fontSize:13,color:"#555"}}>{c.messages[0]?.body||"No messages yet"}</span></button>)}</div>:<p style={{color:"#777",fontSize:14,lineHeight:1.6}}>No conversations yet. Start a chat and our team will respond here. Sign in to keep your conversations together across devices.</p>}
      </section>
    </div>
    <p style={{fontSize:12,color:"#888",marginTop:18}}>Messages refresh automatically while this page is open. Please do not send passwords or payment card details in chat.</p>
  </main>;
}
const field:React.CSSProperties={display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:"11px 12px",border:"1px solid #ddd9d1",borderRadius:8,font:"inherit",background:"#fff"};
const button:React.CSSProperties={padding:"12px 16px",border:0,borderRadius:8,background:"#171717",color:"#fff",fontWeight:700,cursor:"pointer"};
const smallButton:React.CSSProperties={padding:"8px 10px",border:"1px solid #ddd",borderRadius:7,background:"#fff",cursor:"pointer"};
const conversationButton:React.CSSProperties={display:"grid",gap:6,textAlign:"left",padding:12,border:"1px solid #e9e6e0",borderRadius:9,background:"#fff",cursor:"pointer"};
