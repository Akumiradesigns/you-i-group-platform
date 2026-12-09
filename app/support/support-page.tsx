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
  const [showConversationList, setShowConversationList] = useState(false);
  const [helpSearch, setHelpSearch] = useState("");
  const helpByBusiness: Record<string, string[][]> = {
    creation: [
      ["Furniture & home décor", "How do I enquire about furniture or décor?", "Tell the You & I Creation team which item interests you. We can help with product details, availability, pricing and ordering."],
      ["Interior design", "How do I request an interior design consultation?", "Send a message describing your space, location and design needs. Our team will guide you through the consultation and next steps."],
      ["Curtains & lighting", "How do I enquire about curtains, soft furnishings or lighting?", "Share the room requirements, preferred style and any measurements or reference images you have."],
      ["Renovation & space planning", "How do I discuss a renovation or space-planning project?", "Describe the property and the work you have in mind. The team will discuss the project scope and arrange the appropriate follow-up."],
      ["Orders & delivery", "How do I check an order or delivery?", "Open Messages to continue your conversation with Creation. Include the product or order details if available."],
    ],
    management: [
      ["Talent representation", "How do I enquire about talent representation?", "Tell You & I Management about your talent profile, discipline and the representation you are seeking. The team will explain the submission process."],
      ["Talent management", "How do I discuss management for an existing talent?", "Share the type of talent and the management support required, such as career direction, bookings or representation."],
      ["Brand management", "How do I request brand management services?", "Describe your brand, its current needs and the support you are looking for. Our team will discuss a suitable approach."],
      ["PR & publicity", "How do I enquire about PR, publicity or media coverage?", "Tell us about the announcement, campaign or publicity objective and any relevant dates."],
      ["Marketing & campaigns", "How do I discuss a marketing or promotional campaign?", "Share your campaign goals, audience, platforms and expected timeframe so the team can direct your enquiry."],
    ],
    "sweep-feet": [
      ["Residential cleaning", "How do I book home cleaning?", "Tell Sweep Feet the property type, location, size and cleaning required. The team will help arrange availability and a quotation."],
      ["Commercial cleaning", "How do I arrange office or commercial cleaning?", "Share the business premises location, approximate size, cleaning frequency and areas that need attention."],
      ["Deep & post-construction cleaning", "How do I request deep or post-construction cleaning?", "Describe the property's condition, size and the work recently completed. Photos can help the team understand the scope."],
      ["Specialist cleaning", "Can I request chair, upholstery cleaning or fumigation?", "Tell us what needs treatment, the location and any relevant access or safety information. The team will advise on the service."],
      ["Monthly cleaning", "How do I arrange a monthly cleaning plan?", "Share the property type, preferred frequency and cleaning requirements so Sweep Feet can discuss a recurring schedule."],
    ],
    autos: [
      ["Vehicle enquiries", "How do I enquire about a vehicle?", "Send the vehicle make, model or listing you are interested in. You & I Autos can help confirm availability, condition and asking price."],
      ["Purchases & preorders", "How do I buy or preorder a vehicle?", "Tell the team which vehicle you want and whether you are enquiring about a ready vehicle or a preorder. They will explain the next steps."],
      ["Viewing & test drives", "How do I arrange a vehicle viewing or test drive?", "Send the vehicle listing and your preferred date. The team will confirm the available viewing or test-drive arrangements."],
      ["Sourcing", "How do I request a vehicle to be sourced?", "Share your preferred make, model, year, budget and key specifications so the sourcing team can understand your requirements."],
      ["Vehicle rental", "How do I enquire about renting a vehicle?", "Tell us the vehicle type, rental dates and intended use. The team will confirm availability and rental requirements."],
    ],
    structural: [
      ["Construction projects", "How do I discuss a building or construction project?", "Describe the project location, property type, current stage and the construction work you want to undertake."],
      ["Civil engineering", "How do I enquire about civil engineering services?", "Tell the Structural team about the engineering requirement, project location and any available drawings or specifications."],
      ["Site assessment", "How do I request a site assessment?", "Share the site location, purpose of the assessment and your preferred timing. The team will advise on the next steps."],
      ["Project management", "How do I request construction project management?", "Describe the project scope, timeline and current progress so the team can understand the management support required."],
      ["Property development", "How do I discuss a property development opportunity?", "Share the location, development concept and stage of the opportunity. The team will direct your enquiry appropriately."],
    ],
  };
  const helpItems = helpByBusiness[initialBusinessSlug || businessSlug] || helpByBusiness.creation;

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
    const byId = new Map<string, Conversation>();
    try {
      const accountResponse = await fetch("/api/support", { cache: "no-store" });
      if (accountResponse.ok) {
        const data = await accountResponse.json();
        for (const item of (data.conversations || []) as Conversation[]) byId.set(item.id, item);
        setSignedIn(true);
      } else {
        setSignedIn(false);
      }
    } catch {
      setSignedIn(false);
    }

    // Guest conversations are database-backed too; the private browser token
    // is only the access key. Always merge them with account conversations.
    const ids = guestIds();
    const guestItems = await Promise.all(ids.map(async id => {
      try {
        const response = await fetch("/api/support/" + encodeURIComponent(id), {
          headers: headers(id),
          cache: "no-store",
        });
        if (!response.ok) return null;
        const data = await response.json();
        return data.conversation as Conversation;
      } catch {
        return null;
      }
    }));
    for (const item of guestItems) if (item) byId.set(item.id, item);
    setConversations(Array.from(byId.values())
      .filter(item => !initialBusinessSlug || item.business.slug === initialBusinessSlug)
      .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)));
  }, [initialBusinessSlug]);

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
        .support{min-height:100vh;background:#000;color:#f5f5f6;font-family:Arial,Helvetica,sans-serif}
        .topbar{height:165px;min-height:165px;position:relative;z-index:2;background:#000;display:flex;align-items:center;flex-shrink:0}
        .topbarInner{width:min(1000px,100%);padding:42px 4.6vw 0;margin:auto;display:flex;align-items:center;justify-content:space-between}
        .brandLogo{display:block;width:62px;height:62px;object-fit:contain;object-position:left center}
        .teamActions{display:flex;align-items:center;gap:0}
        .teamAvatar{width:64px;height:64px;border-radius:50%;border:2px solid #000;background:#d7d9dc;color:#17191d;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;margin-left:-9px}
        .teamAvatar:nth-child(2){background:#bd8b52;color:#fff}.teamAvatar:nth-child(3){background:#777f8d;color:#fff}
        .home{width:64px;height:64px;margin-left:14px;border-radius:50%;border:1px solid #292b30;background:#101114;color:#f4f4f4;text-decoration:none;display:flex;align-items:center;justify-content:center;font-size:31px;font-weight:300;line-height:1}
        .home:hover{background:#202126}
        .wrap{position:relative;z-index:1;width:min(1000px,100%);margin:0 auto;padding:64px 4.6vw 58px;box-sizing:border-box}
        .intro{display:flow-root;position:relative;margin:0 0 58px;padding:0;overflow:visible}.eyebrow{display:none}
        h1{font-size:clamp(34px,5vw,50px);line-height:1.22;letter-spacing:-1.1px;font-weight:500;color:#f5f5f6;margin:0}
        .introText{font-size:15px;line-height:1.65;color:#a5a6aa;margin:0;display:none}
        .workspace{background:#17191d;border:1px solid #303238;border-radius:17px;overflow:hidden}.workspace.activeChat{position:static;background:transparent;border:0;border-radius:0;overflow:visible}
        .workspaceHead{padding:23px 25px;border-bottom:1px solid #303238;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .workspaceHead h2{font-size:25px;font-family:Georgia,serif;font-weight:400;margin:0;color:#f1efeb}.sub{font-size:13px;color:#999da3;margin:6px 0 0;line-height:1.5}
        .conversationList{padding:0 25px}.conversation{width:100%;border:0;border-bottom:1px solid #303238;background:transparent;padding:17px 0;display:flex;align-items:center;justify-content:space-between;gap:16px;text-align:left;cursor:pointer;color:inherit}
        .conversation:last-child{border-bottom:0}.conversation:hover strong{color:#c3a779}.conversationCopy{min-width:0}.conversation strong{display:block;font-size:14px;font-weight:650;color:#f1efeb;margin-bottom:5px}.conversation small{display:block;font-size:12px;color:#999da3;line-height:1.5}.status{font-size:11px;color:#c3a779;white-space:nowrap}
        .startArea{padding:25px}.startTitle{font-size:24px;font-family:Georgia,serif;font-weight:400;color:#f1efeb;margin:0 0 7px}.startHint{font-size:13px;color:#a1a4aa;margin:0 0 19px;line-height:1.6}
        .route{display:block;width:100%;max-width:340px;min-height:45px;border:1px solid #41444a;border-radius:9px;background:#222429;padding:10px 13px;font:inherit;font-size:14px;color:#f5f4f1;outline:none;margin-bottom:14px}
        .route:focus,.composeInput:focus{border-color:#c3a779;box-shadow:0 0 0 3px rgba(195,167,121,.12)}
        .compose{display:flex;align-items:flex-end;gap:10px}.composeInput{width:100%;min-width:0;min-height:58px;max-height:180px;resize:vertical;border:1px solid #41444a;border-radius:10px;background:#222429;padding:14px;font:inherit;font-size:14px;line-height:1.6;color:#f5f4f1;outline:none}
        .send{min-height:48px;padding:0 20px;border:1px solid #c3a779;border-radius:10px;background:#c3a779;color:#171512;font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap}.send:hover{background:#d2b98f}.send:disabled{opacity:.45;cursor:not-allowed}
        .empty{padding:25px 0 8px;font-size:13px;line-height:1.6;color:#929da6}
        .chatHead{padding:20px 25px;border-bottom:1px solid #303238;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .zaraPanel{position:fixed;inset:0;z-index:20;background:#141619;color:#f4f5f6;display:flex;flex-direction:column;min-height:100dvh;padding:0 0 env(safe-area-inset-bottom);box-sizing:border-box}
        .zaraHeader{display:flex;align-items:center;gap:15px;padding:22px 20px 18px;min-height:112px;box-sizing:border-box}
        .zaraMark{width:38px;height:38px;display:grid;place-items:center;font-size:31px;color:#f4f5f6}
        .zaraIdentity{display:flex;flex-direction:column;gap:4px}.zaraIdentity strong{font-size:18px;font-weight:600}.zaraIdentity span{font-size:14px;color:#858990}
        .zaraClose{margin-left:auto;width:58px;height:58px;border:1px solid #34373d;border-radius:50%;background:transparent;color:#f4f5f6;font-size:34px;font-weight:300;line-height:1;cursor:pointer}
        .zaraAvailability{text-align:center;color:#858990;font-size:14px;line-height:1.5;padding:10px 24px 20px;max-width:620px;margin:0 auto;flex-shrink:0}
        .zaraBubble{align-self:flex-start;margin:0 16px;background:#292c31;border-radius:28px;padding:22px 24px;max-width:min(82%,520px);color:#f4f5f6}
        .zaraBubble strong{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;margin-bottom:20px}
        .zaraBubble p{font-size:17px;line-height:1.5;margin:0}
        .zaraPrevious{display:none}
        .zaraPrevious button{background:transparent;border:1px solid #3b3e44;border-radius:22px;color:#aeb5bf;padding:11px 16px;text-align:left;font-size:14px}
        .zaraBottom{margin-top:auto;padding:18px 16px max(26px,env(safe-area-inset-bottom));display:grid;gap:14px;flex-shrink:0}
        .zaraChoices{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}
        .zaraChoices button{border:1px solid #41444b;border-radius:28px;background:transparent;color:#aeb5bf;padding:13px 18px;font-size:14px;cursor:pointer}
        .zaraCompose{display:flex;align-items:flex-end;gap:10px}
        .zaraCompose textarea{flex:1;min-width:0;min-height:54px;max-height:130px;resize:vertical;border:1px solid #41444a;border-radius:16px;background:#22252a;padding:15px 16px;font:inherit;font-size:15px;line-height:1.5;color:#f5f4f1;outline:none}
        .zaraCompose button{height:54px;padding:0 20px;border:0;border-radius:15px;background:#c3a779;color:#171512;font-size:14px;font-weight:650;white-space:nowrap}
        .zaraCompose button:disabled{opacity:.45}
        .zaraPreviousTitle{font-size:12px;color:#858990;padding:4px 2px}
        .zaraMessages{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:14px;padding:10px 16px 18px}
        .zaraConversationList{flex:1;min-height:0;overflow:auto;padding:12px 18px;display:flex;flex-direction:column;gap:10px}
        .zaraConversationItem{width:100%;display:flex;align-items:center;justify-content:space-between;gap:14px;text-align:left;padding:16px;border:1px solid #393d43;border-radius:18px;background:#191c20;color:#f4f5f6}
        .zaraConversationItem>span:first-child{min-width:0;display:grid;gap:6px}
        .zaraConversationItem strong{font-size:14px;font-weight:600}
        .zaraConversationItem small{font-size:13px;color:#aeb3bb;line-height:1.4;overflow-wrap:anywhere}
        .zaraConversationMeta{display:flex;align-items:center;gap:10px;color:#c3a779;font-size:11px;white-space:nowrap}
        .zaraConversationMeta b{font-size:24px;font-weight:300}
        .zaraNoConversations{padding:24px 8px;text-align:center;color:#9298a2;font-size:14px;line-height:1.5}
        .zaraNewMessage{width:100%;border:0;border-radius:15px;padding:16px;background:#c3a779;color:#171512;font-size:15px;font-weight:650}
        .zaraBackHome{width:100%;border:1px solid #41444b;border-radius:15px;padding:14px;background:transparent;color:#aeb5bf;font-size:14px}
        .zaraMessage{max-width:84%;padding:16px 19px;border-radius:25px;background:#292c31;color:#f4f5f6;font-size:16px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
        .zaraMessage.customer{align-self:flex-end;background:#f4f4f2;color:#141517;border-radius:25px 25px 5px 25px}
        .zaraMessage.staff{align-self:flex-start;background:#292c31;color:#f4f5f6}
        .zaraMessage small{display:block;font-size:11px;opacity:.58;margin-top:7px}
        .zaraChatComposer{display:flex;align-items:flex-end;gap:9px}
        .zaraChatComposer textarea{flex:1;min-width:0;min-height:56px;max-height:130px;resize:vertical;border:1px solid #41444a;border-radius:16px;background:#22252a;padding:15px 16px;font:inherit;font-size:15px;line-height:1.5;color:#f5f4f1;outline:none}
        .zaraChatComposer button{height:56px;padding:0 20px;border:0;border-radius:15px;background:#c3a779;color:#171512;font-size:14px;font-weight:650;white-space:nowrap}
        .zaraChatComposer button:disabled{opacity:.45}
        @media(max-width:620px){.zaraHeader{min-height:94px;padding:18px 16px 12px}.zaraAvailability{font-size:13px;padding:8px 22px 16px}.zaraBubble{margin:0 16px;padding:21px 22px;border-radius:28px;max-width:84%}.zaraBubble p{font-size:16px}.zaraBottom{padding:16px 16px 26px}.zaraChoices button{font-size:13px;padding:12px 15px}.zaraCompose{gap:8px}.zaraCompose textarea{min-height:54px}.zaraCompose button{padding:0 15px}}

        .chatHead h2{font-size:16px;font-weight:650;margin:0;color:#f4f1eb}.chatHead p{font-size:12px;color:#9ca1a8;margin:5px 0 0}
        .back{border:0;background:transparent;color:#c3a779;font-size:12px;font-weight:650;cursor:pointer;padding:7px 0}
        .messages{display:flex;flex-direction:column;gap:15px;min-height:230px;max-height:55vh;overflow:auto;padding:24px 25px}
        .bubble{max-width:min(80%,580px);padding:14px 17px;font-size:14px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:0 2px 8px #0002}
        .mine{align-self:flex-end;background:#f4f4f2;color:#141517;border-radius:20px 20px 4px 20px}
        .theirs{align-self:flex-start;background:#08090b;color:#f5f4f1;border:1px solid #303238;border-radius:20px 20px 20px 4px}
        .meta{display:block;font-size:10px;opacity:.58;margin-top:7px}
        .reply{display:flex;gap:10px;align-items:flex-end;padding:17px 25px 23px;border-top:1px solid #303238}
        .reply .composeInput{flex:1}.closed{padding:16px 25px;border-top:1px solid #303238;font-size:12px;color:#9ca1a8}
        .error{margin:0 0 15px;padding:12px 14px;background:#2a1716;border:1px solid #673a35;border-radius:8px;color:#f0b8ae;font-size:12px;line-height:1.6}
        .supportHub{display:grid;grid-template-columns:1fr;gap:20px;margin:0 0 34px}
        .hubPair{display:grid;grid-template-columns:1fr;background:#141519;border:1px solid #292b30;border-radius:19px;padding:0 30px}
        .hubPair button{position:relative;min-height:88px;padding:14px 48px 14px 0;background:transparent;border:0;border-bottom:1px solid #303238;border-radius:0;color:#f5f4f1;text-align:left;display:flex;flex-direction:column;justify-content:center;gap:0;cursor:pointer}
        .hubPair button+button{padding-left:0;border-left:0}.hubPair button:last-child{border-bottom:0}
        .hubPair b{font-size:19px;font-weight:500}.hubPair span{display:none}.hubPair i{position:absolute;right:4px;top:50%;transform:translateY(-50%);font-style:normal;color:#929ba7;font-size:24px}
        .supportHub .hubPrimary{min-height:88px;padding:0 30px;border:1px solid #292b30;border-radius:19px;display:flex;align-items:center;justify-content:space-between;background:#141519;color:#f5f5f6;text-align:left;cursor:pointer}
        .hubPrimary b{font-size:19px;font-weight:500}.hubPrimary b span{margin-left:14px}
        .hubSearch{background:#141519;border:1px solid #292b30;border-radius:19px;padding:14px 16px}
        .hubSearchField{height:64px;border-radius:12px;background:#292c32;display:flex;align-items:center;padding:0 16px;gap:10px}
        .hubSearchField input{width:100%;background:transparent;border:0;outline:0;color:#f5f4f1;font:inherit;font-size:14px}.hubSearchField input::placeholder{color:#a1a4aa}.hubSearchField span{font-size:24px;color:#a4adb7}
        .hubSuggestions{display:grid}.hubSuggestions button{background:transparent;border:0;border-bottom:1px solid transparent;color:#f1f0ed;padding:17px 0;text-align:left;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:16px;line-height:1.45;cursor:pointer}.hubSuggestions button:last-child{border:0}.hubSuggestions button span{color:#a4adb7;font-size:24px;line-height:18px}
        .hubFeedback{width:100%;min-height:48px;background:transparent;border:1px solid #303238;border-radius:11px;color:#c3a779;display:flex;justify-content:space-between;align-items:center;padding:0 16px;font-size:13px;cursor:pointer}.hubArticles{display:grid;gap:14px}.hubArticle{display:grid;gap:9px;text-align:left;padding:24px 22px;background:#141519;border:1px solid #292b30;border-radius:19px;color:#f4f4f5;cursor:pointer}.hubArticle b{font-size:16px;font-weight:600;line-height:1.4}.hubArticle span{font-size:14px;line-height:1.6;color:#a1a4aa}
        .helpItem{padding:22px 20px;border:1px solid #292b30;border-radius:18px;background:#141519;margin:0 0 14px}.helpItem summary{list-style:none;cursor:pointer;display:grid;gap:7px}.helpItem summary::-webkit-details-marker{display:none}.helpItem small{color:#c3a779;font-size:10px;text-transform:uppercase;letter-spacing:1px}.helpItem b{font-size:14px;font-weight:600}.helpItem p{font-size:13px;line-height:1.7;color:#b6b7bb;margin:12px 0 0}.foot{font-size:11px;color:#858990;text-align:center;margin:22px 0 0;line-height:1.6}
        @media(max-width:620px){.topbar{height:48px;min-height:48px}.topbarInner{padding:0 17px}.wrap{padding:12px 16px 42px}.workspaceHead{padding:19px 18px}.conversationList{padding:0 18px}.startArea{padding:21px 18px}.compose,.reply{gap:8px}.send{padding:0 16px}.chatHead{padding:18px}.messages{padding:19px 18px;min-height:210px}.reply{padding:14px 18px 18px}.bubble{max-width:88%}.hubPair{padding:0 22px}.hubPair button{min-height:78px}.hubPair b{font-size:18px}.supportHub .hubPrimary{min-height:78px;padding:0 22px}.hubPrimary b{font-size:18px}.hubSearch{padding:13px 14px}.hubSearchField{height:58px}.hubSuggestions button{font-size:15px;padding:15px 0}.intro{margin-bottom:52px}}
        @media(max-width:390px){.compose,.reply{flex-direction:column;align-items:stretch}.send{width:100%;min-height:46px}.route{max-width:none}.workspaceHead{align-items:flex-start}}
`}</style>

      {!(view === "messages" && selected) && <header className="topbar"><div className="topbarInner"><img className="brandLogo" src={fixedBusiness ? `/logos/${initialBusinessSlug === "sweep-feet" ? "sweep-feet" : initialBusinessSlug}.svg` : "/logos/creation.svg"} alt={currentBusiness?.name || "You & I Group"} /><div className="teamActions" aria-label="Support team"><span className="teamAvatar">YI</span><span className="teamAvatar">SC</span><span className="teamAvatar">CS</span><Link className="home" href={fixedBusiness ? `/business/${initialBusinessSlug}` : "/"} aria-label="Close support">×</Link></div></div></header>}
      <div className="wrap">
        {!(view === "messages" && selected) && <div className="intro"><p className="eyebrow">{view === "home" ? "WE’RE HERE TO HELP" : "SUPPORT CENTRE"}</p><h1>{view === "home" ? <>Hello there 👋,<br/>How can we help?</> : view === "messages" ? "Messages" : view === "help" ? "Help centre" : view === "feedback" ? "Feedback & suggestions" : "Your conversation"}</h1><p className="introText">{view === "home" ? `Find answers, continue a conversation or speak directly with ${currentBusiness?.name || "our support team"}.` : view === "messages" ? "Return to a previous conversation or start a new one." : view === "help" ? "Search helpful information and browse common questions." : view === "feedback" ? "Share your thoughts with the team." : "Your messages with our support team."}</p>{view !== "home" && <button className="back" onClick={() => { setSelected(null); setView("home"); }}>← Support home</button>}</div>}
        {error && <div className="error" role="alert">{error}</div>}
        {view === "home" && <div className="supportHub">
          <div className="hubPair">
            <button onClick={() => { setView("messages"); setSelected(null); setShowConversationList(true); void loadConversations(); }}><b>Messages</b><span>Continue a previous conversation.</span><i aria-hidden="true">▰</i></button>
            <button onClick={() => setView("help")}><b>Help</b><span>Browse answers and common questions.</span><i aria-hidden="true">?</i></button>
          </div>
          <button className="hubPrimary" onClick={() => { setSelected(null); setShowConversationList(false); setView("messages"); }}><b>Send us a message</b><b aria-hidden="true">➤</b></button>
          <section className="hubSearch">
            <label className="hubSearchField"><input aria-label="Search for help" placeholder="Search for help" value={helpSearch} onChange={e=>setHelpSearch(e.target.value)} /><span aria-hidden="true">⌕</span></label>
            <div className="hubSuggestions">
              {helpItems.filter(x=>x.join(" ").toLowerCase().includes(helpSearch.toLowerCase())).slice(0,4).map(item=><button key={item[1]} onClick={()=>setView("help")}>{item[1]} <span aria-hidden="true">›</span></button>)}
            </div>
          </section>
          <div className="hubArticles">
            {helpItems.filter(x=>x.join(" ").toLowerCase().includes(helpSearch.toLowerCase())).slice(0,4).map(item=><button className="hubArticle" key={item[1]} onClick={()=>setView("help")}><b>{item[1]}</b><span>{item[2]}</span></button>)}
          </div>
        </div>}
        {view === "help" && <section className="workspace"><div className="startArea"><input className="route" style={{maxWidth:"100%"}} placeholder="Search for help…" value={helpSearch} onChange={e=>setHelpSearch(e.target.value)}/>{helpItems.filter(x=>x.join(" ").toLowerCase().includes(helpSearch.toLowerCase())).map(x=><details className="helpItem" key={x[1]}><summary><small>{x[0]}</small><b>{x[1]}</b></summary><p>{x[2]}</p></details>)}<button className="send" onClick={()=>setView("messages")}>Still need help? Contact our team</button></div></section>}
        {view === "feedback" && <section className="workspace"><div className="startArea"><h2 className="startTitle">Your feedback matters</h2><p className="startHint">Choose the business your feedback relates to. It will be sent to that team's support inbox.</p>{!fixedBusiness && <select className="route" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)}>{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select>}<textarea className="composeInput" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Share your feedback or suggestion…" rows={4}/><button className="send" disabled={busy||!message.trim()} onClick={()=>void createFeedback()}>Submit feedback</button></div></section>}
        {view === "messages" && <section className={selected ? "workspace activeChat" : "workspace"}>
          {selected ? <div className="zaraPanel">
            <div className="zaraHeader"><div className="zaraMark" aria-hidden="true">✿</div><div className="zaraIdentity"><strong>Zara</strong><span>The team can also help · {status(selected.status)}</span></div><button className="zaraClose" aria-label="Close chat" onClick={()=>{setSelected(null);setView("home");}}>×</button></div>
            <div className="zaraAvailability">We're available 24/7 to support you.<br/>Our team is here around the clock, ready to assist.</div>
            <div className="zaraMessages" aria-live="polite">
              <div className="zaraBubble"><strong><span aria-hidden="true">✿</span> Zara</strong><p>Hi,<br/>What brings you here today?</p></div>
              {selected.messages.map(item=><div key={item.id} className={`zaraMessage ${item.senderType==="CUSTOMER"?"customer":"staff"}`}>{item.body}<small>{item.senderType==="CUSTOMER"?"You":"Zara · Support"} · {new Date(item.createdAt).toLocaleString()}</small></div>)}
            </div>
            <div className="zaraBottom">
              {selected.status!=="CLOSED" ? <form className="zaraChatComposer" onSubmit={send}><textarea value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a message…" rows={2}/><button disabled={busy||!reply.trim()}>{busy?"Sending…":"Send"}</button></form> : <div className="empty">This conversation is closed. Start a new message if you need further assistance.</div>}
              <div className="zaraChoices"><button type="button" onClick={()=>{setSelected(null);setShowConversationList(true);setView("messages");void loadConversations();}}>All messages</button><button type="button" onClick={()=>{setSelected(null);setView("home");}}>Support home</button></div>
            </div>
          </div> : <div className="zaraPanel">
            {showConversationList ? <><div className="zaraHeader"><div className="zaraMark" aria-hidden="true">✿</div><div className="zaraIdentity"><strong>Messages</strong><span>Your previous conversations</span></div><button className="zaraClose" aria-label="Close messages" onClick={()=>setView("home")}>×</button></div><div className="zaraConversationList">{conversations.length ? conversations.map(item=><button className="zaraConversationItem" key={item.id} onClick={()=>void loadDetail(item.id)}><span><strong>{item.business.name}</strong><small>{item.messages?.[0]?.body || item.subject || "Customer support"}</small></span><span className="zaraConversationMeta">{status(item.status)}<b>›</b></span></button>) : <div className="zaraNoConversations">Your previous conversations will appear here.</div>}</div><div className="zaraBottom"><button className="zaraNewMessage" type="button" onClick={()=>{setShowConversationList(false);setMessage("");}}>Send us a new message</button><button className="zaraBackHome" type="button" onClick={()=>setView("home")}>Support home</button></div></> : <><div className="zaraHeader"><div className="zaraMark" aria-hidden="true">✿</div><div className="zaraIdentity"><strong>Zara</strong><span>The team can also help</span></div><button className="zaraClose" aria-label="Close chat" onClick={()=>setView("home")}>×</button></div>
            <div className="zaraAvailability">We're available 24/7 to support you.<br/>Our team is here around the clock, every day of the week, ready to assist with any questions or concerns you may have.</div>
            <div className="zaraBubble"><strong><span aria-hidden="true">✿</span> Zara</strong><p>Hi,<br/>What brings you here today?</p></div>
            
            <div className="zaraBottom">
              <div className="zaraChoices"><button type="button" onClick={()=>setMessage("I need help with an order or purchase.")}>Orders &amp; purchases</button><button type="button" onClick={()=>setMessage("I need help with a service or booking.")}>Services &amp; bookings</button></div>
              <form className="zaraCompose" onSubmit={start}>{!fixedBusiness && <select className="route" value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)} aria-label="Choose a business">{businesses.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select>}<textarea required value={message} onChange={e=>setMessage(e.target.value)} placeholder="Type your message…" rows={2}/><button disabled={busy||!message.trim()}>{busy?"Sending…":"Send"}</button></form>
            </div>
          </>}
          </div>}
        </section>}
        <p className="foot">For your security, never share passwords, one-time passcodes or full payment card details in support messages.</p>
      </div>
    </main>
  );
}
