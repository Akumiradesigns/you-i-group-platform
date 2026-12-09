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

export default function SupportPage() {
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [businessSlug, setBusinessSlug] = useState("creation");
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

  async function createFeedback() {\n    const text = message.trim(); if (!text) return;\n    setBusy(true); setError("");\n    try { const r = await fetch("/api/support", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({businessSlug, message:"[Feedback & suggestion] "+text}) }); const d=await r.json(); if(!r.ok) throw new Error(d.error || "Unable to submit feedback."); if(d.guestAccessToken){localStorage.setItem("yi_support_guest_"+d.conversation.id,d.guestAccessToken);localStorage.setItem(GUEST_LIST_KEY,JSON.stringify([...guestIds(),d.conversation.id]));} setMessage(""); await loadConversations(); await loadDetail(d.conversation.id); setView("messages"); } catch(e){setError(e instanceof Error?e.message:"Unable to submit feedback.");} finally{setBusy(false);}\n  }\n\n  async function start(e: React.FormEvent) {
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
        h1{font-size:clamp(30px,4vw,40px);line-height:1.15;letter-spacing:-1px;font-weight:560;color:#1d2e3b;margin:0 0 8px}
        .introText{font-size:14px;line-height:1.65;color:#71808b;margin:0}
        .workspace{background:#17191d;border:1px solid #303238;border-radius:16px;overflow:hidden}
        .workspaceHead{padding:23px 26px;border-bottom:1px solid #303238;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .workspaceHead h2{font-size:24px;font-family:Georgia,serif;font-weight:400;margin:0;color:#f1efeb}.sub{font-size:12px;color:#999da3;margin:5px 0 0;line-height:1.5}
        .conversationList{padding:0 26px}.conversation{width:100%;border:0;border-bottom:1px solid #303238;background:transparent;padding:16px 0;display:flex;align-items:center;justify-content:space-between;gap:16px;text-align:left;cursor:pointer;color:inherit}
        .conversation:last-child{border-bottom:0}.conversation:hover strong{color:#987b55}.conversationCopy{min-width:0}.conversation strong{display:block;font-size:14px;font-weight:650;color:#f1efeb;margin-bottom:5px}.conversation small{display:block;font-size:11px;color:#999da3;line-height:1.5}.status{font-size:10px;color:#987b55;white-space:nowrap}
        .startArea{padding:26px}.startTitle{font-size:22px;font-family:Georgia,serif;font-weight:400;color:#f1efeb;margin:0 0 5px}.startHint{font-size:12px;color:#a1a4aa;margin:0 0 19px;line-height:1.6}
        .route{display:block;width:100%;max-width:340px;min-height:43px;border:1px solid #41444a;border-radius:8px;background:#222429;padding:10px 12px;font:inherit;font-size:13px;color:#344653;outline:none;margin-bottom:14px}
        .route:focus,.composeInput:focus{border-color:#9aafbd;box-shadow:0 0 0 3px rgba(87,119,140,.1)}
        .compose{display:flex;align-items:flex-end;gap:10px}.composeInput{width:100%;min-width:0;min-height:58px;max-height:180px;resize:vertical;border:1px solid #41444a;border-radius:8px;background:#222429;padding:13px 14px;font:inherit;font-size:13px;line-height:1.6;color:#f5f4f1;outline:none}
        .send{min-height:46px;padding:0 19px;border:1px solid #c3a779;border-radius:8px;background:#c3a779;color:#171512;font-size:12px;font-weight:650;cursor:pointer;white-space:nowrap}.send:hover{background:#2c4c61}.send:disabled{opacity:.45;cursor:not-allowed}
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
      `}</style>

      <header className="topbar"><div className="topbarInner"><span className="brand">YOU & I GROUP</span><Link className="home" href="/">← &nbsp;Group Home</Link></div></header>
      <div className="wrap">
        <div className="intro"><p className="eyebrow">CUSTOMER SUPPORT</p><h1>How can we help?</h1><p className="introText">Send us a message. Our support team will reply here.</p></div>
        {error && <div className="error" role="alert">{error}</div>}
        {view !== "help" && view !== "feedback" && <section className="workspace" aria-label="Customer support chat">
          {selected ? <>
            <div className="chatHead"><div><h2>{selected.business.name} support</h2><p>{status(selected.status)} · Replies appear in this conversation</p></div><button className="back" type="button" onClick={() => { setSelected(null); setError(""); }}>← All conversations</button></div>
            <div className="messages" aria-live="polite">{selected.messages.map(item => <div key={item.id} className={`bubble ${item.senderType === "CUSTOMER" ? "mine" : "theirs"}`}>{item.body}<span className="meta">{item.senderType === "CUSTOMER" ? "You" : "You & I Support"} · {new Date(item.createdAt).toLocaleString()}</span></div>)}</div>
            {selected.status !== "CLOSED" ? <form className="reply" onSubmit={send}><textarea className="composeInput" aria-label="Write a message" value={reply} onChange={e => setReply(e.target.value)} placeholder="Write your message…" maxLength={3000} rows={2}/><button className="send" disabled={busy || !reply.trim()}>{busy ? "Sending…" : "Send"}</button></form> : <div className="closed">This conversation is closed. Start a new conversation if you need further assistance.</div>}
          </> : <>
            {conversations.length > 0 && <>
              <div className="workspaceHead"><div><h2>Your conversations</h2><p className="sub">Select a conversation to continue.</p></div></div>
              <div className="conversationList">{conversations.map(item => <button className="conversation" type="button" key={item.id} onClick={() => void loadDetail(item.id)}><span className="conversationCopy"><strong>{item.business.name} support</strong><small>{item.messages?.[0]?.body || item.subject || "Conversation"} · Updated {new Date(item.updatedAt).toLocaleDateString()}</small></span><span className="status">{status(item.status)} →</span></button>)}</div>
            </>}
            <div className="startArea">
              <h2 className="startTitle">{conversations.length ? "Need more help?" : "Start a conversation"}</h2>
              <p className="startHint">Choose the business your message is about, then send your message. No contact form or account details required.</p>
              <form onSubmit={start}>
                <select className="route" aria-label="Choose a business" value={businessSlug} onChange={e => setBusinessSlug(e.target.value)}>{businesses.map(b => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select>
                <div className="compose"><textarea className="composeInput" aria-label="Your message" required value={message} onChange={e => setMessage(e.target.value)} placeholder="Type your message…" maxLength={3000} rows={2}/><button className="send" disabled={busy || !message.trim()}>{busy ? "Opening…" : "Send message"}</button></div>
              </form>
            </div>
          </>}
        </section>
        <p className="foot">Please do not share passwords or full payment card details in chat.</p>
      </div>
    </main>
  );
}
