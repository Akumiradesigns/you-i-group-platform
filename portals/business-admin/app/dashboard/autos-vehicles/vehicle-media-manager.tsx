"use client";
import {useEffect,useState} from "react";
type Attachment={id:string;fileName:string;contentType:string;sizeBytes:string;category:string;createdAt:string;downloadUrl?:string};
type Mode="all"|"image"|"video";
const panel:React.CSSProperties={background:"#fff",border:"1px solid #e5e5e0",borderRadius:12,padding:16,marginTop:14};
const action:React.CSSProperties={background:"#171717",color:"#fff",border:0,borderRadius:8,padding:"9px 12px",fontWeight:700,cursor:"pointer"};
const prettySize=(n:number)=>n>=1024*1024?(n/1024/1024).toFixed(1)+" MB":(n/1024).toFixed(0)+" KB";
export default function VehicleMediaManager({vehicleId,vehicleLabel,onClose,mode="all"}:{vehicleId:string;vehicleLabel:string;onClose:()=>void;mode?:Mode}){
 const [items,setItems]=useState<Attachment[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  const q="?business=autos&relatedEntityType=Vehicle&relatedEntityId="+encodeURIComponent(vehicleId);
  const r=await fetch("/api/attachments"+q,{cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load vehicle media.");
  const selected=(d.attachments||[]).filter((x:Attachment)=>mode==="all"||(mode==="image"?x.contentType.startsWith("image/"):x.contentType.startsWith("video/")));
  const signed=await Promise.all(selected.map(async(x:Attachment)=>{const u=await fetch("/api/attachments?business=autos&id="+encodeURIComponent(x.id),{cache:"no-store"});const j=await u.json();return u.ok?{...x,downloadUrl:j.attachment?.downloadUrl}:x;}));
  setItems(signed);
 }
 useEffect(()=>{load().catch(e=>setError(e instanceof Error?e.message:"Could not load vehicle media."));},[vehicleId,mode]);
 async function upload(files:FileList|null){
  if(!files?.length)return;setBusy(true);setError("");setNotice("");
  try{
   for(const file of Array.from(files)){
    if(mode==="image"&&!file.type.startsWith("image/"))throw new Error("This gallery accepts photos only.");
    if(mode==="video"&&!file.type.startsWith("video/"))throw new Error("Auto Film Collection accepts videos only.");
    const prepared=await fetch("/api/attachments?business=autos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"prepare",fileName:file.name,contentType:file.type,sizeBytes:file.size,relatedEntityType:"Vehicle",relatedEntityId:vehicleId})});
    const p=await prepared.json();if(!prepared.ok)throw new Error(p.error||"Could not prepare upload.");
    const put=await fetch(p.uploadUrl,{method:"PUT",headers:p.headers,body:file});if(!put.ok)throw new Error("Upload failed for "+file.name+".");
    const complete=await fetch("/api/attachments?business=autos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"complete",storageKey:p.storageKey,fileName:file.name,contentType:file.type,sizeBytes:file.size,category:p.category,relatedEntityType:"Vehicle",relatedEntityId:vehicleId})});
    const done=await complete.json();if(!complete.ok)throw new Error(done.error||"Could not finish upload.");
   }
   await load();setNotice(mode==="video"?"Vehicle film uploaded and published to Auto Film Collection.":"Vehicle photos uploaded and published to the vehicle gallery and Full Car Collection.");
  }catch(e){setError(e instanceof Error?e.message:"Upload could not be completed.");}
  finally{setBusy(false);}
 }
 const accept=mode==="image"?"image/jpeg,image/png,image/webp,image/avif":mode==="video"?"video/mp4,video/quicktime,video/webm":"image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm";
 const title=mode==="video"?"Auto Film Collection":mode==="image"?"Vehicle photo gallery":"Vehicle photos & videos";
 return <section style={panel}>
  <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}>
   <div><h3 style={{margin:"0 0 4px"}}>{title}</h3><p style={{margin:0,color:"#777",fontSize:12}}>{vehicleLabel} · {mode==="video"?"Videos only; public immediately after upload.":"Photos only; public immediately after upload."}</p></div>
   <button type="button" onClick={onClose} style={{...action,background:"#eee",color:"#222"}}>Close</button>
  </div>
  {error&&<p role="alert" style={{background:"#fff1ef",color:"#922",padding:10,borderRadius:8}}>{error}</p>}
  {notice&&<p role="status" style={{background:"#edf8f0",color:"#176b37",padding:10,borderRadius:8}}>{notice}</p>}
  <label style={{display:"inline-flex",alignItems:"center",gap:8,marginTop:14,background:"#171717",color:"#fff",padding:"10px 13px",borderRadius:8,fontWeight:700,fontSize:13,cursor:busy?"wait":"pointer",opacity:busy?.6:1}}>
   {busy?"Uploading…":mode==="video"?"＋ Upload videos":"＋ Upload photos"}
   <input type="file" accept={accept} multiple disabled={busy} onChange={e=>{void upload(e.target.files);e.currentTarget.value="";}} style={{display:"none"}}/>
  </label>
  <p style={{fontSize:12,color:"#777",lineHeight:1.5}}>{mode==="video"?"MP4, MOV and WebM videos up to 200 MB each.":"JPEG, PNG, WebP and AVIF photos up to 15 MB each."} Ownership documents are not accepted here and remain restricted to the Group Owner.</p>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(170px,1fr))",gap:12,marginTop:14}}>
   {items.map(item=><article key={item.id} style={{border:"1px solid #e7e7e2",borderRadius:9,overflow:"hidden"}}>
    {item.downloadUrl&&item.contentType.startsWith("image/")?<img src={item.downloadUrl} alt={item.fileName} style={{width:"100%",height:140,objectFit:"cover",display:"block"}}/>:item.downloadUrl&&item.contentType.startsWith("video/")?<video src={item.downloadUrl} controls preload="metadata" style={{width:"100%",height:140,objectFit:"cover",display:"block"}}/>:<div style={{height:140,display:"grid",placeItems:"center",background:"#f4f4f1",color:"#777"}}>Media preview unavailable</div>}
    <div style={{padding:9}}><strong style={{display:"block",fontSize:12,overflowWrap:"anywhere"}}>{item.fileName}</strong><span style={{fontSize:11,color:"#777"}}>{prettySize(Number(item.sizeBytes))} · {item.category}</span></div>
   </article>)}
  </div>
  {!items.length&&<p style={{fontSize:13,color:"#777",marginTop:12}}>No {mode==="video"?"films":"photos"} have been uploaded for this vehicle yet.</p>}
 </section>;
}