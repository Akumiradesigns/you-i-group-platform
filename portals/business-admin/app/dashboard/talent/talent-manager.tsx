"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Talent = {
  id: string; displayName: string; legalName: string | null; talentCategory: string; email: string | null; phone: string | null;
  instagram: string | null; tiktok: string | null; facebook: string | null; snapchat: string | null;
  representationType: string; status: string; startDate: string | null; endDate: string | null; notes: string | null;
};
type FormState = Omit<Talent, "id" | "startDate" | "endDate"> & { startDate: string; endDate: string };
const blank: FormState = { displayName:"",legalName:"",talentCategory:"Creator",email:"",phone:"",instagram:"",tiktok:"",facebook:"",snapchat:"",representationType:"Exclusive",status:"Active",startDate:"",endDate:"",notes:"" };
const inputStyle: React.CSSProperties = { width:"100%",boxSizing:"border-box",padding:11,border:"1px solid #d8d8d2",borderRadius:8,fontSize:15,background:"#fff" };
const labelStyle: React.CSSProperties = { display:"grid",gap:6,fontSize:13,fontWeight:600,color:"#444" };
function dateInput(value: string | null) { return value ? new Date(value).toISOString().slice(0,10) : ""; }

function TalentAttachments({ talentId }: { talentId: string }) {
 const [files,setFiles]=useState<Array<{id:string;fileName:string;category:string}>>([]),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function refresh(){const q=new URLSearchParams({business:"management",relatedEntityType:"ManagementTalent",relatedEntityId:talentId});const r=await fetch("/api/attachments?"+q.toString(),{cache:"no-store"}),j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to load talent files.");setFiles(j.attachments||[]);}
 useEffect(()=>{if(open)refresh().catch(e=>setError(e instanceof Error?e.message:"Unable to load files."));},[open,talentId]);
 async function upload(list:FileList|null){if(!list?.length)return;setBusy(true);setError("");try{for(const file of Array.from(list)){const p=await fetch("/api/attachments?business=management",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"prepare",fileName:file.name,contentType:file.type,sizeBytes:file.size,relatedEntityType:"ManagementTalent",relatedEntityId:talentId})});const d=await p.json();if(!p.ok)throw new Error(d.error||"Upload preparation failed.");const put=await fetch(d.uploadUrl,{method:"PUT",headers:d.headers,body:file});if(!put.ok)throw new Error("Upload failed for "+file.name);const c=await fetch("/api/attachments?business=management",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"complete",storageKey:d.storageKey,fileName:file.name,contentType:file.type,sizeBytes:file.size,category:d.category,relatedEntityType:"ManagementTalent",relatedEntityId:talentId})});const j=await c.json();if(!c.ok)throw new Error(j.error||"Could not save file record.");}await refresh();}catch(e){setError(e instanceof Error?e.message:"Upload failed.");}finally{setBusy(false);}}
 return <div style={{marginTop:10,padding:10,background:"#f7f7f4",borderRadius:8}}><button type="button" onClick={()=>setOpen(v=>!v)} style={{border:0,background:"transparent",fontWeight:700,cursor:"pointer",padding:0}}>{open?"Hide":"Portfolio files"} ({files.length})</button>{open&&<div style={{display:"grid",gap:7,marginTop:8}}><input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm,application/pdf" disabled={busy} onChange={e=>{upload(e.target.files);e.currentTarget.value="";}}/><small>Photos, videos and PDF agreements; shared storage must be configured.</small>{busy&&<small>Uploading…</small>}{error&&<small role="alert" style={{color:"#a32121"}}>{error}</small>}{files.map(f=><small key={f.id}>{f.category.toUpperCase()} · {f.fileName}</small>)}</div>}</div>;
}

