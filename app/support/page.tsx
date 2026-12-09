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
  useEffect(()=>{if(signedIn)return;const id=localStorage.getItem("yi_support_guest_conversation")||"";const token=id?localStorage.getItem("yi_support_guest_"+id)||"":"";
    if(id&&token){setGuestToken(token);setShowStartForm(false);void loadDetail(id,token)}},[signedIn,loadDetail]);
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

  return <main className="support-page">
    <style jsx>{`
      .support-page{min-height:100vh;background:#f5f3ee;color:#24231f;font-family:inherit}
      .support-page *{box-sizing:border-box}
      .hero{background:#191a17;color:#fff;padding:26px 28px 64px;position:relative;overflow:hidden}
      .hero:after{content:"";position:absolute;width:440px;height:440px;border:1px solid rgba(190,160,111,.13);border-radius:50%;right:-120px;top:40px;pointer-events:none}
      .hero:before{content:"";position:absolute;width:300px;height:300px;border:1px solid rgba(190,160,111,.10);border-radius:50%;right:-48px;top:110px;pointer-events:none}
      .hero-inner{max-width:1120px;margin:0 auto;position:relative;z-index:1}
      .nav{display:flex;justify-content:space-between;align-items:center;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,.13)}
      .brand{font-size:10px;font-weight:700;letter-spacing:3px;color:#c7a878}
      .home{font-size:12px;color:#e4dfd4;text-decoration:none;letter-spacing:.2px}
      .home:hover{color:#c7a878}
      .hero-copy{max-width:720px;padding-top:54px}
      .eyebrow{font-size:9px;line-height:1.6;letter-spacing:3px;text-transform:uppercase;color:#c5a575;font-weight:700;margin:0 0 18px}
      h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(42px,6vw,68px);line-height:1.08;letter-spacing:-1.8px;margin:0 0 18px;color:#f8f6f1}
      .hero-text{font-size:14px;line-height:1.9;color:#c4c0b6;max-width:500px;margin:0}
      .hero-rule{width:54px;height:1px;background:#b18e5d;margin-top:28px}
      .main-area{max-width:980px;margin:-28px auto 0;padding:0 24px 54px;position:relative;z-index:2}
      .panel{background:#fff;border:1px solid #e9e5dc;box-shadow:0 18px 50px rgba(35,31,23,.07);padding:clamp(24px,4vw,42px);min-width:0}
      .panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:23px;border-bottom:1px solid #eeebe5}
      .section-kicker{font-size:9px;line-height:1.6;letter-spacing:2px;color:#a18355;text-transform:uppercase;font-weight:700;margin:0 0 9px}
      .panel-title{font-family:Georgia,serif;font-size:clamp(23px,3vw,29px);font-weight:400;line-height:1.3;margin:0;color:#26251f}
      .muted{font-size:12px;line-height:1.75;color:#817d74;margin:7px 0 0}
      .primary{display:inline-flex;justify-content:center;align-items:center;gap:13px;min-height:48px;padding:14px 23px;background:#24241f;color:#fff;border:1px solid #24241f;font-size:10px;line-height:1.4;letter-spacing:1.4px;text-transform:uppercase;font-weight:600;text-decoration:none;cursor:pointer;transition:background .2s,border-color .2s}
      .primary:hover{background:#8b7049;border-color:#8b7049}
      .primary:disabled{opacity:.5;cursor:not-allowed}
      .quiet{border:0;background:none;padding:7px 0;color:#8a704c;font-size:11px;line-height:1.5;letter-spacing:.3px;cursor:pointer;text-align:left}
      .quiet:hover{color:#292821}
      .error{margin:0 0 18px;padding:13px 15px;background:#fbefed;border-left:2px solid #a94a3f;color:#8c3028;font-size:13px;line-height:1.65;overflow-wrap:anywhere}
      .list{display:grid}
      .conversation{width:100%;display:flex;justify-content:space-between;align-items:center;gap:18px;padding:21px 0;border:0;border-bottom:1px solid #efede8;background:transparent;text-align:left;color:inherit;cursor:pointer}
      .conversation:last-child{border-bottom:0}
      .conversation-copy{min-width:0}
      .conversation strong{display:block;font-family:Georgia,serif;font-size:18px;font-weight:400;line-height:1.4;margin-bottom:6px;overflow-wrap:anywhere}
      .conversation small{display:block;font-size:11px;line-height:1.6;color:#8b867d}
      .status{flex:0 0 auto;font-size:9px;line-height:1.5;letter-spacing:1px;color:#90734c;text-transform:uppercase;white-space:nowrap}
      .empty{padding:30px 0 26px;text-align:center}
      .empty-mark{width:42px;height:42px;border:1px solid #e7dfd1;border-radius:50%;display:grid;place-items:center;color:#9b7e53;font-family:Georgia,serif;font-size:20px;margin:0 auto 17px}
      .empty-title{font-family:Georgia,serif;font-size:22px;font-weight:400;margin:0 0 8px}
      .empty-text{font-size:12px;line-height:1.8;color:#858076;max-width:360px;margin:0 auto 22px}
      .form{display:grid;gap:21px;padding-top:25px;min-width:0}
      .field-label{display:grid;gap:8px;min-width:0;font-size:9px;line-height:1.6;letter-spacing:1.5px;text-transform:uppercase;color:#6e6a61}
      .field,.message-box{display:block;width:100%;min-width:0;max-width:100%;border:1px solid #e5e1d9;border-radius:0;background:#fdfcf9;padding:14px 15px;color:#292821;font-family:inherit;font-size:14px;letter-spacing:0;text-transform:none;outline:none;line-height:1.55}
      .field{min-height:49px}
      .field:focus,.message-box:focus{border-color:#a58a60;box-shadow:0 0 0 3px rgba(154,128,87,.08)}
      .message-box{resize:vertical;min-height:145px;line-height:1.75}
      .contact-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}
      .form-note{font-size:11px;line-height:1.7;color:#918b80;margin:9px 0 0}
      .form-actions{display:flex;align-items:center;gap:20px;padding-top:3px}
      .chat-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;padding-bottom:22px;border-bottom:1px solid #eeebe5}
      .chat-head>div{min-width:0}
      .chat-business{font-size:9px;line-height:1.6;letter-spacing:2px;color:#a18355;text-transform:uppercase;font-weight:700;margin:0 0 9px}
      .chat-subject{font-family:Georgia,serif;font-size:clamp(22px,3vw,28px);line-height:1.3;font-weight:400;margin:0;overflow-wrap:anywhere}
      .messages{display:flex;flex-direction:column;gap:16px;min-width:0;min-height:270px;max-height:52vh;overflow:auto;padding:26px 0}
      .bubble{max-width:min(78%,580px);min-width:0;padding:14px 16px;font-size:13px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}
      .mine{align-self:flex-end;background:#24241f;color:#fff;border-radius:2px 2px 0 2px}
      .theirs{align-self:flex-start;background:#f2f0eb;color:#33312c;border-radius:2px 2px 2px 0}
      .bubble-meta{display:block;font-size:9px;line-height:1.55;opacity:.62;margin-top:8px}
      .composer{display:flex;align-items:stretch;gap:10px;padding-top:18px;border-top:1px solid #eeebe5;min-width:0}
      .composer .field{flex:1 1 auto;min-width:0}
      .composer .primary{flex:0 0 auto;white-space:nowrap}
      .closed-note{font-size:12px;line-height:1.8;color:#817b70;padding:17px 0;border-top:1px solid #eeebe5}
      .back-row{padding-top:18px}
      .footer{max-width:980px;margin:0 auto;padding:0 24px 32px;text-align:center;font-size:10px;line-height:1.8;letter-spacing:.2px;color:#9b968b}
      @media(max-width:640px){
        .hero{padding:20px 18px 58px}.hero-copy{padding-top:43px}.hero-text{font-size:13px}
        .main-area{padding:0 14px 42px}.panel{padding:24px 19px}
        .panel-head{gap:12px}.contact-grid{grid-template-columns:1fr;gap:15px}
        .messages{min-height:220px;max-height:48vh}.bubble{max-width:88%}
        .footer{padding:0 18px 26px}
      }
      @media(max-width:390px){
        .hero{padding-left:15px;padding-right:15px}.brand{font-size:9px;letter-spacing:2px}
        .main-area{padding-left:10px;padding-right:10px}.panel{padding:21px 15px}
        .chat-head{flex-direction:column;gap:7px}.composer{gap:7px}
        .composer .primary{padding:12px 13px;font-size:9px}
        .conversation{align-items:flex-start;gap:8px}.status{font-size:8px;white-space:normal;text-align:right;max-width:85px}
        .form-actions{align-items:flex-start;flex-direction:column;gap:8px}
      }
    `}</style>

    <section className="hero">
      <div className="hero-inner">
        <nav className="nav"><span className="brand">YOU & I GROUP</span><Link className="home" href="/">← &nbsp;Group Home</Link></nav>
        <div className="hero-copy">
          <p className="eyebrow">PERSONAL CUSTOMER SUPPORT</p>
          <h1>Here to make<br/>things easier.</h1>
          <p className="hero-text">Speak directly with the right team for assistance with your order, a service or any question you may have.</p>
          <div className="hero-rule"/>
        </div>
      </div>
    </section>

    <div className="main-area">
      {error&&<div className="error" role="alert">{error}</div>}

      {selected&&!showStartForm ? (
        <section className="panel" aria-label="Support conversation">
          <div className="chat-head">
            <div><p className="chat-business">{selected.business.name}</p><h2 className="chat-subject">{selected.subject}</h2><p className="muted">{status(selected.status)}</p></div>
            <button type="button" className="quiet" onClick={startNew}>＋ New conversation</button>
          </div>
          <div className="messages" aria-live="polite">
            {selected.messages.map(m=><div key={m.id} className={`bubble ${m.senderType==="CUSTOMER"?"mine":"theirs"}`}>{m.body}<span className="bubble-meta">{m.senderType==="CUSTOMER"?"You":"You & I Support"} · {new Date(m.createdAt).toLocaleString()}</span></div>)}
          </div>
          {selected.status!=="CLOSED" ? <form className="composer" onSubmit={send}><input className="field" aria-label="Write a message" value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a message…" maxLength={3000}/><button className="primary" disabled={busy||!reply.trim()}>{busy?"Sending…":"Send ↗"}</button></form> : <p className="closed-note">This conversation has been closed. You can start a new conversation whenever you need us.</p>}
          <div className="back-row"><button type="button" className="quiet" onClick={backToHome}>← Back to support</button></div>
        </section>
      ) : showStartForm ? (
        <section className="panel">
          <div className="panel-head"><div><p className="section-kicker">LET’S GET STARTED</p><h2 className="panel-title">Start a conversation</h2><p className="muted">Choose a team and tell us how we can help.</p></div><button type="button" className="quiet" onClick={backToHome}>Cancel</button></div>
          <form className="form" onSubmit={start}>
            <label className="field-label">Your support team
              <select className="field" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select>
            </label>
            <label className="field-label">What is this about?
              <input className="field" required minLength={3} maxLength={120} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Help with my order"/>
            </label>
            <label className="field-label">Your message
              <textarea className="message-box" required maxLength={3000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write your message here…"/>
            </label>
            {!signedIn&&<div><p className="field-label" style={{marginBottom:12}}>A few details so we can reach you</p><div className="contact-grid">
              <label className="field-label">Name<input className="field" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
              <label className="field-label">Email<input className="field" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/></label>
              <label className="field-label">Phone<input className="field" required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number"/></label>
            </div><p className="form-note">You only need to provide these details when starting your first guest conversation on this device.</p></div>}
            <label className="field-label">Order reference <span style={{color:"#918b80",letterSpacing:0,textTransform:"none"}}>— optional</span>
              <input className="field" value={orderReference} onChange={e=>setOrderReference(e.target.value)} placeholder="Add an order number if relevant"/>
            </label>
            <div className="form-actions"><button className="primary" disabled={busy}>{busy?"Opening conversation…":"Start conversation ↗"}</button><span className="form-note">Your message will go directly to the selected team.</span></div>
          </form>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-head"><div><p className="section-kicker">WE’RE READY WHEN YOU ARE</p><h2 className="panel-title">{signedIn&&conversations.length?"Your conversations":"How can we help today?"}</h2><p className="muted">{signedIn&&conversations.length?"Pick up where you left off, or start a new conversation.":"Our teams are available to help with orders, services and enquiries."}</p></div></div>
          {conversations.length>0 ? <div className="list">{conversations.map(c=><button type="button" className="conversation" key={c.id} onClick={()=>void loadDetail(c.id)}><span className="conversation-copy"><strong>{c.subject||"Customer enquiry"}</strong><small>{c.business.name} &nbsp;·&nbsp; Updated {new Date(c.updatedAt).toLocaleDateString()}</small></span><span className="status">{status(c.status)} &nbsp;→</span></button>)}</div> : <div className="empty"><div className="empty-mark">i</div><h3 className="empty-title">A real person is one message away.</h3><p className="empty-text">Start a private conversation with the team best placed to assist you. You can return to it here on this device.</p></div>}
          <button type="button" className="primary" onClick={startNew}>{conversations.length?"Start a new conversation":"Contact customer support"} <span aria-hidden="true">↗</span></button>
        </section>
      )}
    </div>
    <p className="footer">Private support for all You & I Group businesses. Please never share passwords or full payment card details in chat.</p>
  </main>;
}
