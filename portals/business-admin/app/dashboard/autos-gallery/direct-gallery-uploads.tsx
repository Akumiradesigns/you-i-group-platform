"use client";
import {useEffect,useState} from "react";
type Gallery="brand"|"foreign"|"nigerian"|"all"|"films";
type Media={id:string;fileName:string;filmTitle?:string|null;contentType:string;sizeBytes:string;category:string;createdAt:string;relatedEntityType?:string|null;relatedEntityId?:string|null;downloadUrl?:string};
type VehicleOption={id:string;make:string;model:string;model_year:number;is_active:boolean};
const categories:Record<Gallery,string>={brand:"brand-new-preorder",foreign:"foreign-used",nigerian:"nigerian-used",all:"full-car-collection",films:"auto-film-collection"};
const names:Record<Gallery,string>={brand:"Brand New & Pre-Order",foreign:"Foreign Used",nigerian:"Nigerian Used",all:"Full Car Collection",films:"Auto Film Collection"};
const styles:Record<string,React.CSSProperties>={button:{border:0,borderRadius:8,padding:"12px 16px",background:"#171717",color:"#fff",fontWeight:700,cursor:"pointer"},card:{background:"#fff",border:"1px solid #e5e5e0",borderRadius:10,padding:14}};
export default function DirectAutosGalleryUploads({tab}:{tab:Gallery}){
 const [items,setItems]=useState<Media[]>([]),[vehicles,setVehicles]=useState<VehicleOption[]>([]),[selectedVehicleId,setSelectedVehicleId]=useState(""),[filmTitle,setFilmTitle]=useState(""),[titleEdits,setTitleEdits]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  const id=categories[tab];
  const q=tab==="films"?"?business=autos":"?business=autos&relatedEntityType=AutosGallery&relatedEntityId="+id;
  const r=await fetch("/api/attachments"+q,{cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load gallery media.");
  const selected=(d.attachments||[]).filter((x:Media)=>tab==="films"
    ?x.contentType.startsWith("video/")&&((x.relatedEntityType==="AutosGallery"&&x.relatedEntityId==="auto-film-collection")||x.relatedEntityType==="Vehicle")
    :x.relatedEntityType==="AutosGallery"&&x.relatedEntityId===id);
  const files=await Promise.all(selected.map(async(x:Media)=>{const u=await fetch("/api/attachments?business=autos&id="+encodeURIComponent(x.id),{cache:"no-store"}),j=await u.json();return u.ok?{...x,downloadUrl:j.attachment?.downloadUrl}:x;}));
  setItems(files);
 }
 useEffect(()=>{setItems([]);setError("");setNotice("");load().catch(e=>setError(e instanceof Error?e.message:"Could not load gallery media."));if(tab==="films"){fetch("/api/autos/vehicles",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load vehicle inventory.");setVehicles((d.vehicles||[]).filter((v:VehicleOption)=>v.is_active));}).catch(e=>setError(e instanceof Error?e.message:"Could not load vehicle inventory."));}},[tab]);
 async function upload(files:FileList|null){
  if(!files?.length)return;if(tab==="films"&&!selectedVehicleId&&!filmTitle.trim()){setError("Enter a title for standalone videos, or link them to a vehicle.");return;}setBusy(true);setError("");setNotice("");
  try{
   for(const file of Array.from(files)){
    const video=tab==="films";
    if(video?!file.type.startsWith("video/"):!file.type.startsWith("image/"))throw new Error(video?"Auto Film Collection accepts videos only.":"This gallery accepts photos only.");
    const relatedEntityType=video&&selectedVehicleId?"Vehicle":"AutosGallery";
    const relatedEntityId=video&&selectedVehicleId?selectedVehicleId:categories[tab];
    const prepared=await fetch("/api/attachments?business=autos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"prepare",fileName:file.name,contentType:file.type,sizeBytes:file.size,relatedEntityType,relatedEntityId,filmTitle:video&&!selectedVehicleId?filmTitle.trim():""})});
    const p=await prepared.json();if(!prepared.ok)throw new Error(p.error||"Could not prepare upload.");
    const put=await fetch(p.uploadUrl,{method:"PUT",headers:p.headers,body:file});if(!put.ok)throw new Error("Upload failed for "+file.name+".");
    const done=await fetch("/api/attachments?business=autos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"complete",storageKey:p.storageKey,fileName:file.name,contentType:file.type,sizeBytes:file.size,category:p.category,relatedEntityType,relatedEntityId,filmTitle:video&&!selectedVehicleId?filmTitle.trim():""})});
    const result=await done.json();if(!done.ok)throw new Error(result.error||"Could not save "+file.name+".");
   }
   await load();setNotice(tab==="films"?"Videos uploaded to Auto Film Collection.":"Photos uploaded to "+names[tab]+".");
  }catch(e){setError(e instanceof Error?e.message:"Upload could not be completed.");}
  finally{setBusy(false);}
 }
 async function saveFilmTitle(id:string){const title=(titleEdits[id]||"").trim();if(!title){setError("Enter a title for this standalone video.");return;}try{const r=await fetch("/api/attachments?business=autos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"updateFilmTitle",id,filmTitle:title})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not save video title.");await load();setNotice("Standalone video title saved.");}catch(e){setError(e instanceof Error?e.message:"Could not save video title.");}}
 async function remove(id:string){if(!confirm("Delete this gallery file?"))return;try{const r=await fetch("/api/attachments?business=autos&id="+encodeURIComponent(id),{method:"DELETE"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not delete file.");await load();}catch(e){setError(e instanceof Error?e.message:"Could not delete file.");}}
 const video=tab==="films",accept=video?"video/mp4,video/quicktime,video/webm":"image/jpeg,image/png,image/webp,image/avif";
 return <section style={{...styles.card,marginTop:16}}>
  <h3 style={{margin:"0 0 6px",fontSize:19}}>{video?"Upload videos directly":"Upload photos directly"}</h3>
  <p style={{margin:"0 0 14px",color:"#666",fontSize:13,lineHeight:1.55}}>{video?"Choose multiple vehicle videos. They are added directly to the public Auto Film Collection.":"Choose multiple photos. They are added directly to this public gallery."} You do not need to create a vehicle listing first.</p>
  {video&&<div style={{margin:"0 0 14px",maxWidth:520}}><label htmlFor="autos-film-vehicle" style={{display:"block",fontSize:13,fontWeight:700,marginBottom:6}}>Link video to a vehicle (optional)</label><select id="autos-film-vehicle" value={selectedVehicleId} onChange={e=>setSelectedVehicleId(e.target.value)} disabled={busy} style={{width:"100%",padding:"11px 12px",border:"1px solid #d5d5d0",borderRadius:8,background:"#fff",fontSize:14}}><option value="">Standalone video — no vehicle linked</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.make} {v.model} ({v.model_year})</option>)}</select><p style={{fontSize:11,color:"#777",margin:"6px 0 0"}}>Choose a vehicle already in your inventory. Its brand alone will appear as the public video title. Leave this blank for a standalone video and enter its title below.</p>{!selectedVehicleId&&<div style={{marginTop:12}}><label htmlFor="autos-film-title" style={{display:"block",fontSize:13,fontWeight:700,marginBottom:6}}>Standalone video title</label><input id="autos-film-title" type="text" value={filmTitle} onChange={e=>setFilmTitle(e.target.value)} maxLength={120} placeholder="e.g. Luxury SUV Collection" disabled={busy} style={{width:"100%",padding:"11px 12px",border:"1px solid #d5d5d0",borderRadius:8,fontSize:14}}/><p style={{fontSize:11,color:"#777",margin:"6px 0 0"}}>Required when no vehicle is linked. This is the title customers will see.</p></div>}</div>}
  <label style={{...styles.button,display:"inline-flex",alignItems:"center",gap:8,cursor:busy?"wait":"pointer",opacity:busy?.65:1}}>
   {busy?"Uploading…":video?"＋ Select videos":"＋ Select photos"}
   <input type="file" accept={accept} multiple disabled={busy} onChange={e=>{void upload(e.target.files);e.currentTarget.value="";}} style={{display:"none"}}/>
  </label>
  <p style={{fontSize:11,color:"#777",lineHeight:1.5,marginTop:12}}>{video?"MP4, MOV or WebM, up to 200 MB each.":"JPEG, PNG, WebP or AVIF, up to 15 MB each."} Ownership documents are not accepted.</p>
  {error&&<p role="alert" style={{color:"#922",background:"#fff1ef",padding:10,borderRadius:8}}>{error}</p>}
  {notice&&<p role="status" style={{color:"#176b37",background:"#edf8f0",padding:10,borderRadius:8}}>{notice}</p>}
  <h4 style={{margin:"20px 0 10px"}}>{names[tab]} media ({items.length})</h4>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(145px,1fr))",gap:10}}>
   {items.map(x=><article key={x.id} style={{border:"1px solid #e7e7e2",borderRadius:9,overflow:"hidden",minWidth:0}}>
    {x.downloadUrl&&video?<video src={x.downloadUrl} controls preload="metadata" style={{width:"100%",height:120,objectFit:"cover",display:"block"}}/>:x.downloadUrl?<img src={x.downloadUrl} alt={x.fileName} style={{width:"100%",height:120,objectFit:"cover",display:"block"}}/>:<div style={{height:120,display:"grid",placeItems:"center",background:"#f4f4f1"}}>Preview unavailable</div>}
    <div style={{padding:8}}><span style={{display:"block",fontSize:11,overflowWrap:"anywhere"}}>{x.fileName}</span>{video&&x.relatedEntityType==="AutosGallery"&&<div style={{marginTop:8}}><label style={{display:"block",fontSize:10,fontWeight:700,marginBottom:4}}>PUBLIC VIDEO TITLE</label><input value={titleEdits[x.id]??x.filmTitle??""} onChange={e=>setTitleEdits(old=>({...old,[x.id]:e.target.value}))} maxLength={120} placeholder="Enter video title" style={{width:"100%",padding:7,border:"1px solid #ddd",borderRadius:6,fontSize:12}}/><button type="button" onClick={()=>void saveFilmTitle(x.id)} style={{marginTop:6,border:0,borderRadius:6,background:"#171717",color:"#fff",padding:"7px 10px",fontSize:11,cursor:"pointer"}}>Save title</button></div>}<button type="button" onClick={()=>void remove(x.id)} style={{marginTop:8,border:0,background:"none",color:"#a22",padding:0,fontSize:11,cursor:"pointer"}}>Delete</button></div>
   </article>)}
  </div>
  {!items.length&&!error&&<p style={{color:"#777",fontSize:13}}>No media uploaded to this gallery yet.</p>}
 </section>;
}
