"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Message = { id: string; senderType: string; body: string; createdAt: string };
type Detail = { id: string; subject: string | null; status: string; business: { name: string; slug: string }; messages: Message[] };
type Conversation = { id: string; subject: string | null; status: string; createdAt: string; updatedAt: string; business: { name: string; slug: string }; messages: { body: string; createdAt: string; senderType: string }[] };
const businesses = [
  { slug: "creation", name: "You & I Creation" },
  { slug: "management", name: "You & I Management" },
  { slug: "sweep-feet", name: "Sweep Feet Cleaning Services" },
  { slug: "autos", name: "You & I Autos" },
  { slug: "structural", name: "Structural" },
];
const GUEST_LIST_KEY = "yi_support_guest_conversations";

function guestIds() {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_LIST_KEY) || "[]");
    const ids = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
    const legacy = localStorage.getItem("yi_support_guest_conversation");
    return Array.from(new Set(legacy ? [...ids, legacy] : ids)).slice(0, 30);
  } catch {
    return [];
  }
}

export default function SupportPage({ initialBusinessSlug }: { initialBusinessSlug?: string }) {
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [businessSlug, setBusinessSlug] = useState(initialBusinessSlug || "creation");
  const fixedBusiness = Boolean(initialBusinessSlug);
  const currentBusiness = businesses.find(item => item.slug === businessSlug);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState<"home" | "messages" | "help" | "feedback">("home");
  const [helpSearch, setHelpSearch] = useState("");
  const helpItems = [
    ["Orders & purchases", "How do I ask about a product or order?", "Choose the relevant business and send its team a message. Include the product name or order reference if available."],
    ["Services & bookings", "How do I request a service or inspection?", "Select the service business and describe what you need. The team will guide you through availability, inspection and quotation."],
    ["Your conversations", "How do I return to a previous conversation?", "Open Messages and select the conversation you want to continue. Guest conversations can be restored on the same browser and device."],
    ["Your privacy", "Do I need to provide my contact details?", "No. You can start a support conversation without entering your name, phone number or email address."],
    ["Your privacy", "What should I never share in chat?", "Never share passwords, one-time passcodes or full payment card details."],
  ];

  const tokenFor = (id: string) => localStorage.getItem("yi_support_guest_" + id) || "";
  const headers = (id?: string): Record<string, string> => {
    const token = id ? tokenFor(id) : "";
    return token ? { "x-support-access-token": token } : {};
  };

  const loadDetail = useCallback(async (id: string) => {
    try {
      const r = await fetch("/api/support/" + encodeURIComponent(id), { headers: headers(id), cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to load this conversation.");
      setSelected(d.conversation);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load this conversation.");
    }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const r = await fetch("/api/support", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setSignedIn(true);
        setConversations(d.conversations || []);
        return;
      }
    } catch {
      // Guest conversations are loaded from their private browser access tokens below.
    }
    setSignedIn(false);
    const ids = guestIds();
    const items = await Promise.all(ids.map(async id => {
      try {
        const r = await fetch("/api/support/" + encodeURIComponent(id), { headers: headers(id), cache: "no-store" });
        if (!r.ok) return null;
        const d = await r.json();
        return d.conversation as Conversation;
      } catch {
        return null;
      }
    }));
    setConversations(items.filter((item): item is Conversation => Boolean(item)).sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)));
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      await loadConversations();
      if (active) setReady(true);
    })();
    return () => { active = false; };
  }, [loadConversations]);

  useEffect(() => {
    if (!selected) return;
    const timer = window.setInterval(() => { void loadDetail(selected.id); }, 5000);
    return () => window.clearInterval(timer);
  }, [selected?.id, loadDetail]);

  async function createFeedback() {
    const text = message.trim(); if (!text) return;
    setBusy(true); setError("");
    try { const r = await fetch("/api/support", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({businessSlug, message:"[Feedback & suggestion] "+text}) }); const d=await r.json(); if(!r.ok) throw new Error(d.error || "Unable to submit feedback."); if(d.guestAccessToken){localStorage.setItem("yi_support_guest_"+d.conversation.id,d.guestAccessToken);localStorage.setItem(GUEST_LIST_KEY,JSON.stringify([...guestIds(),d.conversation.id]));} setMessage(""); await loadConversations(); await loadDetail(d.conversation.id); setView("messages"); } catch(e){setError(e instanceof Error?e.message:"Unable to submit feedback.");} finally{setBusy(false);}
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessSlug, message: message.trim() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to start the conversation.");
      if (d.guestAccessToken) {
        localStorage.setItem("yi_support_guest_" + d.conversation.id, d.guestAccessToken);
        localStorage.setItem(GUEST_LIST_KEY, JSON.stringify([...guestIds(), d.conversation.id]));
        localStorage.setItem("yi_support_guest_conversation", d.conversation.id);
      }
      setMessage("");
      await loadConversations();
      await loadDetail(d.conversation.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to start the conversation.");
    } finally {
      setBusy(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/support/" + encodeURIComponent(selected.id), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers(selected.id) },
        body: JSON.stringify({ message: reply.trim() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to send your message.");
      setReply("");
      await loadDetail(selected.id);
      await loadConversations();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your message.");
    } finally {
      setBusy(false);
    }
  }

  const status = (value: string) => value.replaceAll("_", " ").toLowerCase().replace(/^./, c => c.toUpperCase());

  return (
    <main className="support">
      <style jsx>{`
        .support{min-height:100vh;background:#101114;color:#f5f4f1;font-family:Arial,Helvetica,sans-serif}
        .topbar{height:70px;background:#0b0c0e;border-bottom:1px solid #292b30;display:flex;align-items:center}
        .topbarInner{width:min(1120px,100%);padding:0 28px;margin:auto;display:flex;align-items:center;justify-content:space-between}
        .brand{font-size:12px;font-weight:750;letter-spacing:3px;color:#f4f1e9}
        .home{font-size:13px;color:#b7b7b9;text-decoration:none}.home:hover{color:#987b55}
        .wrap{width:min(980px,100%);margin:0 auto;padding:44px 28px 64px}
        .intro{margin-bottom:25px}.eyebrow{font-size:10px;letter-spacing:1.9px;text-transform:uppercase;color:#9a7a50;font-weight:700;margin:0 0 10px}
        h1{font-size:clamp(30px,4vw,40px);line-height:1.15;letter-spacing:-1px;font-weight:560;color:#f4f1eb;margin:0 0 8px}
        .introText{font-size:14px;line-height:1.65;color:#a6a7aa;margin:0}
        .workspace{background:#17191d;border:1px solid #303238;border-radius:16px;overflow:hidden}
        .workspaceHead{padding:23px 26px;border-bottom:1px solid #303238;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .workspaceHead h2{font-size:24px;font-family:Georgia,serif;font-weight:400;margin:0;color:#f1efeb}.sub{font-size:12px;color:#999da3;margin:5px 0 0;line-height:1.5}
        .conversationList{padding:0 26px}.conversation{width:100%;border:0;border-bottom:1px solid #303238;background:transparent;padding:16px 0;display:flex;align-items:center;justify-content:space-between;gap:16px;text-align:left;cursor:pointer;color:inherit}
        .conversation:last-child{border-bottom:0}.conversation:hover strong{color:#987b55}.conversationCopy{min-width:0}.conversation strong{display:block;font-size:14px;font-weight:650;color:#f1efeb;margin-bottom:5px}.conversation small{display:block;font-size:11px;color:#999da3;line-height:1.5}.status{font-size:10px;color:#987b55;white-space:nowrap}
        .startArea{padding:26px}.startTitle{font-size:22px;font-family:Georgia,serif;font-weight:400;color:#f1efeb;margin:0 0 5px}.startHint{font-size:12px;color:#a1a4aa;margin:0 0 19px;line-height:1.6}
        .route{display:block;width:100%;max-width:340px;min-height:43px;border:1px solid #41444a;border-radius:8px;background:#222429;padding:10px 12px;font:inherit;font-size:13px;color:#f5f4f1;outline:none;margin-bottom:14px}
        .route:focus,.composeInput:focus{border-color:#9aafbd;box-shadow:0 0 0 3px rgba(87,119,140,.1)}
        .compose{display:flex;align-items:flex-end;gap:10px}.composeInput{width:100%;min-width:0;min-height:58px;max-height:180px;resize:vertical;border:1px solid #41444a;border-radius:8px;background:#222429;padding:13px 14px;font:inherit;font-size:13px;line-height:1.6;color:#f5f4f1;outline:none}
        .send{min-height:46px;padding:0 19px;border:1px solid #c3a779;border-radius:8px;background:#c3a779;color:#171512;font-size:12px;font-weight:650;cursor:pointer;white-space:nowrap}.send:hover{background:#d2b98f}.send:disabled{opacity:.45;cursor:not-allowed}
        .empty{padding:26px 0 8px;font-size:13px;line-height:1.6;color:#87939c}
        .chatHead{padding:20px 26px;border-bottom:1px solid #edf0f2;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .chatHead h2{font-size:16px;font-weight:650;margin:0;color:#243643}.chatHead p{font-size:11px;color:#8b969e;margin:5px 0 0}
        .back{border:0;background:transparent;color:#8a704d;font-size:12px;font-weight:600;cursor:pointer;padding:7px 0}
        .messages{display:flex;flex-direction:column;gap:13px;min-height:240px;max-height:52vh;overflow:auto;padding:23px 26px}
        .bubble{max-width:min(78%,580px);padding:12px 14px;font-size:13px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
        .mine{align-self:flex-end;background:#bda477;color:#171512;border-radius:10px 10px 2px 10px}.theirs{align-self:flex-start;background:#292c32;color:#f1f0ed;border-radius:10px 10px 10px 2px}
        .meta{display:block;font-size:10px;opacity:.62;margin-top:6px}
        .reply{display:flex;gap:10px;align-items:flex-end;padding:16px 26px 22px;border-top:1px solid #edf0f2}
        .reply .composeInput{flex:1}.closed{padding:16px 26px;border-top:1px solid #edf0f2;font-size:12px;color:#7c8992}
        .error{margin:0 0 15px;padding:12px 14px;background:#fff2f0;border:1px solid #f1d5d0;border-radius:5px;color:#963e34;font-size:12px;line-height:1.6}
        .supportHub{display:grid;grid-template-columns:1fr 1fr;gap:13px;margin:28px 0 34px}.supportHub button{min-height:116px;padding:20px;background:#17191d;border:1px solid #303238;border-radius:14px;color:#f4f1eb;text-align:left;display:flex;flex-direction:column;justify-content:center;gap:10px;cursor:pointer}.supportHub button b{font-size:17px;font-weight:600}.supportHub button span{font-size:12px;color:#a1a4aa;line-height:1.5}.supportHub .hubPrimary{grid-column:1/-1;min-height:88px;background:#c3a779;border-color:#c3a779;color:#171512}.supportHub .hubPrimary span{color:#30291e}.helpItem{padding:15px 0;border-bottom:1px solid #303238}.helpItem summary{list-style:none;cursor:pointer;display:grid;gap:7px}.helpItem summary::-webkit-details-marker{display:none}.helpItem small{color:#c3a779;font-size:10px;text-transform:uppercase;letter-spacing:1px}.helpItem b{font-size:14px;font-weight:600}.helpItem p{font-size:13px;line-height:1.7;color:#b6b7bb;margin:12px 0 0}.foot{font-size:11px;color:#858990;text-align:center;margin:18px 0 0}
        @media(max-width:620px){.supportHub{gap:9px}.supportHub button{padding:15px;min-height:110px}.supportHub button b{font-size:14px}.topbar{height:62px}.topbarInner{padding:0 17px}.wrap{padding:32px 14px 42px}.workspaceHead{padding:19px 18px}.conversationList{padding:0 18px}.startArea{padding:21px 18px}.compose,.reply{gap:8px}.send{padding:0 14px}.chatHead{padding:18px}.messages{padding:19px 18px;min-height:210px}.reply{padding:14px 18px 18px}.bubble{max-width:88%}}
        @media(max-width:390px){.compose,.reply{flex-direction:column;align-items:stretch}.send{width:100%;min-height:44px}.route{max-width:none}.workspaceHead{align-items:flex-start}}

        .supportHub{display:grid;grid-template-columns:1fr;gap:12px;margin:24px 0 34px}
        .hubPair{display:grid;grid-template-columns:1fr 1fr;background:#17191d;border:1px solid #303238;border-radius:15px;padding:0 18px}
        .hubPair button{position:relative;min-height:86px;padding:16px 38px 16px 0;background:transparent;border:0;border-bottom:1px solid #303238;border-radius:0;color:#f5f4f1;text-align:left;display:flex;flex-direction:column;justify-content:center;gap:6px;cursor:pointer}
        .hubPair button+button{padding-left:18px;border-left:1px solid #303238}
        .hubPair button:last-child{border-bottom:0}
        .hubPair b{font-size:16px;font-weight:600}.hubPair span{font-size:12px;line-height:1.45;color:#a1a4aa}.hubPair i{position:absolute;right:8px;top:50%;transform:translateY(-50%);font-style:normal;color:#9ca6b1;font-size:19px}
        .supportHub .hubPrimary{grid-column:auto;min-height:76px;padding:0 20px;border-radius:14px;display:flex;align-items:center;justify-content:space-between;background:#c3a779;color:#171512}
        .hubPrimary b{font-size:17px;font-weight:600}.hubPrimary b span{margin-left:14px}
        .hubSearch{background:#17191d;border:1px solid #303238;border-radius:15px;padding:14px 16px}
        .hubSearchField{height:48px;border-radius:10px;background:#292c32;display:flex;align-items:center;padding:0 14px;gap:10px}
        .hubSearchField input{width:100%;background:transparent;border:0;outline:0;color:#f5f4f1;font:inherit;font-size:14px}.hubSearchField input::placeholder{color:#a1a4aa}.hubSearchField span{font-size:24px;color:#9ca6b1}
        .hubSuggestions{display:grid}.hubSuggestions button{background:transparent;border:0;border-bottom:1px solid #303238;color:#f1f0ed;padding:13px 0;text-align:left;display:flex;justify-content:space-between;gap:12px;font-size:13px;cursor:pointer}.hubSuggestions button:last-child{border:0}.hubSuggestions button span{color:#9ca6b1;font-size:22px;line-height:16px}
        .hubArticles{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        .hubArticles button{background:#17191d;border:1px solid #303238;border-radius:14px;padding:18px;text-align:left;color:#f1f0ed;display:grid;gap:8px;cursor:pointer}
        .hubArticles b{font-size:14px;font-weight:600}.hubArticles span{font-size:12px;line-height:1.55;color:#a1a4aa}
        .supportHub .hubFeedback{grid-column:auto;min-height:46px;background:transparent;border:1px solid #303238;border-radius:10px;color:#c3a779;display:flex;justify-content:space-between;align-items:center;padding:0 16px;font-size:13px;cursor:pointer}
        @media(max-width:480px){.hubPair{padding:0 13px}.hubPair button{min-height:83px}.hubPair button+button{padding-left:13px}.hubPair b{font-size:14px}.hubPair span{font-size:11px}.hubArticles{grid-template-columns:1fr}.hubArticles button{padding:15px}}

        .hubPair{grid-template-columns:1fr;padding:0 18px}
        .hubPair button{min-height:68px;padding:14px 34px 14px 0}
        .hubPair button+button{padding-left:0;border-left:0;border-top:1px solid #303238}
        .hubPair button:last-child{border-bottom:0}
        .hubPair i{right:4px}
        .mine{background:#f5f5f3;color:#111214;border-radius:18px 18px 3px 18px}
        .theirs{background:#08090b;color:#f5f4f1;border:1px solid #303238;border-radius:18px 18px 18px 3px}
        @media(max-width:480px){.hubPair{padding:0 15px}}

        /* Mobile support hub: reset inherited card sizing on compact action rows. */
        .supportHub .hubPrimary{
          min-height:72px;height:auto;padding:0 20px;
          display:flex;flex-direction:row;align-items:center;justify-content:space-between;
          text-align:left;white-space:normal;
        }
        .supportHub .hubPrimary b{
          display:flex;align-items:center;justify-content:space-between;
          width:100%;font-size:16px;line-height:1.35;text-align:left;
        }
        .supportHub .hubPrimary b span{margin-left:14px;flex:none}
        .hubSuggestions button{
          min-height:0;height:auto;padding:13px 0;
          display:flex;flex-direction:row;align-items:center;justify-content:space-between;
          gap:12px;line-height:1.45;text-align:left;
        }
        .hubSuggestions button span{flex:none}
        .hubArticles button{
          min-height:0;height:auto;padding:17px 18px;
          display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;
          gap:8px;line-height:1.45;
        }
        .hubArticles button b{line-height:1.35}
        .hubArticles button span{line-height:1.55}
        @media(max-width:480px){
          .supportHub .hubPrimary{min-height:68px;padding:0 17px}
          .supportHub .hubPrimary b{font-size:15px}
          .hubSuggestions button{padding:12px 0}
          .hubArticles button{padding:15px}
        }
      `}</style>

      <header className="topbar"><div className="topbarInner"><span className="brand">{fixedBusiness ? currentBusiness?.name.toUpperCase() : "YOU & I GROUP"}</span><Link className="home" href={fixedBusiness ? `/business/${initialBusinessSlug}` : "/"}>← &nbsp;{fixedBusiness ? "Business Home" : "Group Home"}</Link></div></header>
      <div className="wrap">
        <div className="intro"><p className="eyebrow">{view === "home" ? "WE’RE HERE TO HELP" : "SUPPORT CENTRE"}</p><h1>{view === "home" ? <>Hello there 👋,<br/>How can we help?</> : view === "messages" ? "Messages" : view === "help" ? "Help centre" : view === "feedback" ? "Feedback & suggestions" : "Your conversation"}</h1><p className="introText">{view === "home" ? "Find an answer, continue a conversation or speak directly with the right team." : view === "messages" ? "Return to a previous conversation or start a new one." : view === "help" ? "Search helpful information and browse common questions." : view === "feedback" ? "Share your thoughts with the team." : "Your messages with our support team."}</p>{view !== "home" && <button className="back" onClick={() => { setSelected(null); setView("home"); }}>← Support home</button>}</div>
        {error && <div className="error" role="alert">{error}</div>}
        {view === "home" && <div className="supportHub">
          <div className="hubPair">
            <button onClick={() => { setView("messages"); setSelected(null); void loadConversations(); }}><b>Messages</b><span>Continue a previous conversation.</span><i>▤</i></button>
            <button onClick={() => setView("help")}><b>Help</b><span>Browse answers and common questions.</span><i>?</i></button>
          </div>
          <button className="hubPrimary" onClick={() => { setSelected(null); setView("messages"); }}><b>Send us a message <span aria-hidden="true">➤</span></b></button>
          <section className="hubSearch">
            <label className="hubSearchField"><input aria-label="Search for help" placeholder="Search for help" value={helpSearch} onChange={e=>setHelpSearch(e.target.value)} /><span>⌕</span></label>
            <div className="hubSuggestions">
              {helpItems.filter(x=>x.join(" ").toLowerCase().includes(helpSearch.toLowerCase())).slice(0,4).map(item=><button key={item[1]} onClick={()=>setView("help")}>{item[1]} <span>›</span></button>)}
            </div>
          </section>
          <div className="hubArticles">
            {helpItems.slice(0,3).map((item,index)=><button key={item[1]} onClick={()=>setView("help")}><b>{item[1]}</b><span>{item[2]}</span></button>)}
          </div>
          <button className="hubFeedback" onClick={()=>setView("feedback")}>Feedback &amp; suggestions <span>→</span></button>
        </div>}
        {view === "help" && <section className="workspace"><div className="startArea"><input className="route" style={{maxWidth:"100%"}} placeholder="Search for help…" value={helpSearch} onChange={e=>setHelpSearch(e.target.value)}/>{helpItems.filter(x=>x.join(" ").toLowerCase().includes(helpSearch.toLowerCase())).map(x=><details className="helpItem" key={x[1]}><summary><small>{x[0]}</small><b>{x[1]}</b></summary><p>{x[2]}</p></details>)}<button className="send" onClick={()=>setView("messages")}>Still need help? Contact our team</button></div></section>}
        {view === "feedback" && <section className="workspace"><div className="startArea"><h2 className="startTitle">Your feedback matters</h2><p className="startHint">Choose the business your feedback relates to. It will be sent to that team's support inbox.</p>{!fixedBusiness && <select className="route" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select>}<textarea className="composeInput" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Share your feedback or suggestion…" rows={4}/><button className="send" disabled={busy||!message.trim()} onClick={()=>void createFeedback()}>Submit feedback</button></div></section>}
        {view === "messages" && <section className="workspace">
          {selected ? <><div className="chatHead"><div><h2>{selected.business.name}</h2><p>{status(selected.status)} · Replies appear here</p></div><button className="back" onClick={()=>setSelected(null)}>All messages</button></div><div className="messages" aria-live="polite">{selected.messages.map(item=><div key={item.id} className={`bubble ${item.senderType==="CUSTOMER"?"mine":"theirs"}`}>{item.body}<span className="meta">{item.senderType==="CUSTOMER"?"You":"YOU & I Support"} · {new Date(item.createdAt).toLocaleString()}</span></div>)}</div>{selected.status!=="CLOSED"?<form className="reply" onSubmit={send}><textarea className="composeInput" value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a message…" rows={2}/><button className="send" disabled={busy||!reply.trim()}>Send</button></form>:<div className="empty">This conversation is closed. Start a new message if you need further assistance.</div>}</> : <>
            <div className="workspaceHead"><div><h2>Your conversations</h2><p className="sub">Select a conversation to continue.</p></div></div>
            {conversations.length ? <div className="conversationList">{conversations.map(item=><button className="conversation" key={item.id} onClick={()=>void loadDetail(item.id)}><span className="conversationCopy"><strong>{item.business.name}</strong><small>{item.messages?.[0]?.body||item.subject||"Conversation"} · Updated {new Date(item.updatedAt).toLocaleDateString()}</small></span><span className="status">{status(item.status)} →</span></button>)}</div> : <p className="empty">{ready?"No conversations yet. Start a message below.":"Loading conversations…"}</p>}
            <div className="startArea"><h2 className="startTitle">Send us a message</h2><p className="startHint">Choose the business and tell us how we can help. No contact details required.</p><form onSubmit={start}>{!fixedBusiness && <select className="route" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select>}<div className="compose"><textarea className="composeInput" required value={message} onChange={e=>setMessage(e.target.value)} placeholder="Type your message…" rows={3}/><button className="send" disabled={busy||!message.trim()}>{busy?"Sending…":"Send message"}</button></div></form></div>
          </>}
        </section>}
        <p className="foot">For your security, never share passwords, one-time passcodes or full payment card details in support messages.</p>
      </div>
    </main>
  );
}
