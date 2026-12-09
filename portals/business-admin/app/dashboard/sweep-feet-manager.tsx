"use client";

import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";

type Section = "services" | "products" | "orders" | "customers" | "inspections";
type RecordItem = Record<string, any>;
const serviceStatuses = ["ENQUIRY","INSPECTION_SCHEDULED","INSPECTED","QUOTED","AWAITING_APPROVAL","APPROVED","IN_PROGRESS","COMPLETED","CANCELLED"];
const orderStatuses = ["PENDING_PAYMENT","PROCESSING","DISPATCHED","DELIVERED","CANCELLED","REFUND_PENDING","REFUNDED"];
const inputStyle: CSSProperties = {width:"100%",boxSizing:"border-box",padding:12,border:"1px solid #d8d8d2",borderRadius:8,fontSize:15,background:"#fff"};
const buttonStyle: CSSProperties = {padding:"11px 15px",border:0,borderRadius:8,background:"#20251f",color:"#fff",fontWeight:700,cursor:"pointer"};
const labelStyle: CSSProperties = {display:"grid",gap:6,fontSize:13,fontWeight:650,color:"#444"};
const sweepCategories = ["Cleaning Chemicals","Cleaning Machines","Cleaning Equipment"];
const blank = {customerName:"",customerPhone:"",customerEmail:"",serviceName:"",description:"",status:"ENQUIRY",inspectionAt:"",quotationNaira:"",quotationNotes:"",sku:"",name:"",priceNaira:"",stock:"0",categoryName:"Cleaning Chemicals",imagesText:"",variants:[] as Array<{id?:string;sku:string;size:string;priceNaira:string;stock:string}>,isActive:true};


type ServiceFile = { id: string; fileName: string; contentType: string; category: string; createdAt: string; isPublic?: boolean; downloadUrl?: string };

