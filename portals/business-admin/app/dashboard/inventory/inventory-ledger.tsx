"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type Business={id:string;slug:string;name:string;role:string};
type Product={id:string;sku:string;name:string;stock:number;isActive:boolean};
type Variant={id:string;productId:string;sku:string;size?:string|null;color?:string|null;stock:number};
type Movement={id:string;productId:string;productVariantId?:string|null;movementType:string;quantityDelta:number;reference?:string|null;serviceRequestReference?:string|null;notes?:string|null;occurredAt:string;productName:string;productSku:string;variantSku?:string|null;variantSize?:string|null;variantColor?:string|null};
const types=[
 ["OPENING_BALANCE","Opening balance"],["RESTOCK","Restock / new stock received"],["SALE","Sale"],["ADJUSTMENT_INCREASE","Stock correction (increase)"],["ADJUSTMENT_DECREASE","Stock correction (decrease)"],["DAMAGE","Damaged stock"],["RETURN","Customer return"],["MISSING","Missing / lost stock"],["JOB_USAGE","Used on a job"],["TRANSFER_IN","Transfer in"],["TRANSFER_OUT","Transfer out"]
];
const input={width:"100%",boxSizing:"border-box" as const,padding:12,border:"1px solid #d8d8d2",borderRadius:8,fontSize:14,background:"#fff"};
const dateText=(v:string)=>new Date(v).toLocaleString("en-NG");
export default function InventoryLedger({business}:{business:Business}){
 const [products,setProducts]=useState<Product[]>([]),[variants,setVariants]=useState<Variant[]>([]),[movements,setMovements]=useState<Movement[]>([]);
 const [productId,setProductId]=useState(""),[variantId,setVariantId]=useState(""),[movementType,setMovementType]=useState("RESTOCK"),[quantity,setQuantity]=useState(""),[reference,setReference]=useState(""),[notes,setNotes]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const url="/api/inventory?business="+encodeURIComponent(business.slug);
 async function load(){const response=await fetch(url,{cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to load inventory.");setProducts(data.products||[]);setVariants(data.variants||[]);setMovements(data.movements||[]);if(!productId&&data.products?.length)setProductId(data.products[0].id);}
 useEffect(()=>{load().catch(e=>setError(e.message));},[url]);
 const selectedVariants=useMemo(()=>variants.filter(v=>v.productId===productId),[variants,productId]);
 const selectedProduct=products.find(p=>p.id===productId);
 async function save(e:FormEvent){e.preventDefault();setBusy(true);setError("");setNotice("");try{const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId,productVariantId:variantId||null,movementType,quantity,reference,notes})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to record stock movement.");setQuantity("");setReference("");setNotes("");setNotice("Stock movement recorded and current stock updated.");await load();}catch(e){setError(e instanceof Error?e.message:"Unable to save stock movement.");}finally{setBusy(false);}}
 const canEdit=business.role!=="STAFF";
 return <main style={{maxWidth:1120,margin:"0 auto",padding:"26px 18px 60px"}}>
 <a href={"/dashboard?business="+encodeURIComponent(business.slug)} style={{color:"#555"}}>← {business.name}</a>
 <h1 style={{fontSize:28,marginBottom:6}}>Inventory & stock control</h1>
 <p style={{color:"#666",lineHeight:1.55,marginTop:0}}>Track stock received, sales, returns, damaged items, missing items and stock used on jobs. Every movement is recorded in the business history.</p>
 <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,margin:"20px 0"}}>
 <div style={{padding:16,border:"1px solid #e5e5df",borderRadius:10,background:"#fff"}}><span style={{fontSize:12,color:"#777"}}>Active products</span><strong style={{display:"block",fontSize:25,marginTop:6}}>{products.length}</strong></div>
 <div style={{padding:16,border:"1px solid #e5e5df",borderRadius:10,background:"#fff"}}><span style={{fontSize:12,color:"#777"}}>Recorded movements</span><strong style={{display:"block",fontSize:25,marginTop:6}}>{movements.length}</strong></div>
 <div style={{padding:16,border:"1px solid #e5e5df",borderRadius:10,background:"#fff"}}><span style={{fontSize:12,color:"#777"}}>Selected product stock</span><strong style={{display:"block",fontSize:25,marginTop:6}}>{selectedProduct?.stock??"—"}</strong></div>
 </section>
 {error&&<p role="alert" style={{padding:12,background:"#fff0ef",color:"#9a2922",borderRadius:8}}>{error}</p>}{notice&&<p role="status" style={{padding:12,background:"#edf7ef",color:"#236b38",borderRadius:8}}>{notice}</p>}
 <form onSubmit={save} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12,padding:18,border:"1px solid #e5e5df",borderRadius:12,background:"#fff"}}>
 <h2 style={{gridColumn:"1/-1",fontSize:19,margin:0}}>Record a stock movement</h2>
 <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Product<select required style={input} value={productId} onChange={e=>{setProductId(e.target.value);setVariantId("");}}><option value="">Choose product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} · {p.sku} · stock {p.stock}</option>)}</select></label>
 {selectedVariants.length>0&&<label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Size / variant<select style={input} value={variantId} onChange={e=>setVariantId(e.target.value)}><option value="">Whole product stock</option>{selectedVariants.map(v=><option key={v.id} value={v.id}>{[v.size,v.color,v.sku].filter(Boolean).join(" · ")} · stock {v.stock}</option>)}</select></label>}
 <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Movement type<select style={input} value={movementType} onChange={e=>setMovementType(e.target.value)}>{types.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Quantity<input required type="number" min="1" step="1" style={input} value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Enter units"/></label>
 <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650}}>Reference {movementType==="JOB_USAGE"?"(service request required)":"(optional)"}<input required={movementType==="JOB_USAGE"} style={input} value={reference} onChange={e=>setReference(e.target.value)} placeholder={movementType==="JOB_USAGE"?"Enter the service request reference":"Invoice, receipt or job number"}/></label>
 <label style={{display:"grid",gap:6,fontSize:13,fontWeight:650,gridColumn:"1/-1"}}>Notes<textarea rows={2} style={input} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Supplier, reason for adjustment, job details…"/></label>
 <button disabled={!canEdit||busy||!products.length} style={{gridColumn:"1/-1",padding:13,border:0,borderRadius:8,background:"#20251f",color:"#fff",fontWeight:700,opacity:(!canEdit||busy||!products.length)?0.55:1}}>{!canEdit?"Stock changes are read-only":busy?"Saving movement…":"Save stock movement"}</button>
 </form>
 <h2 style={{marginTop:28}}>Current product stock</h2>
 <div style={{overflowX:"auto",border:"1px solid #e5e5df",borderRadius:10,background:"#fff"}}><table style={{width:"100%",minWidth:540,borderCollapse:"collapse"}}><thead><tr>{["Product","SKU","Current stock","Variants"].map(v=><th key={v} style={{padding:12,textAlign:"left",borderBottom:"1px solid #ddd"}}>{v}</th>)}</tr></thead><tbody>{products.map(p=><tr key={p.id}><td style={{padding:12,borderBottom:"1px solid #eee"}}>{p.name}</td><td style={{padding:12,borderBottom:"1px solid #eee"}}>{p.sku}</td><td style={{padding:12,borderBottom:"1px solid #eee",fontWeight:700}}>{p.stock}</td><td style={{padding:12,borderBottom:"1px solid #eee"}}>{variants.filter(v=>v.productId===p.id).length}</td></tr>)}{!products.length&&<tr><td colSpan={4} style={{padding:14,color:"#777"}}>No active products found in this business.</td></tr>}</tbody></table></div>
 <h2 style={{marginTop:28}}>Stock movement history</h2>
 <div style={{display:"grid",gap:9}}>{movements.map(m=><article key={m.id} style={{padding:14,border:"1px solid #e5e5df",borderRadius:10,background:"#fff"}}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><strong>{m.productName}{m.variantSku?" · "+m.variantSku:""}</strong><strong style={{color:m.quantityDelta>0?"#237448":"#9a332b"}}>{m.quantityDelta>0?"+":""}{m.quantityDelta}</strong></div><p style={{fontSize:12,color:"#666",margin:"6px 0 0"}}>{m.movementType.replaceAll("_"," ")} · {dateText(m.occurredAt)} · {m.serviceRequestReference?"Job "+m.serviceRequestReference+" · ":""}{m.reference||"No reference"}</p>{m.notes&&<p style={{fontSize:13,color:"#555",margin:"7px 0 0"}}>{m.notes}</p>}</article>)}{!movements.length&&<p style={{color:"#777"}}>No stock movements have been recorded yet. New changes will appear here.</p>}</div>
 <p style={{fontSize:12,color:"#777",lineHeight:1.5,marginTop:22}}>Stock decreases that would take a quantity below zero are rejected. Existing stock is not silently backfilled into the history; record an opening balance when you are ready to establish a traceable starting point.</p>
 </main>;
}