export default function TalentManager({ initialTalents }: { initialTalents: Talent[] }) {
  const [talents,setTalents]=useState(initialTalents); const [form,setForm]=useState<FormState>(blank);
  const [editing,setEditing]=useState<string|null>(null); const [showForm,setShowForm]=useState(false);
  const [search,setSearch]=useState(""); const [busy,setBusy]=useState(false); const [notice,setNotice]=useState(""); const [error,setError]=useState("");
  const visible=useMemo(()=>talents.filter(t=>[t.displayName,t.talentCategory,t.status,t.instagram||"",t.tiktok||""].join(" ").toLowerCase().includes(search.toLowerCase())),[talents,search]);
  useEffect(()=>{let active=true;fetch("/api/talent").then(r=>r.json()).then(d=>{if(active&&Array.isArray(d.talents))setTalents(d.talents)}).catch(()=>{});return()=>{active=false}},[]);
  function startNew(){setEditing(null);setForm(blank);setShowForm(true);setError("");setNotice("")}
  function edit(t:Talent){setEditing(t.id);setForm({...t,startDate:dateInput(t.startDate),endDate:dateInput(t.endDate)});setShowForm(true);setError("");setNotice("")}
  function update(key:keyof FormState,value:string){setForm(current=>({...current,[key]:value}))}
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/talent",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(editing?{...form,id:editing}:form)});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to save talent record.");
      if(editing)setTalents(items=>items.map(item=>item.id===editing?data.talent:item));else setTalents(items=>[data.talent,...items]);
      setShowForm(false);setEditing(null);setForm(blank);setNotice(editing?"Talent profile updated.":"Talent profile added.");
    }catch(err){setError(err instanceof Error?err.message:"Unable to save talent record.");}finally{setBusy(false)}
  }
  async function archive(t:Talent){
    if(!window.confirm("Mark this talent profile as Archived? The record will remain in your database."))return;
    setBusy(true);setError("");setNotice("");
    try{const response=await fetch("/api/talent",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...t,status:"Archived",startDate:dateInput(t.startDate),endDate:dateInput(t.endDate)})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to archive profile.");setTalents(items=>items.map(item=>item.id===t.id?data.talent:item));setNotice("Talent profile archived.");}
    catch(err){setError(err instanceof Error?err.message:"Unable to archive profile.");}finally{setBusy(false)}
  }
  return <div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:18}}>
      <div><h2 style={{fontSize:21,margin:"0 0 5px"}}>Talent directory</h2><p style={{margin:0,color:"#777",fontSize:13}}>Manage talent profiles, social channels and representation status.</p></div>
      <button onClick={startNew} style={{border:0,borderRadius:8,padding:"12px 16px",background:"#171717",color:"#fff",fontWeight:700}}>+ Add talent</button>
    </div>
    <input aria-label="Search talent" placeholder="Search names, categories or social handles…" value={search} onChange={e=>setSearch(e.target.value)} style={{...inputStyle,marginBottom:16,maxWidth:460}}/>
    {notice&&<p role="status" style={{padding:12,background:"#edf7f0",borderRadius:8,color:"#17643a"}}>{notice}</p>}
    {error&&<p role="alert" style={{padding:12,background:"#fff0f0",borderRadius:8,color:"#a32121"}}>{error}</p>}
    {showForm&&<form onSubmit={save} style={{background:"#fff",border:"1px solid #e4e4df",borderRadius:12,padding:18,marginBottom:20}}>
      <h3 style={{margin:"0 0 16px"}}>{editing?"Edit talent profile":"New talent profile"}</h3>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:13}}>
        <label style={labelStyle}>Talent / stage name<input required value={form.displayName} onChange={e=>update("displayName",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Legal name<input value={form.legalName||""} onChange={e=>update("legalName",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Talent category<select value={form.talentCategory} onChange={e=>update("talentCategory",e.target.value)} style={inputStyle}><option>Creator</option><option>Influencer</option><option>Actor / Actress</option><option>Musician</option><option>Presenter</option><option>Model</option><option>Public Figure</option><option>Other</option></select></label>
        <label style={labelStyle}>Representation type<select value={form.representationType} onChange={e=>update("representationType",e.target.value)} style={inputStyle}><option>Exclusive</option><option>Non-exclusive</option><option>Campaign-only</option><option>Consultancy</option></select></label>
        <label style={labelStyle}>Email<input type="email" value={form.email||""} onChange={e=>update("email",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Phone / WhatsApp<input value={form.phone||""} onChange={e=>update("phone",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Instagram handle / URL<input value={form.instagram||""} onChange={e=>update("instagram",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>TikTok handle / URL<input value={form.tiktok||""} onChange={e=>update("tiktok",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Facebook handle / URL<input value={form.facebook||""} onChange={e=>update("facebook",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Snapchat handle / URL<input value={form.snapchat||""} onChange={e=>update("snapchat",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Representation start<input type="date" value={form.startDate} onChange={e=>update("startDate",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Representation end<input type="date" value={form.endDate} onChange={e=>update("endDate",e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Status<select value={form.status} onChange={e=>update("status",e.target.value)} style={inputStyle}><option>Active</option><option>On hold</option><option>Ended</option><option>Archived</option></select></label>
      </div>
      <label style={{...labelStyle,marginTop:14}}>Management notes<textarea rows={4} value={form.notes||""} onChange={e=>update("notes",e.target.value)} style={{...inputStyle,resize:"vertical"}} placeholder="Add private notes, strengths, requirements or follow-up details…"/></label>
      <div style={{display:"flex",gap:10,marginTop:16,flexWrap:"wrap"}}><button disabled={busy} style={{border:0,borderRadius:8,padding:"12px 18px",background:"#171717",color:"#fff",fontWeight:700}}>{busy?"Saving…":"Save talent profile"}</button><button type="button" onClick={()=>setShowForm(false)} style={{border:"1px solid #ccc",borderRadius:8,padding:"12px 18px",background:"#fff"}}>Cancel</button></div>
    </form>}
    {visible.length===0?<div style={{padding:28,textAlign:"center",background:"#fff",border:"1px solid #e7e7e2",borderRadius:12,color:"#777"}}>{talents.length?"No matching talent profiles.":"No talent profiles yet. Add the first profile to start your directory."}</div>:
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:12}}>
        {visible.map(t=><article key={t.id} style={{background:"#fff",border:"1px solid #e7e7e2",borderRadius:12,padding:16}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"flex-start"}}><div><h3 style={{margin:"0 0 4px",fontSize:18}}>{t.displayName}</h3><p style={{margin:0,color:"#777",fontSize:13}}>{t.talentCategory} · {t.representationType}</p></div><span style={{fontSize:11,padding:"5px 8px",borderRadius:20,background:t.status==="Active"?"#edf7f0":"#f1f1ef",color:t.status==="Active"?"#17643a":"#555"}}>{t.status}</span></div>
          <div style={{fontSize:13,color:"#555",lineHeight:1.8,marginTop:12}}>{t.email&&<div>{t.email}</div>}{t.phone&&<div>{t.phone}</div>}{t.instagram&&<div>Instagram: {t.instagram}</div>}{t.tiktok&&<div>TikTok: {t.tiktok}</div>}{t.facebook&&<div>Facebook: {t.facebook}</div>}{t.snapchat&&<div>Snapchat: {t.snapchat}</div>}{!t.email&&!t.phone&&!t.instagram&&!t.tiktok&&!t.facebook&&!t.snapchat&&<div>No contact or social links added.</div>}</div>
          {t.notes&&<p style={{fontSize:13,color:"#666",whiteSpace:"pre-wrap",marginBottom:0}}>{t.notes}</p>}
          <div style={{display:"flex",gap:8,marginTop:14}}><TalentAttachments talentId={t.id}/><button onClick={()=>edit(t)} style={{padding:"8px 12px",border:"1px solid #ccc",borderRadius:7,background:"#fff"}}>Edit</button>{t.status!=="Archived"&&<button disabled={busy} onClick={()=>archive(t)} style={{padding:"8px 12px",border:"1px solid #ddd",borderRadius:7,background:"#fff",color:"#8b2929"}}>Archive</button>}</div>
        </article>)}
      </div>}
  </div>;
}
