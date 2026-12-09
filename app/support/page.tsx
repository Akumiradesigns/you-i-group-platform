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
    <style jsx>{`.support-shell{min-height:100vh;background:#f7f6f2;color:#26251f;padding:28px 22px 48px;font-family:inherit;overflow-x:hidden}
      .support-shell,.support-shell *{box-sizing:border-box}
      .support-wrap{width:100%;max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:0}
      .topline{width:100%;display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 0 58px;padding:0 0 17px;border-bottom:1px solid #e4e0d7}
      .brand{font-size:10px;letter-spacing:2.5px;font-weight:700;color:#8b7049;line-height:1.5}
      .home{font-size:12px;line-height:1.5;color:#5d5b56;text-decoration:none;white-space:nowrap}
      .home:hover,.quiet:hover{color:#a17e49}
      header{width:100%;padding:0 0 30px}
      .eyebrow{font-size:10px;line-height:1.5;letter-spacing:2.5px;color:#98794c;font-weight:700;margin:0 0 15px}
      h1{font-family:Georgia,serif;font-size:clamp(38px,6vw,58px);font-weight:400;letter-spacing:-1.5px;line-height:1.12;margin:0 0 14px;max-width:650px;overflow-wrap:break-word}
      .intro{font-size:14px;line-height:1.8;color:#77736b;max-width:520px;margin:0}
      .panel{width:100%;min-width:0;margin:0;background:#fff;border:1px solid #e8e3d9;border-radius:3px;padding:clamp(22px,4vw,36px);box-shadow:0 14px 42px rgba(48,39,24,.055)}
      .panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;padding-bottom:20px;border-bottom:1px solid #eeeae2}
      .panel-title{font-family:Georgia,serif;font-size:25px;line-height:1.3;font-weight:400;margin:0;color:#292720;overflow-wrap:break-word}
      .muted{font-size:12px;line-height:1.7;color:#89847a;margin:7px 0 0}
      .primary{display:inline-flex;justify-content:center;align-items:center;gap:12px;max-width:100%;min-height:48px;background:#25241f;color:#fff;border:1px solid #25241f;border-radius:2px;padding:14px 22px;font-size:10px;line-height:1.4;letter-spacing:1px;text-transform:uppercase;font-weight:600;cursor:pointer;text-decoration:none;white-space:normal;text-align:center;transition:background .2s,border-color .2s}
      .primary:hover{background:#806846;border-color:#806846}
      .primary:disabled{opacity:.55;cursor:not-allowed}
      .quiet{border:0;background:transparent;color:#806846;font-size:11px;line-height:1.5;letter-spacing:.2px;cursor:pointer;padding:7px 0;text-align:left}
      .form{display:grid;gap:19px;margin-top:25px;min-width:0}
      .field-label{display:grid;gap:8px;min-width:0;font-size:10px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:#6d685f}
      .field,.message-box{display:block;width:100%;min-width:0;max-width:100%;border:1px solid #e5e1d9;border-radius:2px;background:#fdfcf9;padding:13px 14px;color:#252421;font-family:inherit;font-size:14px;letter-spacing:0;text-transform:none;outline:none;line-height:1.55}
      .field{min-height:48px}
      .field:focus,.message-box:focus{border-color:#a58a60;box-shadow:0 0 0 3px rgba(154,128,87,.09)}
      .message-box{resize:vertical;min-height:132px;line-height:1.7}
      .contact-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-width:0}
      .form-note{font-size:11px;line-height:1.7;color:#928c81;margin:0}
      .error{width:100%;margin:0 0 18px;padding:13px 16px;background:#fbefed;border-left:2px solid #a94a3f;color:#8c3028;font-size:13px;line-height:1.65;overflow-wrap:anywhere}
      .list{display:grid;min-width:0}
      .conversation{display:flex;width:100%;min-width:0;justify-content:space-between;align-items:center;gap:14px;text-align:left;padding:18px 0;border:0;border-bottom:1px solid #efede8;background:transparent;cursor:pointer;color:inherit}
      .conversation:last-child{border-bottom:0}
      .conversation>span:first-child{min-width:0}
      .conversation strong{display:block;font-family:Georgia,serif;font-size:17px;line-height:1.4;font-weight:400;margin-bottom:6px;overflow-wrap:anywhere}
      .conversation small{display:block;font-size:11px;line-height:1.6;color:#8b867d;overflow-wrap:anywhere}
      .status{flex:0 0 auto;font-size:9px;line-height:1.5;letter-spacing:.8px;color:#806b49;text-transform:uppercase;white-space:nowrap}
      .chat{margin:0;min-width:0}
      .chat-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:20px;border-bottom:1px solid #efede8}
      .chat-head>div{min-width:0}
      .chat-business{font-size:9px;line-height:1.5;color:#98794c;letter-spacing:1.7px;text-transform:uppercase;margin:0 0 8px}
      .chat-subject{font-family:Georgia,serif;font-size:23px;line-height:1.35;font-weight:400;margin:0;overflow-wrap:anywhere}
      .messages{display:flex;flex-direction:column;gap:15px;min-width:0;min-height:260px;max-height:52vh;overflow:auto;padding:23px 0}
      .bubble{max-width:min(82%,560px);min-width:0;padding:13px 15px;font-size:13px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}
      .mine{align-self:flex-end;background:#292821;color:#fff;border-radius:3px 3px 0 3px}
      .theirs{align-self:flex-start;background:#f2f0eb;color:#33312c;border-radius:3px 3px 3px 0}
      .bubble-meta{display:block;font-size:9px;line-height:1.55;opacity:.62;margin-top:8px;overflow-wrap:anywhere}
      .composer{display:flex;align-items:stretch;gap:10px;min-width:0;padding-top:17px;border-top:1px solid #efede8}
      .composer .field{flex:1 1 auto;min-width:0}
      .composer .primary{flex:0 0 auto;min-height:48px;white-space:nowrap}
      .closed-note{font-size:12px;line-height:1.75;color:#817b70;padding-top:15px}
      .footer-note{width:100%;font-size:10px;line-height:1.8;color:#a39d92;text-align:center;margin:28px 0 0;letter-spacing:.1px}
      @media(max-width:600px){.support-shell{padding:20px 15px 36px}.topline{margin-bottom:39px;padding-bottom:14px}.brand{font-size:9px;letter-spacing:2px}header{padding-bottom:23px}.eyebrow{margin-bottom:12px}h1{font-size:clamp(36px,10vw,48px);letter-spacing:-1px;line-height:1.14;margin-bottom:12px}.intro{font-size:13px;line-height:1.8}.panel{padding:22px 18px}.panel-head{gap:12px}.panel-title{font-size:22px}.contact-grid{grid-template-columns:minmax(0,1fr);gap:14px}.messages{min-height:220px;max-height:48vh}.bubble{max-width:90%}.footer-note{margin-top:23px}}
      @media(max-width:380px){.support-shell{padding-left:12px;padding-right:12px}.panel{padding:19px 15px}.chat-head{flex-direction:column;gap:7px}.chat-head .quiet{align-self:flex-start}.composer{gap:7px}.composer .primary{padding:12px 13px;font-size:9px}.conversation{align-items:flex-start;gap:8px}.status{font-size:8px;white-space:normal;text-align:right;max-width:90px}}
`}</style>
    <div className="support-wrap">
      <nav className="topline"><span className="brand">YOU & I GROUP</span><Link className="home" href="/">← Group Home</Link></nav>
      <header>
        <p className="eyebrow">HERE WHEN YOU NEED US</p>
        <h1>How may we assist you?</h1>
        <p className="intro">A direct line to the right team for orders, services and anything you need.</p>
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
