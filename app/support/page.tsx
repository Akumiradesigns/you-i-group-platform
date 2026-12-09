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
      .support-page{min-height:100vh;background:#f4f6f8;color:#202b36;font-family:inherit}
      .support-page *{box-sizing:border-box}
      .topbar{height:76px;background:#fff;border-bottom:1px solid #e8edf1;display:flex;align-items:center}
      .topbar-inner{width:min(1160px,100%);padding:0 28px;margin:auto;display:flex;align-items:center;justify-content:space-between}
      .brand{font-size:12px;font-weight:750;letter-spacing:2.2px;color:#172b3c}
      .home{font-size:13px;color:#536575;text-decoration:none;transition:color .2s}
      .home:hover{color:#b08b58}
      .page-wrap{width:min(1080px,100%);margin:0 auto;padding:54px 28px 64px}
      .intro{margin-bottom:32px}
      .eyebrow{font-size:10px;letter-spacing:2px;text-transform:uppercase;font-weight:700;color:#9a794e;margin:0 0 12px}
      h1{font-size:clamp(34px,5vw,48px);line-height:1.12;letter-spacing:-1.5px;font-weight:550;color:#182b3a;margin:0 0 12px}
      .intro-text{font-size:15px;line-height:1.75;color:#687887;margin:0;max-width:620px}
      .content-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(250px,.85fr);gap:22px;align-items:start}
      .panel{background:#fff;border:1px solid #e5eaee;border-radius:12px;box-shadow:0 8px 28px rgba(24,43,58,.045);padding:30px;min-width:0}
      .panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;padding-bottom:22px;border-bottom:1px solid #edf0f2}
      .section-kicker{font-size:10px;letter-spacing:1.7px;text-transform:uppercase;font-weight:700;color:#9a794e;margin:0 0 9px}
      .panel-title{font-size:24px;line-height:1.3;letter-spacing:-.45px;font-weight:600;color:#1c2e3d;margin:0}
      .muted{font-size:13px;line-height:1.7;color:#778592;margin:7px 0 0}
      .primary{display:inline-flex;justify-content:center;align-items:center;gap:12px;min-height:48px;padding:13px 20px;background:#1d3447;color:#fff;border:1px solid #1d3447;border-radius:6px;font-size:12px;font-weight:650;letter-spacing:.15px;text-decoration:none;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}
      .primary:hover{background:#294b62;border-color:#294b62;transform:translateY(-1px)}
      .primary:disabled{opacity:.5;cursor:not-allowed;transform:none}
      .quiet{border:0;background:none;padding:7px 0;color:#8a704c;font-size:12px;font-weight:600;cursor:pointer;text-align:left}
      .quiet:hover{color:#243b4d}
      .error{margin:0 0 18px;padding:13px 15px;background:#fff2f0;border:1px solid #f3d4ce;border-radius:6px;color:#963e34;font-size:13px;line-height:1.6;overflow-wrap:anywhere}
      .list{display:grid}
      .conversation{width:100%;display:flex;justify-content:space-between;align-items:center;gap:18px;padding:19px 0;border:0;border-bottom:1px solid #edf0f2;background:transparent;text-align:left;color:inherit;cursor:pointer}
      .conversation:last-child{border-bottom:0}
      .conversation-copy{min-width:0}
      .conversation strong{display:block;font-size:15px;font-weight:650;line-height:1.45;margin-bottom:5px;overflow-wrap:anywhere;color:#243747}
      .conversation small{display:block;font-size:12px;line-height:1.6;color:#84919c}
      .status{flex:0 0 auto;font-size:10px;font-weight:650;color:#8b704b;white-space:nowrap}
      .empty{padding:32px 0 26px}
      .empty-mark{width:42px;height:42px;background:#f1f5f7;border-radius:10px;display:grid;place-items:center;color:#456176;font-size:18px;font-weight:650;margin-bottom:16px}
      .empty-title{font-size:19px;font-weight:650;letter-spacing:-.25px;color:#243747;margin:0 0 8px}
      .empty-text{font-size:13px;line-height:1.75;color:#778592;max-width:390px;margin:0}
      .side-card{background:#1d3447;color:#fff;border-radius:12px;padding:27px;min-width:0}
      .side-icon{width:38px;height:38px;border:1px solid rgba(255,255,255,.22);border-radius:9px;display:grid;place-items:center;color:#d5b98e;margin-bottom:19px;font-size:17px}
      .side-title{font-size:20px;line-height:1.35;font-weight:600;margin:0 0 9px}
      .side-copy{font-size:13px;line-height:1.75;color:#c3d0d9;margin:0 0 21px}
      .side-rule{height:1px;background:rgba(255,255,255,.16);margin:20px 0}
      .side-note{font-size:11px;line-height:1.7;color:#b8c6d0;margin:0}
      .form{display:grid;gap:20px;padding-top:24px;min-width:0}
      .field-label{display:grid;gap:8px;min-width:0;font-size:11px;font-weight:650;color:#526271}
      .field,.message-box{display:block;width:100%;min-width:0;max-width:100%;border:1px solid #dfe6eb;border-radius:6px;background:#fff;padding:13px 14px;color:#243747;font-family:inherit;font-size:14px;outline:none;line-height:1.55}
      .field{min-height:47px}
      .field:focus,.message-box:focus{border-color:#829caf;box-shadow:0 0 0 3px rgba(76,112,137,.10)}
      .message-box{resize:vertical;min-height:135px;line-height:1.7}
      .contact-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .form-note{font-size:11px;line-height:1.7;color:#8a96a0;margin:8px 0 0}
      .form-actions{display:flex;align-items:center;gap:16px;padding-top:2px;flex-wrap:wrap}
      .chat-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;padding-bottom:21px;border-bottom:1px solid #edf0f2}
      .chat-head>div{min-width:0}
      .chat-business{font-size:10px;letter-spacing:1.5px;color:#9a794e;text-transform:uppercase;font-weight:700;margin:0 0 8px}
      .chat-subject{font-size:23px;line-height:1.3;font-weight:600;margin:0;color:#1c2e3d;overflow-wrap:anywhere}
      .messages{display:flex;flex-direction:column;gap:14px;min-width:0;min-height:260px;max-height:52vh;overflow:auto;padding:24px 0}
      .bubble{max-width:min(78%,580px);min-width:0;padding:13px 15px;font-size:13px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}
      .mine{align-self:flex-end;background:#1d3447;color:#fff;border-radius:12px 12px 3px 12px}
      .theirs{align-self:flex-start;background:#f0f3f5;color:#293b49;border-radius:12px 12px 12px 3px}
      .bubble-meta{display:block;font-size:10px;line-height:1.5;opacity:.65;margin-top:7px}
      .composer{display:flex;align-items:stretch;gap:10px;padding-top:17px;border-top:1px solid #edf0f2;min-width:0}
      .composer .field{flex:1 1 auto;min-width:0}
      .composer .primary{flex:0 0 auto;white-space:nowrap}
      .closed-note{font-size:13px;line-height:1.75;color:#778592;padding:16px 0;border-top:1px solid #edf0f2}
      .back-row{padding-top:16px}
      .footer{width:min(1080px,100%);margin:0 auto;padding:0 28px 28px;text-align:center;font-size:11px;line-height:1.7;color:#8a96a0}
      @media(max-width:760px){.content-grid{grid-template-columns:1fr}.side-card{order:2}.page-wrap{padding-top:40px}}
      @media(max-width:620px){.topbar{height:66px}.topbar-inner{padding:0 18px}.brand{font-size:10px;letter-spacing:1.7px}.page-wrap{padding:34px 16px 44px}.intro{margin-bottom:24px}.intro-text{font-size:14px}.panel{padding:22px 18px}.contact-grid{grid-template-columns:1fr;gap:14px}.messages{min-height:220px;max-height:48vh}.bubble{max-width:88%}.footer{padding:0 16px 24px}.side-card{padding:23px}}
      @media(max-width:390px){.page-wrap{padding-left:12px;padding-right:12px}.panel{padding:19px 15px}.chat-head{flex-direction:column;gap:7px}.composer{gap:7px}.composer .primary{padding:12px 13px}.conversation{align-items:flex-start;gap:8px}.status{white-space:normal;text-align:right;max-width:85px}}
    `}</style>

    <header className="topbar"><div className="topbar-inner"><span className="brand">YOU & I GROUP</span><Link className="home" href="/">← &nbsp;Group Home</Link></div></header>
    <div className="page-wrap">
      <div className="intro"><p className="eyebrow">CUSTOMER CARE</p><h1>Customer support</h1><p className="intro-text">Get help with an order, a service or any question. Choose the team you need and speak with us directly.</p></div>
      {error&&<div className="error" role="alert">{error}</div>}
      <div className="content-grid">
        <section className="panel" aria-label="Customer support">
          {selected&&!showStartForm ? (
            <>
              <div className="chat-head"><div><p className="chat-business">{selected.business.name}</p><h2 className="chat-subject">{selected.subject}</h2><p className="muted">{status(selected.status)}</p></div><button type="button" className="quiet" onClick={startNew}>＋ New conversation</button></div>
              <div className="messages" aria-live="polite">{selected.messages.map(m=><div key={m.id} className={`bubble ${m.senderType==="CUSTOMER"?"mine":"theirs"}`}>{m.body}<span className="bubble-meta">{m.senderType==="CUSTOMER"?"You":"You & I Support"} · {new Date(m.createdAt).toLocaleString()}</span></div>)}</div>
              {selected.status!=="CLOSED" ? <form className="composer" onSubmit={send}><input className="field" aria-label="Write a message" value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a message…" maxLength={3000}/><button className="primary" disabled={busy||!reply.trim()}>{busy?"Sending…":"Send message"}</button></form> : <p className="closed-note">This conversation has been closed. You can start a new conversation whenever you need us.</p>}
              <div className="back-row"><button type="button" className="quiet" onClick={backToHome}>← Back to support</button></div>
            </>
          ) : showStartForm ? (
            <>
              <div className="panel-head"><div><p className="section-kicker">NEW SUPPORT REQUEST</p><h2 className="panel-title">Start a conversation</h2><p className="muted">Select the team you need and send us a message.</p></div><button type="button" className="quiet" onClick={backToHome}>Cancel</button></div>
              <form className="form" onSubmit={start}>
                <label className="field-label">Which team do you need?<select className="field" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select></label>
                <label className="field-label">Subject<input className="field" required minLength={3} maxLength={120} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="What do you need help with?"/></label>
                <label className="field-label">Your message<textarea className="message-box" required maxLength={3000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Type your message…"/></label>
                {!signedIn&&<div><p className="field-label" style={{marginBottom:12}}>Your contact details</p><div className="contact-grid"><label className="field-label">Name<input className="field" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label><label className="field-label">Email<input className="field" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/></label><label className="field-label">Phone<input className="field" required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number"/></label></div><p className="form-note">You only need to provide these details when starting your first guest conversation on this device.</p></div>}
                <label className="field-label">Order reference <span style={{fontWeight:400,color:"#8a96a0"}}>— optional</span><input className="field" value={orderReference} onChange={e=>setOrderReference(e.target.value)} placeholder="Add an order number if relevant"/></label>
                <div className="form-actions"><button className="primary" disabled={busy}>{busy?"Opening conversation…":"Start conversation"} <span aria-hidden="true">→</span></button><span className="form-note">Your message goes directly to the selected team.</span></div>
              </form>
            </>
          ) : (
            <>
              <div className="panel-head"><div><p className="section-kicker">YOUR SUPPORT</p><h2 className="panel-title">{signedIn&&conversations.length?"Your conversations":"How can we help?"}</h2><p className="muted">{signedIn&&conversations.length?"Continue an existing conversation or start a new one.":"Our support team is here to help with orders, services and enquiries."}</p></div></div>
              {conversations.length>0 ? <div className="list">{conversations.map(c=><button type="button" className="conversation" key={c.id} onClick={()=>void loadDetail(c.id)}><span className="conversation-copy"><strong>{c.subject||"Customer enquiry"}</strong><small>{c.business.name} &nbsp;·&nbsp; Updated {new Date(c.updatedAt).toLocaleDateString()}</small></span><span className="status">{status(c.status)} &nbsp;→</span></button>)}</div> : <div className="empty"><div className="empty-mark">i</div><h3 className="empty-title">Speak with our team</h3><p className="empty-text">Start a private conversation with the business best placed to help. You can return to your conversation on this device.</p></div>}
              <button type="button" className="primary" onClick={startNew}>{conversations.length?"Start a new conversation":"Contact customer support"} <span aria-hidden="true">→</span></button>
            </>
          )}
        </section>
        <aside className="side-card"><div className="side-icon">✳</div><h2 className="side-title">Here when you need us.</h2><p className="side-copy">Whether it’s an order, a booking or a question, your message will reach the right team.</p><div className="side-rule"/><p className="side-note">One conversation. One team. Clear, personal support from You & I Group.</p></aside>
      </div>
    </div>
    <p className="footer">You & I Group Customer Support · Please never share passwords or full payment card details in chat.</p>
  </main>;

}