function ServiceAttachments({ serviceId, reference }: { serviceId: string; reference: string }) {
  const [files, setFiles] = useState<ServiceFile[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function refresh() {
    const query = new URLSearchParams({ business: "sweep-feet", relatedEntityType: "ServiceRequest", relatedEntityId: serviceId });
    const response = await fetch("/api/attachments?" + query.toString(), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load service files.");
    const withLinks = await Promise.all((result.attachments || []).map(async (file: ServiceFile) => {
      const linkQuery = new URLSearchParams({ business: "sweep-feet", id: file.id });
      const linkResponse = await fetch("/api/attachments?" + linkQuery.toString(), { cache: "no-store" });
      const linkResult = await linkResponse.json();
      return { ...file, downloadUrl: linkResponse.ok ? linkResult.attachment?.downloadUrl : undefined };
    }));
    setFiles(withLinks);
  }

  useEffect(() => { if (expanded) refresh().catch(e => setError(e instanceof Error ? e.message : "Unable to load service files.")); }, [serviceId, expanded]);

  async function togglePublic(file: ServiceFile) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/attachments?business=sweep-feet", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", id: file.id, isPublic: !file.isPublic })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update gallery approval.");
      await refresh();
      setMessage(file.isPublic ? "Photo removed from the public gallery." : "Photo approved for the public gallery.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update gallery approval.");
    } finally { setBusy(false); }
  }

  async function upload(selected: FileList | null) {
    if (!selected?.length) return;
    setBusy(true); setError(""); setMessage("");
    try {
      let count = 0;
      for (const file of Array.from(selected)) {
        const prepare = await fetch("/api/attachments?business=sweep-feet", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "prepare", fileName: file.name, contentType: file.type, sizeBytes: file.size, relatedEntityType: "ServiceRequest", relatedEntityId: serviceId })
        });
        const signed = await prepare.json();
        if (!prepare.ok) throw new Error(signed.error || "Unable to prepare the upload.");
        const put = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
        if (!put.ok) throw new Error("Upload failed for " + file.name + ". Check the storage setup and try again.");
        const complete = await fetch("/api/attachments?business=sweep-feet", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "complete", storageKey: signed.storageKey, fileName: file.name, contentType: file.type, sizeBytes: file.size, category: signed.category, relatedEntityType: "ServiceRequest", relatedEntityId: serviceId })
        });
        const saved = await complete.json();
        if (!complete.ok) throw new Error(saved.error || "The uploaded file could not be registered.");
        count++;
      }
      await refresh();
      setMessage(count + " file(s) attached to " + reference + ".");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to upload service files.");
      await refresh().catch(() => undefined);
    } finally { setBusy(false); }
  }

  return <div style={{ marginTop: 10, padding: 11, background: "#f7f7f4", borderRadius: 9, display: "grid", gap: 8 }}>
    <button type="button" onClick={() => setExpanded(value => !value)} style={{ border: 0, background: "transparent", padding: 0, textAlign: "left", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{expanded ? "Hide" : "View / add"} job photos, before-and-after pictures, videos and documents ({files.length})</button>
    {expanded && <>
    <strong style={{ fontSize: 12 }}>Job photos and videos</strong>
    <span style={{ fontSize: 11, color: "#666" }}>Only approved photos and videos from completed jobs appear in the public Sweep Feet gallery. Do not publish customer details, faces without permission, addresses or private documents.</span>
    <label style={{ display: "grid", gap: 5, fontSize: 12, color: "#555" }}>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm,application/pdf" disabled={busy} onChange={e => { upload(e.target.files); e.currentTarget.value = ""; }} />
      <span>Choose multiple files from your phone. Images up to 15 MB, videos up to 200 MB and PDFs up to 30 MB each.</span>
    </label>
    {busy && <span style={{ fontSize: 12, color: "#666" }}>Uploading files… please keep this page open.</span>}
    {error && <span role="alert" style={{ fontSize: 12, color: "#a32121" }}>{error}</span>}
    {message && <span role="status" style={{ fontSize: 12, color: "#176b3a" }}>{message}</span>}
    {files.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {files.map(file => <div key={file.id} style={{ width: 112, display: "grid", gap: 4 }}>
        {file.contentType.startsWith("image/") && file.downloadUrl ? <img src={file.downloadUrl} alt={file.fileName} style={{ width: 108, height: 84, objectFit: "cover", borderRadius: 6, border: "1px solid #ddd", background: "#fff" }} /> : file.contentType.startsWith("video/") && file.downloadUrl ? <video src={file.downloadUrl} controls playsInline style={{ width: 108, height: 84, objectFit: "cover", borderRadius: 6, border: "1px solid #ddd", background: "#fff" }} /> : <div style={{ width: 108, height: 84, display: "grid", placeItems: "center", border: "1px solid #ddd", borderRadius: 6, background: "#fff", fontSize: 12 }}>{file.category.toUpperCase()}</div>}
        {file.downloadUrl ? <a href={file.downloadUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#245d9c", overflowWrap: "anywhere" }}>{file.fileName}</a> : <span style={{ fontSize: 11 }}>{file.fileName}</span>}
        {(file.category === "image" || file.category === "video") && <button type="button" disabled={busy} onClick={() => togglePublic(file)} style={{ ...buttonStyle, padding: "6px 7px", fontSize: 10, background: file.isPublic ? "#e9f5ec" : "#eee", color: file.isPublic ? "#176b3a" : "#333" }}>{file.isPublic ? "Published · Remove" : "Approve for gallery"}</button>}
      </div>)}
    </div>}
    </>}
  </div>;
}

export default function SweepFeetManager({section}:{section:Section}) {
  const [data,setData]=useState<{services:RecordItem[];products:RecordItem[];orders:RecordItem[];customers:RecordItem[];categories:string[]}>({services:[],products:[],orders:[],customers:[],categories:[]});
  const [form,setForm]=useState<Record<string,any>>(blank); const [editing,setEditing]=useState<RecordItem|null>(null);
  const [categoryFilter,setCategoryFilter]=useState("All"); const [showForm,setShowForm]=useState(false); const [busy,setBusy]=useState(false); const [uploading,setUploading]=useState(false); const [error,setError]=useState(""); const [message,setMessage]=useState("");
  async function load(){const r=await fetch("/api/sweep-feet",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to load records.");setData(j);}
  useEffect(()=>{load().catch(e=>setError(e.message));},[]);
  useEffect(()=>{const category=new URLSearchParams(window.location.search).get("category");if(category&&data.categories.includes(category))setCategoryFilter(category);},[data.categories]);
  function begin(item?:RecordItem){setEditing(item||null);setError("");setMessage("");
    if(section==="services"||section==="inspections")setForm(item?{...blank,...item,inspectionAt:item.inspectionAt?new Date(item.inspectionAt).toISOString().slice(0,16):"",quotationNaira:item.quotationKobo?String(Number(item.quotationKobo)/100):""}:{...blank});
    else if(section==="products")setForm(item?{...blank,...item,priceNaira:String(Number(item.priceKobo)/100),stock:String(item.stock),categoryName:item.categoryName||"Cleaning Chemicals",imagesText:(item.images||[]).map((image:RecordItem)=>image.url).join("\n"),variants:(item.variants||[]).map((variant:RecordItem)=>({id:variant.id,sku:variant.sku||"",size:variant.size||"",priceNaira:String(Number(variant.priceKobo||0)/100),stock:String(variant.stock??0)}))}:{...blank});
    setShowForm(true);
  }
  async function save(e:FormEvent){e.preventDefault();setBusy(true);setError("");setMessage("");
    try{const resource=section==="services"||section==="inspections"?"services":section;
      const productVariants=(form.variants||[]).filter((v:any)=>v.size.trim()&&v.sku.trim());
      const chemical=section==="products"&&form.categoryName==="Cleaning Chemicals";
      const body={...form,...(chemical&&productVariants.length?{sku:productVariants[0].sku,priceNaira:productVariants[0].priceNaira,stock:productVariants[0].stock}:{}),variants:section==="products"?productVariants:undefined,images:section==="products"?String(form.imagesText||"").split("\\n").map((url:string)=>url.trim()).filter(Boolean):undefined,resource,id:editing?.id};
      const r=await fetch("/api/sweep-feet",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to save.");
      await load();setShowForm(false);setEditing(null);setMessage(editing?"Record updated.":"Record added.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to save record.");}finally{setBusy(false);}
  }
  async function uploadImages(files:FileList|null){
    if(!files?.length)return;
    setError("");setMessage("");
    const existing=String(form.imagesText||"").split(/\r?\n/).map((url:string)=>url.trim()).filter(Boolean);
    if(existing.length+files.length>10){setError("A product can have up to ten pictures.");return;}
    setUploading(true);
    try{
      const uploaded:string[]=[];
      for(const file of Array.from(files)){
        if(file.size>8*1024*1024)throw new Error(file.name+" is larger than 8 MB.");
        const payload=new FormData();
        payload.append("file",file);
        const response=await fetch("/api/sweep-feet/upload",{method:"POST",body:payload});
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||"Upload failed for "+file.name+". Please try again.");
        uploaded.push(result.imageUrl);
      }
      setForm((current:any)=>({...current,imagesText:[...existing,...uploaded].join("\n")}));
      setMessage(uploaded.length+" product picture(s) uploaded.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to upload images.");}
    finally{setUploading(false);}
  }
  async function updateOrder(order:RecordItem,status:string){setBusy(true);setError("");try{const r=await fetch("/api/sweep-feet",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({resource:"orders",id:order.id,status})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to update order.");await load();setMessage("Order status updated.");}catch(e){setError(e instanceof Error?e.message:"Unable to update order.");}finally{setBusy(false);}}
  const titles={services:"Service Enquiries",products:"Cleaning Products",orders:"Orders",customers:"Customers",inspections:"Inspections & Scheduling"};
  const serviceItems=section==="inspections"?data.services.filter(x=>x.inspectionAt||x.status==="INSPECTION_SCHEDULED"||x.status==="INSPECTED"):data.services;
  const items=section==="services"||section==="inspections"?serviceItems:section==="products"?(categoryFilter==="All"?data.products:data.products.filter(x=>x.categoryName===categoryFilter)):section==="orders"?data.orders:data.customers;
  const money=(k:any)=>"₦"+(Number(k||0)/100).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
  const date=(v:any)=>v?new Date(v).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"}):"Not scheduled";
  return <section>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:18}}>
      <div><h2 style={{fontSize:21,margin:"0 0 5px"}}>{titles[section]}</h2><p style={{color:"#707068",fontSize:13,margin:0}}>{items.length} records</p></div>
      {section==="products"&&<div style={{display:"flex",gap:8,flexWrap:"wrap",width:"100%",marginBottom:12}}>{["All",...data.categories].map(category=><button key={category} type="button" onClick={()=>setCategoryFilter(category)} style={{...buttonStyle,background:categoryFilter===category?"#20251f":"#eee",color:categoryFilter===category?"#fff":"#222"}}>{category}</button>)}</div>}{(section==="services"||section==="products")&&<button style={buttonStyle} onClick={()=>begin()}>＋ Add {section==="services"?"service enquiry":"product"}</button>}
    </div>
    {error&&<p role="alert" style={{background:"#fff0ef",color:"#9e2820",padding:12,borderRadius:8}}>{error}</p>}
    {message&&<p role="status" style={{background:"#eef7ef",color:"#236b38",padding:12,borderRadius:8}}>{message}</p>}
    {showForm&&<form onSubmit={save} style={{background:"#f8f8f5",border:"1px solid #e4e4dd",borderRadius:12,padding:18,marginBottom:18,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
      <h3 style={{gridColumn:"1/-1",margin:"0 0 4px"}}>{editing?"Update":"Add"} {section==="products"?"cleaning product":"service enquiry"}</h3>
      {section==="services"||section==="inspections"?<>
        <label style={labelStyle}>Customer name<input required style={inputStyle} value={form.customerName||""} onChange={e=>setForm({...form,customerName:e.target.value})}/></label>
        <label style={labelStyle}>Phone number<input required style={inputStyle} value={form.customerPhone||""} onChange={e=>setForm({...form,customerPhone:e.target.value})}/></label>
        <label style={labelStyle}>Email<input type="email" style={inputStyle} value={form.customerEmail||""} onChange={e=>setForm({...form,customerEmail:e.target.value})}/></label>
        <label style={labelStyle}>Service type<select required style={inputStyle} value={form.serviceName||""} onChange={e=>setForm({...form,serviceName:e.target.value})}><option value="">Select service</option>{["Residential Cleaning","Commercial Cleaning","Deep Cleaning","Post-Construction Cleaning","Chair & Upholstery Washing","Fumigation & Pest Control","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label style={labelStyle}>Status<select style={inputStyle} value={form.status||"ENQUIRY"} onChange={e=>setForm({...form,status:e.target.value})}>{serviceStatuses.map(x=><option key={x} value={x}>{x.replaceAll("_"," ")}</option>)}</select></label>
        <label style={labelStyle}>Inspection date & time<input type="datetime-local" style={inputStyle} value={form.inspectionAt||""} onChange={e=>setForm({...form,inspectionAt:e.target.value})}/></label>
        <label style={labelStyle}>Quotation amount (₦)<input type="number" min="0" step="0.01" style={inputStyle} value={form.quotationNaira||""} onChange={e=>setForm({...form,quotationNaira:e.target.value})}/></label>
        <label style={{...labelStyle,gridColumn:"1/-1"}}>Service details<textarea rows={3} style={inputStyle} value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})}/></label>
        <label style={{...labelStyle,gridColumn:"1/-1"}}>Quotation / inspection notes<textarea rows={2} style={inputStyle} value={form.quotationNotes||""} onChange={e=>setForm({...form,quotationNotes:e.target.value})}/></label>
      </>:<>
        {form.categoryName!=="Cleaning Chemicals"&&<label style={labelStyle}>SKU<input required style={inputStyle} value={form.sku||""} onChange={e=>setForm({...form,sku:e.target.value})}/></label>}
        <label style={labelStyle}>Product name<input required style={inputStyle} value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})}/></label>
        <label style={labelStyle}>Category<select required style={inputStyle} value={form.categoryName||"Cleaning Chemicals"} onChange={e=>setForm({...form,categoryName:e.target.value})}>{data.categories.map(category=><option key={category} value={category}>{category}</option>)}</select></label>
        {form.categoryName!=="Cleaning Chemicals"&&<label style={labelStyle}>Price (₦)<input required type="number" min="0" step="0.01" style={inputStyle} value={form.priceNaira||""} onChange={e=>setForm({...form,priceNaira:e.target.value})}/></label>}
        {form.categoryName!=="Cleaning Chemicals"&&<label style={labelStyle}>Stock quantity<input required type="number" min="0" step="1" style={inputStyle} value={form.stock??"0"} onChange={e=>setForm({...form,stock:e.target.value})}/></label>}
        {form.categoryName==="Cleaning Chemicals"&&<div style={{gridColumn:"1/-1",display:"grid",gap:10,border:"1px solid #ddd",borderRadius:10,padding:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}><strong>Product sizes / variants</strong><button type="button" style={{...buttonStyle,padding:"8px 11px"}} onClick={()=>setForm((current:any)=>({...current,variants:[...(current.variants||[]),{sku:"",size:"",priceNaira:"",stock:"0"}]}))}>＋ Add size</button></div>
          <p style={{fontSize:12,color:"#666",margin:0}}>Add each pack size separately. Every size has its own SKU, price and stock quantity.</p>
          {(form.variants||[]).map((variant:any,index:number)=><div key={index} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:8,borderTop:"1px solid #eee",paddingTop:10}}>
            <label style={labelStyle}>Size (e.g. 500ml)<input required style={inputStyle} value={variant.size} onChange={e=>setForm((current:any)=>({...current,variants:current.variants.map((v:any,i:number)=>i===index?{...v,size:e.target.value}:v)}))}/></label>
            <label style={labelStyle}>Variant SKU<input required style={inputStyle} value={variant.sku} onChange={e=>setForm((current:any)=>({...current,variants:current.variants.map((v:any,i:number)=>i===index?{...v,sku:e.target.value}:v)}))}/></label>
            <label style={labelStyle}>Price (₦)<input required type="number" min="0" step="0.01" style={inputStyle} value={variant.priceNaira} onChange={e=>setForm((current:any)=>({...current,variants:current.variants.map((v:any,i:number)=>i===index?{...v,priceNaira:e.target.value}:v)}))}/></label>
            <label style={labelStyle}>Stock quantity<input required type="number" min="0" step="1" style={inputStyle} value={variant.stock} onChange={e=>setForm((current:any)=>({...current,variants:current.variants.map((v:any,i:number)=>i===index?{...v,stock:e.target.value}:v)}))}/></label>
            <button type="button" style={{...buttonStyle,background:"#eee",color:"#222",alignSelf:"end"}} onClick={()=>setForm((current:any)=>({...current,variants:current.variants.filter((_:any,i:number)=>i!==index)}))}>Remove size</button>
          </div>)}
        </div>}
        <label style={{...labelStyle,gridColumn:"1/-1"}}>Description<textarea rows={3} style={inputStyle} value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})}/></label>
        <label style={{...labelStyle,gridColumn:"1/-1"}}>Upload product pictures (up to 10)
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={uploading||String(form.imagesText||"").split(/\r?\n/).filter(Boolean).length>=10} style={{...inputStyle,padding:9}} onChange={e=>{uploadImages(e.target.files);e.currentTarget.value="";}}/>
          <span style={{fontSize:12,color:"#777",fontWeight:400}}>{uploading?"Uploading pictures…":"Choose multiple photos from your phone. Up to 10 per product; JPG, PNG, WEBP or AVIF · maximum 8 MB each."}</span>
          <textarea rows={3} placeholder="Uploaded picture links appear here" style={inputStyle} value={form.imagesText||""} onChange={e=>setForm({...form,imagesText:e.target.value})}/>
          {String(form.imagesText||"").split(/\r?\n/).filter(Boolean).length>0&&<div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{String(form.imagesText||"").split(/\r?\n/).filter(Boolean).map((url:string,index:number)=><div key={url+index} style={{width:118,display:"grid",gap:5}}><img src={url} alt={"Product preview "+(index+1)} style={{width:110,height:110,objectFit:"contain",background:"#fff",padding:4,borderRadius:8,border:"1px solid #ddd"}}/><button type="button" onClick={()=>setForm((current:any)=>({...current,imagesText:String(current.imagesText||"").split(/\r?\n/).filter((value:string)=>value.trim()!==url).join("\n")}))} style={{...buttonStyle,background:"#fff0ef",color:"#a32121",border:"1px solid #e8c4c0",padding:"7px 9px",fontSize:12}}>Remove picture</button></div>)}</div>}
        </label>
        {editing&&<label style={{...labelStyle,display:"flex",alignItems:"center",gap:8}}><input type="checkbox" checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Product active</label>}
      </>}
      <div style={{gridColumn:"1/-1",display:"flex",gap:9,flexWrap:"wrap"}}><button disabled={busy||uploading} style={buttonStyle}>{busy?"Saving…":uploading?"Uploading pictures…":"Save record"}</button><button type="button" onClick={()=>setShowForm(false)} style={{...buttonStyle,background:"#e8e8e3",color:"#222"}}>Cancel</button></div>
    </form>}
    {items.length===0?<div style={{padding:26,textAlign:"center",border:"1px dashed #d5d5cf",borderRadius:12,color:"#777"}}>No {titles[section].toLowerCase()} recorded yet.</div>:
      <div style={{display:"grid",gap:10}}>{items.map((item:RecordItem)=><article key={item.id} style={{border:"1px solid #e5e5df",borderRadius:11,padding:15,background:"#fff",display:"flex",justifyContent:"space-between",alignItems:"center",gap:14,flexWrap:"wrap"}}>
        <div style={{minWidth:220,flex:1}}>
          {section==="services"||section==="inspections"?<><strong>{item.customerName} · {item.serviceName}</strong><p style={{fontSize:13,color:"#666",margin:"5px 0"}}>{item.customerPhone} · {item.reference}</p><p style={{fontSize:13,color:"#555",margin:"4px 0"}}>{item.description||"No service details provided"}</p><p style={{fontSize:12,color:"#777",margin:"4px 0"}}>Inspection: {date(item.inspectionAt)} · Quotation: {item.quotationKobo?money(item.quotationKobo):"Not quoted"}</p><ServiceAttachments serviceId={item.id} reference={item.reference}/></>:
          section==="products"?<><strong>{item.name}</strong><p style={{fontSize:13,color:"#666",margin:"5px 0"}}>{item.categoryName||"Uncategorised"}{item.categoryName==="Cleaning Chemicals"&&item.variants?.length?` · ${item.variants.length} sizes`:` · SKU: ${item.sku} · ${money(item.priceKobo)} · Stock: ${item.stock}`}</p>{item.categoryName==="Cleaning Chemicals"&&item.variants?.length>0&&<div style={{fontSize:12,color:"#555",margin:"5px 0"}}>{item.variants.map((v:RecordItem)=>`${v.size}: ${money(v.priceKobo)} · Stock ${v.stock}`).join(" | ")}</div>}{item.images?.length>0&&<div style={{display:"flex",gap:6,margin:"8px 0"}}>{item.images.slice(0,10).map((image:RecordItem,index:number)=><img key={image.url+index} src={image.url} alt={item.name+" view "+(index+1)} style={{width:76,height:76,objectFit:"contain",background:"#fff",padding:3,borderRadius:6,border:"1px solid #eee"}}/>)}</div>}<p style={{fontSize:12,color:item.isActive?"#26733c":"#9a3c30",margin:0}}>{item.isActive?"Active":"Inactive"}{Number(item.stock)===0?" · Out of stock":""}</p></>:
          section==="orders"?<><strong>{item.reference} · {item.customerName}</strong><p style={{fontSize:13,color:"#666",margin:"5px 0"}}>{item.customerPhone} · {money(item.totalKobo)}</p><p style={{fontSize:12,color:"#777",margin:0}}>{item.deliveryAddress||"No delivery address"}</p><select aria-label={"Update order "+item.reference} style={{...inputStyle,maxWidth:230,marginTop:8}} value={item.status} disabled={busy} onChange={e=>updateOrder(item,e.target.value)}>{item.status==="PAID"&&<option value="PAID" disabled>PAID · VERIFIED</option>}{orderStatuses.map(x=><option key={x} value={x}>{x.replaceAll("_"," ")}</option>)}</select></>:
          <><strong>{item.name}</strong><p style={{fontSize:13,color:"#666",margin:"5px 0"}}>{item.phone} · {item.email||"No email"}</p></>}
        </div>
        {(section==="services"||section==="inspections"||section==="products")&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button onClick={()=>begin(item)} style={{...buttonStyle,background:"#eee",color:"#222"}}>Edit</button>{section==="products"&&<button type="button" disabled={busy} onClick={async()=>{if(!window.confirm("Delete "+item.name+"? If it has order history, it will be archived instead so past orders remain accurate."))return;setBusy(true);setError("");setMessage("");try{const response=await fetch("/api/sweep-feet",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to delete product.");await load();setMessage(result.message||"Product deleted.");}catch(e){setError(e instanceof Error?e.message:"Unable to delete product.");}finally{setBusy(false);}}} style={{...buttonStyle,background:"#fff0ef",color:"#a32121",border:"1px solid #e8c4c0"}}>Delete product</button>}</div>}
      </article>)}</div>}
  </section>;
}
