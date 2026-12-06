"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
type Variant={id:string;size:string|null;color:string|null;priceKobo:number;stock:number};
type Product={id:string;name:string;sku:string;description:string;category:string;isActive:boolean;priceKobo:number;stock:number;variants:Variant[];images:{id:string;fileName:string;contentType:string}[];videos:{id:string;fileName:string;contentType:string}[]};
const input:React.CSSProperties={width:"100%",padding:11,border:"1px solid #d8d8d3",borderRadius:8,fontSize:14,boxSizing:"border-box",background:"#fff"};
export default function CreationProductsManager({products,categories}:{products:Product[];categories:string[]}){
 const router=useRouter(),[editing,setEditing]=useState<string|null>(null),[editDraft,setEditDraft]=useState<any>(null),[editBusy,setEditBusy]=useState(false),[name,setName]=useState(""),[description,setDescription]=useState(""),[sku,setSku]=useState(""),[category,setCategory]=useState(""),[createActive,setCreateActive]=useState(true),[variants,setVariants]=useState([{size:"",color:"",price:"",stock:"0"}]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState(""),[drafts,setDrafts]=useState<Record<string,Record<string,string>>>({}),[saving,setSaving]=useState<string|null>(null),[status,setStatus]=useState<Record<string,string>>({}),[deleting,setDeleting]=useState<string|null>(null);
 function update(i:number,key:"size"|"color"|"price"|"stock",value:string){setVariants(v=>v.map((x,n)=>n===i?{...x,[key]:value}:x));}
 async function create(e:React.FormEvent){
 e.preventDefault();setError("");setMessage("");
 if(!name.trim()||!description.trim()||!sku.trim()||!category){setError("Complete the product name, description, SKU and category before saving.");return;}
 if(!variants.length){setError("Add at least one price and stock option.");return;}
 const normalized=variants.map(v=>({...v,price:Number(v.price),stock:Number(v.stock)}));
 if(normalized.some(v=>!Number.isFinite(v.price)||v.price<=0)){setError("Enter a valid price greater than zero for every option.");return;}
 if(normalized.some(v=>!Number.isSafeInteger(v.stock)||v.stock<0)){setError("Enter a whole-number stock quantity of zero or more for every option.");return;}
 setBusy(true);
 try{
 const response=await fetch("/api/creation/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:name.trim(),description:description.trim(),sku:sku.trim(),category,isActive:createActive,variants:normalized})});
 const raw=await response.text();let result:any={};
 try{result=raw?JSON.parse(raw):{};}catch{throw new Error("The server returned an unreadable response. Your product has not been confirmed as saved; check the catalogue before trying again.");}
 if(!response.ok)throw new Error(result.error||`Product save failed (HTTP ${response.status}). Please try again.`);
 setMessage("Product created successfully. You can now attach its photos or videos below.");setName("");setDescription("");setSku("");setCategory("");setCreateActive(true);setVariants([{size:"",color:"",price:"",stock:"0"}]);router.refresh();
 }catch(e){setError(e instanceof TypeError?"Could not reach the server. Check your connection and try again.":e instanceof Error?e.message:"Product creation failed. Please try again.");}finally{setBusy(false);}
 }
 async function saveStock(p:Product){setSaving(p.id);setStatus(s=>({...s,[p.id]:""}));try{
 const variantStocks=p.variants.map(v=>({id:v.id,stock:Number(drafts[p.id]?.[v.id]??v.stock)}));
 if(variantStocks.some(v=>!Number.isSafeInteger(v.stock)||v.stock<0))throw new Error("Use whole-number stock quantities of zero or more.");
 const response=await fetch("/api/creation/products/"+p.id+"/stock",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({variantStocks})});
 const result=await response.json();if(!response.ok)throw new Error(result.error||"Stock update failed.");
 setStatus(s=>({...s,[p.id]:"Stock updated."}));setDrafts(s=>{const n={...s};delete n[p.id];return n;});router.refresh();
 }catch(e){setStatus(s=>({...s,[p.id]:e instanceof Error?e.message:"Stock update failed."}));}finally{setSaving(null);}}
 async function removeProduct(p:Product){const prompt=p.isActive?`Unpublish “${p.name}” from the customer catalogue? Its order and inventory history will be retained.`:`Permanently delete the draft “${p.name}” (SKU: ${p.sku})? Its draft record and attached product media will be deleted. Existing order history, if any, is retained.`;if(!window.confirm(prompt))return;setDeleting(p.id);setStatus(s=>({...s,[p.id]:""}));try{const response=await fetch("/api/creation/products/"+p.id,{method:"DELETE"});const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not remove product.");setStatus(s=>({...s,[p.id]:result.deleted?"Draft product permanently deleted.": "Product unpublished from the customer catalogue. Historical records were retained."}));router.refresh();}catch(e){setStatus(s=>({...s,[p.id]:e instanceof Error?e.message:"Product deletion failed."}));}finally{setDeleting(null);}}
 async function beginEdit(p:Product){setEditing(p.id);setEditDraft({name:p.name,description:p.description,sku:p.sku,category:p.category, isActive:p.isActive,variants:p.variants.map(v=>({id:v.id,size:v.size||"",color:v.color||"",price:String(v.priceKobo/100),stock:String(v.stock)}))});}
 async function saveEdit(p:Product){if(!editDraft)return;setEditBusy(true);setStatus(s=>({...s,[p.id]:""}));try{const response=await fetch("/api/creation/products/"+p.id,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(editDraft)});const result=await response.json();if(!response.ok)throw new Error(result.error||"Product update failed.");setEditing(null);setEditDraft(null);setStatus(s=>({...s,[p.id]:"Product details updated."}));router.refresh();}catch(e){setStatus(s=>({...s,[p.id]:e instanceof Error?e.message:"Product update failed."}));}finally{setEditBusy(false);}}
 async function deleteMedia(p:Product,id:string,fileName:string){if(!window.confirm(`Delete "${fileName}" from this product? This cannot be undone.`))return;setStatus(s=>({...s,[p.id]:"Deleting media…"}));try{const response=await fetch("/api/attachments?business=creation&id="+encodeURIComponent(id),{method:"DELETE"});const result=await response.json();if(!response.ok)throw new Error(result.error||"Media deletion failed.");setStatus(s=>({...s,[p.id]:"Media deleted from the product."}));router.refresh();}catch(e){setStatus(s=>({...s,[p.id]:e instanceof Error?e.message:"Media deletion failed."}));}}
 async function upload(p:Product,files:FileList|null){if(!files?.length)return;setStatus(s=>({...s,[p.id]:"Uploading product photos…"}));try{
 if(files.length>10)throw new Error("Select no more than 10 images at a time.");
 for(const file of Array.from(files)){if(!file.type.startsWith("image/"))throw new Error("Only image files are accepted here.");
 const prep=await fetch("/api/attachments?business=creation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"prepare",fileName:file.name,contentType:file.type,sizeBytes:file.size,relatedEntityType:"Product",relatedEntityId:p.id})});
 const signed=await prep.json();if(!prep.ok)throw new Error(signed.error||"Private upload could not be prepared.");
 const put=await fetch(signed.uploadUrl,{method:"PUT",headers:signed.headers,body:file});if(!put.ok)throw new Error("Private media upload failed.");
 const complete=await fetch("/api/attachments?business=creation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"complete",storageKey:signed.storageKey,fileName:file.name,contentType:file.type,sizeBytes:file.size,category:signed.category,relatedEntityType:"Product",relatedEntityId:p.id})});
 const saved=await complete.json();if(!complete.ok)throw new Error(saved.error||"Media could not be registered.");
 }
 setStatus(s=>({...s,[p.id]:"Product media uploaded. Images and videos are available on the customer-facing listing for this active product."}));router.refresh();
 }catch(e){setStatus(s=>({...s,[p.id]:e instanceof Error?e.message:"Media upload failed."}));}}
 return <div style={{display:"grid",gap:22}}>
 <section style={{background:"#fff",border:"1px solid #e7e7e2",borderRadius:14,padding:20}}>
 <h2 style={{marginTop:0}}>Add a product</h2><p style={{color:"#666",fontSize:13}}>Add the product details, then attach up to 10 private product photos after saving.</p>
 <form noValidate onSubmit={create} style={{display:"grid",gap:13}}>
 <label>Product name<input required value={name} onChange={e=>setName(e.target.value)} style={input}/></label>
 <label>Description<textarea required rows={3} value={description} onChange={e=>setDescription(e.target.value)} style={input}/></label>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>
 <label>SKU / product code<input required value={sku} onChange={e=>setSku(e.target.value)} style={input}/></label>
 <label>Category<select required value={category} onChange={e=>setCategory(e.target.value)} style={input}><option value="">Select a category</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
 <label>Publication status<select value={createActive?"true":"false"} onChange={e=>setCreateActive(e.target.value==="true")} style={input}><option value="true">Active / Published — visible to customers immediately</option><option value="false">Draft / Unpublished — hidden from customers</option></select></label>
 </div>
 <h3 style={{margin:"8px 0 0"}}>Options, prices and stock</h3>
 {variants.map((v,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(125px,1fr))",gap:8,background:"#f7f7f5",padding:10,borderRadius:9}}>
 <input placeholder="Size" value={v.size} onChange={e=>update(i,"size",e.target.value)} style={input}/>
 <input placeholder="Colour" value={v.color} onChange={e=>update(i,"color",e.target.value)} style={input}/>
 <input required type="number" min="0.01" step="0.01" placeholder="Price ₦" value={v.price} onChange={e=>update(i,"price",e.target.value)} style={input}/>
 <input required type="number" min="0" step="1" placeholder="Stock" value={v.stock} onChange={e=>update(i,"stock",e.target.value)} style={input}/>
 {variants.length>1&&<button type="button" onClick={()=>setVariants(vs=>vs.filter((_,n)=>n!==i))}>Remove option</button>}
 </div>)}
 <button type="button" onClick={()=>setVariants(v=>[...v,{size:"",color:"",price:"",stock:"0"}])} style={{justifySelf:"start",padding:"9px 12px"}}>+ Add another option</button>
 {error&&<p role="alert" style={{color:"#a32121"}}>{error}</p>}{message&&<p role="status" style={{color:"#176b3a"}}>{message}</p>}
 <button disabled={busy} type="submit" style={{background:"#171717",color:"#fff",padding:13,border:0,borderRadius:8,fontWeight:700}}>{busy?"Saving…":"Create product"}</button>
 </form></section>
 <section style={{background:"#fff",border:"1px solid #e7e7e2",borderRadius:14,padding:20}}>
 <h2 style={{marginTop:0}}>Product catalogue ({products.length})</h2>
 {!products.length?<p style={{color:"#666"}}>No products have been added yet.</p>:<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:13}}>
 {products.map(p=><article key={p.id} style={{border:"1px solid #e7e7e2",borderRadius:11,padding:13,display:"grid",gap:9}}>
 <strong>{p.name}</strong><span style={{fontSize:12,color:"#666"}}>SKU: {p.sku}</span><span style={{fontSize:12,fontWeight:700,color:p.isActive?"#176b3a":"#8a5a12"}}>{p.isActive?"ACTIVE · PUBLISHED":"DRAFT · NOT VISIBLE TO CUSTOMERS"}</span><strong>From ₦{(p.priceKobo/100).toLocaleString("en-NG")}</strong><span style={{fontSize:12,color:"#666"}}>{p.variants.length} options · {p.images.length} photos · {p.videos.length} videos · {p.stock} total stock</span>
 <div style={{display:"grid",gap:6}}><strong style={{fontSize:12}}>Current product media</strong>{[...p.images,...p.videos].map(media=><div key={media.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,fontSize:12}}><a href={"/api/public/product-media/"+media.id} target="_blank" rel="noreferrer" style={{color:"#70551d",overflowWrap:"anywhere"}}>{media.contentType.startsWith("video/")?"▶ ":"▧ "}{media.fileName}</a><button type="button" onClick={()=>deleteMedia(p,media.id,media.fileName)} style={{color:"#a32121",background:"#fff",border:"1px solid #d9aaaa",borderRadius:6,padding:"5px 8px"}}>Remove</button></div>)}</div>
 <button type="button" onClick={()=>editing===p.id?(setEditing(null),setEditDraft(null)):beginEdit(p)} style={{background:"#fff",color:"#171717",padding:10,border:"1px solid #cfcfc8",borderRadius:8,fontWeight:700}}>{editing===p.id?"Close editor":"Edit product"}</button>
 {editing===p.id&&editDraft&&<div style={{display:"grid",gap:9,padding:12,background:"#f7f7f5",borderRadius:9}}><strong>Edit product details</strong>
 <label>Product name<input value={editDraft.name} onChange={e=>setEditDraft((d:any)=>({...d,name:e.target.value}))} style={input}/></label>
 <label>Description<textarea rows={3} value={editDraft.description} onChange={e=>setEditDraft((d:any)=>({...d,description:e.target.value}))} style={input}/></label>
 <label>SKU / product code<input value={editDraft.sku} onChange={e=>setEditDraft((d:any)=>({...d,sku:e.target.value}))} style={input}/></label>
 <label>Category<select value={editDraft.category} onChange={e=>setEditDraft((d:any)=>({...d,category:e.target.value}))} style={input}>{categories.map(cat=><option key={cat} value={cat}>{cat}</option>)}</select></label>
 <label>Publication status<select value={editDraft.isActive?"true":"false"} onChange={e=>setEditDraft((d:any)=>({...d,isActive:e.target.value==="true"}))} style={input}><option value="true">Active / Published — visible to customers immediately</option><option value="false">Draft / Unpublished — hidden from customers</option></select></label>
 <strong style={{fontSize:13}}>Options, prices and stock</strong>
 {editDraft.variants.map((v:any,i:number)=><div key={v.id||i} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))",gap:7}}><input placeholder="Size" value={v.size} onChange={e=>setEditDraft((d:any)=>({...d,variants:d.variants.map((x:any,n:number)=>n===i?{...x,size:e.target.value}:x)}))} style={input}/><input placeholder="Colour" value={v.color} onChange={e=>setEditDraft((d:any)=>({...d,variants:d.variants.map((x:any,n:number)=>n===i?{...x,color:e.target.value}:x)}))} style={input}/><input type="number" min="0.01" step="0.01" placeholder="Price ₦" value={v.price} onChange={e=>setEditDraft((d:any)=>({...d,variants:d.variants.map((x:any,n:number)=>n===i?{...x,price:e.target.value}:x)}))} style={input}/><input type="number" min="0" step="1" placeholder="Stock" value={v.stock} onChange={e=>setEditDraft((d:any)=>({...d,variants:d.variants.map((x:any,n:number)=>n===i?{...x,stock:e.target.value}:x)}))} style={input}/>{editDraft.variants.length>1&&<button type="button" onClick={()=>setEditDraft((d:any)=>({...d,variants:d.variants.filter((_:any,n:number)=>n!==i)}))}>Remove option</button>}</div>)}
 <button type="button" onClick={()=>setEditDraft((d:any)=>({...d,variants:[...d.variants,{size:"",color:"",price:"",stock:"0"}]}))}>+ Add option</button>
 <button type="button" disabled={editBusy} onClick={()=>saveEdit(p)} style={{background:"#171717",color:"#fff",padding:10,border:0,borderRadius:8,fontWeight:700}}>{editBusy?"Saving…":"Save product changes"}</button></div>}
 <label style={{fontSize:12,fontWeight:650}}>Add product photos or videos (up to 10)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm" multiple onChange={e=>{upload(p,e.target.files);e.currentTarget.value="";}} style={{display:"block",width:"100%",marginTop:6}}/></label>
 <button type="button" disabled={deleting===p.id} onClick={()=>removeProduct(p)} style={{background:"#fff",color:"#a32121",padding:10,border:"1px solid #d9aaaa",borderRadius:8,fontWeight:700}}>{deleting===p.id?(p.isActive?"Unpublishing…":"Deleting draft…"):(p.isActive?"Unpublish product":"Delete draft product")}</button><div style={{borderTop:"1px solid #eee",paddingTop:9,display:"grid",gap:8}}><strong style={{fontSize:13}}>Adjust stock</strong>
 {p.variants.map(v=><label key={v.id} style={{display:"grid",gridTemplateColumns:"1fr 95px",alignItems:"center",gap:8,fontSize:12}}><span>{[v.size,v.color].filter(Boolean).join(" · ")||"Standard option"}</span><input type="number" min="0" step="1" value={drafts[p.id]?.[v.id]??String(v.stock)} onChange={e=>setDrafts(s=>({...s,[p.id]:{...s[p.id],[v.id]:e.target.value}}))} style={input}/></label>)}
 <button disabled={saving===p.id||!p.variants.length} onClick={()=>saveStock(p)} style={{background:"#171717",color:"#fff",padding:10,border:0,borderRadius:8,fontWeight:700}}>{saving===p.id?"Saving…":"Save stock changes"}</button>
 {status[p.id]&&<p role="status" style={{fontSize:12,color:status[p.id].includes("failed")||status[p.id].includes("could not")?"#a32121":"#176b3a",margin:0}}>{status[p.id]}</p>}
 </div></article>)}
 </div>}</section></div>;
}
