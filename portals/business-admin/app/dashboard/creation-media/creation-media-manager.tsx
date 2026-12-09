"use client";

import { useEffect,useState } from "react";

const services=[
 {id:"interior-design",name:"Interior Design"},
 {id:"interior-decoration",name:"Interior Decoration"},
 {id:"space-planning",name:"Space Planning"},
 {id:"renovation",name:"Renovation"},
 {id:"3d-visualisation",name:"3D Visualisation"},
];
type Media={id:string;fileName:string;contentType:string;category:string;isPublic:boolean;downloadUrl?:string};
type Project={id:string;title:string;serviceId:string;description:string|null;location:string|null;customerEmail?:string|null;isPublic:boolean;media:Media[]};

export default function CreationMediaManager(){
 const [projects,setProjects]=useState<Project[]>([]);
 const [title,setTitle]=useState("");
 const [serviceId,setServiceId]=useState(services[0].id);
 const [description,setDescription]=useState("");
 const [location,setLocation]=useState("");
 const [customerEmail,setCustomerEmail]=useState("");
 const [busy,setBusy]=useState<string|null>(null);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [expanded,setExpanded]=useState<string|null>(null);

 async function refresh(){
  const response=await fetch("/api/creation-projects",{cache:"no-store"});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||"Unable to load projects.");
  const hydrated=await Promise.all((result.projects||[]).map(async(project:Project)=>{
   const media=await Promise.all((project.media||[]).map(async(file)=>{
    const response=await fetch("/api/attachments?business=creation&id="+encodeURIComponent(file.id),{cache:"no-store"});
    const data=await response.json();
    return {...file,downloadUrl:response.ok?data.attachment?.downloadUrl:undefined};
   }));
   return {...project,media};
  }));
  setProjects(hydrated);
 }

 useEffect(()=>{refresh().catch(e=>setError(e instanceof Error?e.message:"Unable to load projects."));},[]);

 async function createProject(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy("create");setError("");setMessage("");
  try{
   const response=await fetch("/api/creation-projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,serviceId,description,location,customerEmail})});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to create project.");
   setTitle("");setDescription("");setLocation("");setCustomerEmail("");setExpanded(result.project.id);
   await refresh();setMessage("Project created. You can now add its photos and videos.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to create project.");}
  finally{setBusy(null);}
 }

 async function upload(project:Project,selected:FileList|null){
  if(!selected?.length)return;setBusy(project.id);setError("");setMessage("");
  try{
   for(const file of Array.from(selected)){
    const payload={fileName:file.name,contentType:file.type,sizeBytes:file.size,relatedEntityType:"CreationProject",relatedEntityId:project.id};
    const prep=await fetch("/api/attachments?business=creation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,action:"prepare"})});
    const signed=await prep.json();if(!prep.ok)throw new Error(signed.error||"Unable to prepare upload.");
    const put=await fetch(signed.uploadUrl,{method:"PUT",headers:signed.headers,body:file});if(!put.ok)throw new Error("Upload failed for "+file.name+".");
    const complete=await fetch("/api/attachments?business=creation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,action:"complete",storageKey:signed.storageKey,category:signed.category})});
    const saved=await complete.json();if(!complete.ok)throw new Error(saved.error||"The uploaded file could not be saved.");
   }
   await refresh();setMessage("Project media uploaded and saved.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to upload project media.");await refresh().catch(()=>undefined);}
  finally{setBusy(null);}
 }

 async function updateProject(project:Project,changes:Partial<Project>){
  setBusy(project.id);setError("");setMessage("");
  try{
   const response=await fetch("/api/creation-projects",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:project.id,...changes})});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to update project.");
   await refresh();setMessage(changes.isPublic===true?"Project published on the customer website.":changes.isPublic===false?"Project hidden from the customer website.":"Project updated.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to update project.");}
  finally{setBusy(null);}
 }

 async function publishMedia(project:Project,file:Media){
  setBusy(project.id);setError("");
  try{
   const response=await fetch("/api/attachments?business=creation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"publish",id:file.id,isPublic:!file.isPublic})});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to update media visibility.");
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Unable to update media visibility.");}
  finally{setBusy(null);}
 }

 async function remove(project:Project,file:Media){
  if(!window.confirm("Delete "+file.fileName+" from this project?"))return;
  setBusy(project.id);setError("");
  try{
   const response=await fetch("/api/attachments?business=creation&id="+encodeURIComponent(file.id),{method:"DELETE"});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to delete file.");
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Unable to delete file.");}
  finally{setBusy(null);}
 }

 return <div style={{display:"grid",gap:22}}>
  <section style={{border:"1px solid #e4e4df",borderRadius:14,padding:18,background:"#fff",display:"grid",gap:12}}>
   <h2 style={{margin:0,fontSize:19}}>Create a project</h2>
   <p style={{margin:0,color:"#666",lineHeight:1.5}}>Create a named project first, then add all of its photos and videos to the same project gallery.</p>
   <form onSubmit={createProject} style={{display:"grid",gap:10}}>
    <label style={{display:"grid",gap:5,fontSize:13,fontWeight:600}}>Project title<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Contemporary Family Residence" style={{padding:11,border:"1px solid #ccc",borderRadius:8}}/></label>
    <label style={{display:"grid",gap:5,fontSize:13,fontWeight:600}}>Service category<select value={serviceId} onChange={e=>setServiceId(e.target.value)} style={{padding:11,border:"1px solid #ccc",borderRadius:8,background:"#fff"}}>{services.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label style={{display:"grid",gap:5,fontSize:13,fontWeight:600}}>Project location (optional)<input value={location} onChange={e=>setLocation(e.target.value)} placeholder="e.g. Asaba, Delta State" style={{padding:11,border:"1px solid #ccc",borderRadius:8}}/></label>
    <label style={{display:"grid",gap:5,fontSize:13,fontWeight:600}}>Customer email (optional — for project updates)<input type="email" maxLength={254} value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="Customer email address" style={{padding:11,border:"1px solid #ccc",borderRadius:8}}/></label>
    <label style={{display:"grid",gap:5,fontSize:13,fontWeight:600}}>Short project description (optional)<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} placeholder="Briefly describe the project…" style={{padding:11,border:"1px solid #ccc",borderRadius:8}}/></label>
    <button disabled={busy==="create"} type="submit" style={{justifySelf:"start",padding:"11px 16px",border:0,borderRadius:8,background:"#17130e",color:"#fff",fontWeight:650}}>{busy==="create"?"Creating…":"Create project"}</button>
   </form>
  </section>
  {error&&<p role="alert" style={{margin:0,color:"#a32121"}}>{error}</p>}
  {message&&<p role="status" style={{margin:0,color:"#176b3a"}}>{message}</p>}
  <section style={{display:"grid",gap:12}}>
   <div><h2 style={{margin:"0 0 5px",fontSize:19}}>Your projects</h2><p style={{margin:0,color:"#666",lineHeight:1.5}}>Each project has its own collection. Upload multiple images and videos, then publish the project when you want it shown on the customer website. No separate approver is required.</p></div>
   {!projects.length&&<p style={{color:"#777"}}>No projects created yet.</p>}
   {projects.map(project=>{
    const open=expanded===project.id;
    const service=services.find(s=>s.id===project.serviceId)?.name||project.serviceId;
    return <article key={project.id} style={{border:"1px solid #e4e4df",borderRadius:14,padding:16,background:"#fff",display:"grid",gap:12}}>
     <div style={{display:"flex",justifyContent:"space-between",alignItems:"start",gap:12}}>
      <div><strong style={{fontSize:17}}>{project.title}</strong><div style={{fontSize:12,color:"#777",marginTop:5}}>{service}{project.location?" · "+project.location:""} · {project.media.length} files</div></div>
      <span style={{fontSize:11,color:project.isPublic?"#176b3a":"#777"}}>{project.isPublic?"Published":"Admin only"}</span>
     </div>
     {project.description&&<p style={{margin:0,color:"#666",fontSize:13,lineHeight:1.5}}>{project.description}</p>}
     <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
      <button type="button" onClick={()=>setExpanded(open?null:project.id)} style={{padding:"9px 12px",border:"1px solid #ccc",borderRadius:8,background:"#f8f8f6"}}>{open?"Close project media":"Manage project media"}</button>
      <button type="button" disabled={busy===project.id||project.media.length===0} onClick={()=>updateProject(project,{isPublic:!project.isPublic})} style={{padding:"9px 12px",border:"1px solid #ccc",borderRadius:8,background:project.isPublic?"#fff6eb":"#f1f8f2",color:project.isPublic?"#8a4b00":"#176b3a"}}>{project.isPublic?"Unpublish project":"Publish project"}</button>
     </div>
     {open&&<div style={{display:"grid",gap:10,borderTop:"1px solid #eee",paddingTop:12}}>
      <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Add photos & videos<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm" disabled={busy===project.id} onChange={e=>{upload(project,e.target.files);e.currentTarget.value="";}}/><span style={{fontWeight:400,color:"#666"}}>Images up to 15 MB and videos up to 200 MB each. Multiple files can be selected.</span></label>
      {busy===project.id&&<span style={{fontSize:12,color:"#666"}}>Saving… keep this page open.</span>}
      {project.media.length>0?<div style={{display:"flex",gap:12,flexWrap:"wrap"}}>{project.media.map(file=><div key={file.id} style={{width:128,display:"grid",gap:5}}>
       {file.contentType.startsWith("image/")&&file.downloadUrl?<img src={file.downloadUrl} alt={file.fileName} style={{width:124,height:94,objectFit:"cover",borderRadius:7,border:"1px solid #ddd"}}/>:<div style={{width:124,height:94,display:"grid",placeItems:"center",background:"#f1f1ed",borderRadius:7}}>VIDEO</div>}
       <span style={{fontSize:11,overflowWrap:"anywhere"}}>{file.fileName}</span>
       <span style={{fontSize:11,color:file.isPublic?"#176b3a":"#777"}}>{file.isPublic?"Visible on website":"Admin only"}</span>
       <button type="button" onClick={()=>publishMedia(project,file)} disabled={busy===project.id} style={{fontSize:11,color:"#176b3a"}}>{file.isPublic?"Hide file":"Show file on website"}</button>
       <button type="button" onClick={()=>remove(project,file)} disabled={busy===project.id} style={{fontSize:11,color:"#a32121"}}>Delete file</button>
      </div>)}</div>:<p style={{margin:0,color:"#777",fontSize:12}}>No media added to this project yet.</p>}
     </div>}
    </article>;
   })}
  </section>
 </div>;
}
