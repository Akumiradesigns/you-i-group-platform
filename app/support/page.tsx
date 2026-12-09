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
  const [reply,setReply]=useState(""), [busy,setBusy]=useState(false), [error,setError]=useState(""), [showStartForm,setShowStartForm]=useState(false);
  const headers=(token=guestToken):Record<string,string>=>token?{"x-support-access-token":token}:{};
  const loadList=useCallback(async()=>{try{const r=await fetch("/api/support",{cache:"no-store"});if(r.ok){const d=await r.json();setConversations(d.conversations||[]);setSignedIn(true)}else setSignedIn(false)}catch{}},[]);
  const loadDetail=useCallback(async(id:string,token=guestToken)=>{try{const saved=token||localStorage.getItem("yi_support_guest_"+id)||"";const r=await fetch("/api/support/"+id,{headers:headers(saved),cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load conversation");setSelected(d.conversation)}catch(e){setError(e instanceof Error?e.message:"Unable to load conversation")}},[guestToken]);
  useEffect(()=>{void loadList()},[loadList]);
  useEffect(()=>{if(signedIn)return;const id=localStorage.getItem("yi_support_guest_conversation")||"";const token=id?localStorage.getItem("yi_support_guest_"+id)||"":"";if(id&&token){setGuestToken(token);setShowStartForm(false);void loadDetail(id,token)}},[signedIn,loadDetail]);
  useEffect(()=>{if(!selected)return;const timer=setInterval(()=>{void loadDetail(selected.id)},5000);return()=>clearInterval(timer)},[selected?.id,loadDetail]);

  async function start(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError("");
    try{
      const r=await fetch("/api/support",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({businessSlug,subject,message,name,email,phone,orderReference})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to start chat");
      setMessage("");setSubject("");setOrderReference("");
      if(d.guestAccessToken){setGuestToken(d.guestAccessToken);localStorage.setItem("yi_support_guest_"+d.conversation.id,d.guestAccessToken);localStorage.setItem("yi_support_guest_conversation",d.conversation.id)}
      setShowStartForm(false);await loadDetail(d.conversation.id,d.guestAccessToken||"");await loadList();
    }catch(e){setError(e instanceof Error?e.message:"Unable to start chat")}finally{setBusy(false)}
  }
  async function send(e:React.FormEvent){
    e.preventDefault();if(!selected||!reply.trim())return;setBusy(true);setError("");
    try{
      const r=await fetch("/api/support/"+selected.id,{method:"POST",headers:{"Content-Type":"application/json",...headers()},body:JSON.stringify({message:reply})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to send message");
      setReply("");await loadDetail(selected.id);
    }catch(e){setError(e instanceof Error?e.message:"Unable to send message")}finally{setBusy(false)}
  }
  const status=(s:string)=>s.replaceAll("_"," ").toLowerCase().replace(/^./,c=>c.toUpperCase());
  const startNew=()=>{setSelected(null);setError("");setShowStartForm(true)};
  const backToHome=()=>{setSelected(null);setShowStartForm(false);setError("");void loadList()};

  return <main className="support-shell">
    <style jsx>{`
      .support-shell{min-height:100vh;background:#f7f6f3;color:#20201e;padding:26px 18px 64px;font-family:inherit}
      .support-wrap{max-width:760px;margin:0 auto}
      .topline{display:flex;justify-content:space-between;align-items:center;margin-bottom:54px}
      .brand{font-size:10px;letter-spacing:2.3px;font-weight:700;color:#8b7049}
      .home{font-size:13px;color:#5d5b56;text-decoration:none}
      .eyebrow{font-size:10px;letter-spacing:2.4px;color:#94794f;font-weight:700;margin:0 0 12px}
      h1{font-family:Georgia,serif;font-size:clamp(34px,7vw,48px);font-weight:400;letter-spacing:-1.5px;line-height:1.08;margin:0 0 13px}
      .intro{font-size:14px;line-height:1.8;color:#77736b;max-width:480px;margin:0}
      .panel{margin-top:34px;background:#fff;border:1px solid #eae7e0;border-radius:5px;padding:clamp(20px,5vw,34px);box-shadow:0 12px 40px rgba(30,25,15,.035)}
      .panel-head{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:20px;border-bottom:1px solid #efede8}
      .panel-title{font-family:Georgia,serif;font-size:23px;font-weight:400;margin:0}
      .muted{font-size:12px;color:#88847c;line-height:1.7}
      .primary{display:inline-flex;justify-content:center;align-items:center;gap:12px;background:#20201e;color:#fff;border:1px solid #20201e;border-radius:2px;padding:14px 20px;font-size:12px;letter-spacing:.4px;font-weight:600;cursor:pointer;text-decoration:none;transition:background .2s}
      .primary:hover{background:#51432e;border-color:#51432e}
      .quiet{border:0;background:transparent;color:#766345;font-size:12px;cursor:pointer;padding:8px 0}
      .form{display:grid;gap:18px;margin-top:24px}
      .field-label{display:grid;gap:8px;font-size:11px;letter-spacing:.4px;color:#65615a}
      .field,.message-box{width:100%;box-sizing:border-box;border:1px solid #e4e1da;border-radius:2px;background:#fff;padding:13px 14px;color:#252421;font:inherit;font-size:14px;outline:none}
      .field:focus,.message-box:focus{border-color:#9a8057;box-shadow:0 0 0 2px rgba(154,128,87,.1)}
      .message-box{resize:vertical;min-height:120px;line-height:1.6}
      .contact-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .form-note{font-size:11px;line-height:1.6;color:#99948b;margin:0}
      .error{margin-top:20px;padding:12px 14px;background:#fbefed;border-left:2px solid #a94a3f;color:#8c3028;font-size:13px}
      .list{display:grid}
      .conversation{display:flex;justify-content:space-between;align-items:center;gap:16px;text-align:left;padding:18px 0;border:0;border-bottom:1px solid #efede8;background:transparent;cursor:pointer;color:inherit}
      .conversation:last-child{border-bottom:0}
      .conversation strong{display:block;font-family:Georgia,serif;font-size:17px;font-weight:400;margin-bottom:6px}
      .conversation small{font-size:11px;color:#8b867d}
      .status{font-size:10px;letter-spacing:.5px;color:#806b49;text-transform:uppercase;white-space:nowrap}
      .chat{margin-top:0}
      .chat-head{display:flex;justify-content:space-between;align-items:center;gap:14px;padding-bottom:20px;border-bottom:1px solid #efede8}
      .chat-business{font-size:11px;color:#8b7049;letter-spacing:1px;text-transform:uppercase;margin:0 0 6px}
      .chat-subject{font-family:Georgia,serif;font-size:21px;font-weight:400;margin:0}
      .messages{display:flex;flex-direction:column;gap:16px;min-height:280px;max-height:52vh;overflow:auto;padding:24px 2px}
      .bubble{max-width:82%;padding:13px 15px;font-size:14px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
      .mine{align-self:flex-end;background:#282722;color:#fff;border-radius:3px 3px 0 3px}
      .theirs{align-self:flex-start;background:#f2f0eb;color:#33312c;border-radius:3px 3px 3px 0}
      .bubble-meta{display:block;font-size:10px;opacity:.62;margin-top:7px}
      .composer{display:flex;align-items:flex-end;gap:10px;padding-top:18px;border-top:1px solid #efede8}
      .composer .field{flex:1;min-height:48px}
      .composer .primary{min-height:48px}
      .closed-note{font-size:12px;color:#817b70;padding-top:16px}
      .footer-note{font-size:11px;color:#aaa49a;text-align:center;margin-top:22px;line-height:1.7}
      @media(max-width:560px){.support-shell{padding:20px 15px 48px}.topline{margin-bottom:42px}.contact-grid{grid-template-columns:1fr}.panel{margin-top:26px}.conversation{align-items:flex-start}.composer{gap:7px}.composer .primary{padding:13px 14px}.messages{min-height:240px}}
    `}</style>
    <div className="support-wrap">
      <nav className="topline"><span className="brand">YOU & I GROUP</span><Link className="home" href="/">← Group Home</Link></nav>
      <header>
        <p className="eyebrow">HERE WHEN YOU NEED US</p>
        <h1>How may we<br/>assist you?</h1>
        <p className="intro">Speak directly with the right team. Whether it’s an order, a service or a question, we’re here to help.</p>
      </header>

      {error&&<div className="error" role="alert">{error}</div>}

      {selected&&!showStartForm ? (
        <section className="panel chat" aria-label="Support conversation">
          <div className="chat-head">
            <div><p className="chat-business">{selected.business.name}</p><h2 className="chat-subject">{selected.subject}</h2><p className="muted">{status(selected.status)}</p></div>
            <button type="button" className="quiet" onClick={startNew}>New conversation +</button>
          </div>
          <div className="messages" aria-live="polite">
            {selected.messages.map(m=><div key={m.id} className={`bubble ${m.senderType==="CUSTOMER"?"mine":"theirs"}`}>{m.body}<span className="bubble-meta">{m.senderType==="CUSTOMER"?"You":"You & I Support"} · {new Date(m.createdAt).toLocaleString()}</span></div>)}
          </div>
          {selected.status!=="CLOSED" ? <form className="composer" onSubmit={send}><input className="field" aria-label="Write a message" value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write your message…" maxLength={3000}/><button className="primary" disabled={busy||!reply.trim()}>{busy?"Sending…":"Send ↗"}</button></form> : <p className="closed-note">This conversation has been closed. Start a new conversation if you need further assistance.</p>}
          <button type="button" className="quiet" onClick={backToHome}>← Back to support</button>
        </section>
      ) : showStartForm ? (
        <section className="panel">
          <div className="panel-head"><h2 className="panel-title">Start a conversation</h2><button type="button" className="quiet" onClick={backToHome}>Cancel</button></div>
          <form className="form" onSubmit={start}>
            <label className="field-label">Which team would you like to reach?
              <select className="field" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select>
            </label>
            <label className="field-label">Subject
              <input className="field" required minLength={3} maxLength={120} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="What can we help you with?"/>
            </label>
            <label className="field-label">Your message
              <textarea className="message-box" required maxLength={3000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Tell us a little about what you need…"/>
            </label>
            {!signedIn&&<><div><p className="field-label" style={{marginBottom:10}}>Your contact details</p><div className="contact-grid">
              <label className="field-label">Name<input className="field" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
              <label className="field-label">Email<input className="field" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
              <label className="field-label">Phone<input className="field" required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number"/></label>
            </div><p className="form-note" style={{marginTop:9}}>Only needed when you start your first guest conversation. We’ll remember this conversation on this device.</p></div></>}
            <label className="field-label">Order reference <span className="muted">(optional)</span>
              <input className="field" value={orderReference} onChange={e=>setOrderReference(e.target.value)} placeholder="Add this if your question is about an order"/>
            </label>
            <button className="primary" disabled={busy}>{busy?"Opening chat…":"Start chat  ↗"}</button>
          </form>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">{signedIn&&conversations.length?"Your conversations":"We’re ready to help"}</h2><p className="muted">{signedIn&&conversations.length?"Continue a previous conversation or start a new one.":"Our support team is just a message away."}</p></div></div>
          {conversations.length>0&&<div className="list">{conversations.map(c=><button type="button" className="conversation" key={c.id} onClick={()=>void loadDetail(c.id)}><span><strong>{c.subject||"Customer enquiry"}</strong><small>{c.business.name} · Updated {new Date(c.updatedAt).toLocaleDateString()}</small></span><span className="status">{status(c.status)} →</span></button>)}</div>}
          <div style={{paddingTop:conversations.length?22:4}}><button type="button" className="primary" onClick={startNew}>Chat with Support <span aria-hidden="true">↗</span></button></div>
        </section>
      )}
      <p className="footer-note">Your conversation is private to the selected business support team. Please don’t share passwords or payment card details.</p>
    </div>
  </main>;
}
