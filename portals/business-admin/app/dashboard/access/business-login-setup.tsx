"use client";
import { useEffect, useState } from "react";

type BusinessLogin = { businessId:string; slug:string; name:string; email:string|null; loginName:string|null; role:string|null };
const field:React.CSSProperties={width:"100%",boxSizing:"border-box",padding:12,border:"1px solid #ccc",borderRadius:8,fontSize:16};
export default function BusinessLoginSetup(){
 const [rows,setRows]=useState<BusinessLogin[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [businessSlug,setBusinessSlug]=useState("creation");
 const [email,setEmail]=useState("");
 const [name,setName]=useState("");
 const [password,setPassword]=useState("");
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 async function load(){
  setLoading(true);
  try{const r=await fetch("/api/group/business-logins",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load login assignments.");setRows(d.businesses||[]);}
  catch(e){setError(e instanceof Error?e.message:"Unable to load login assignments.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setSaving(true);setError("");setMessage("");
  try{
   const r=await fetch("/api/group/business-logins",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({businessSlug,email,name,password})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to set up this login.");
   setMessage(d.business+" login has been assigned to "+d.email+". The password is not displayed or stored in this business database.");
   setEmail("");setName("");setPassword("");await load();
  }catch(e){setError(e instanceof Error?e.message:"Unable to set up this login.");}
  finally{setSaving(false);}
 }
 return <main style={{maxWidth:920,margin:"0 auto",padding:"28px 18px 64px"}}>
  <a href="/dashboard" style={{color:"#555",fontSize:14}}>← Group overview</a>
  <p style={{color:"#777",letterSpacing:1.5,fontSize:11,fontWeight:700,margin:"24px 0 8px"}}>GROUP OWNER · PRIVATE ACCESS</p>
  <h1 style={{fontSize:28,margin:"0 0 8px"}}>Business login setup</h1>
  <p style={{color:"#666",lineHeight:1.6}}>Create or assign one dedicated login to each business. The Group Owner login remains separate and can access all five workspaces.</p>
  <div style={{background:"#f6f6f3",border:"1px solid #e5e5df",borderRadius:10,padding:14,lineHeight:1.6,fontSize:13,margin:"18px 0"}}>
   <strong>Password safety:</strong> Set a new password here only when creating a new login. Use at least 12 characters. If the email already has a Neon Auth account, leave the password blank and the account will be linked. Passwords are sent directly to the authentication provider and are never returned to this page.
  </div>
  {error&&<p role="alert" style={{color:"#a1261d"}}>{error}</p>}
  {message&&<p role="status" style={{color:"#176b43"}}>{message}</p>}
  <form onSubmit={submit} style={{border:"1px solid #e5e5df",borderRadius:12,padding:18,display:"grid",gap:13,background:"#fff"}}>
   <h2 style={{fontSize:18,margin:0}}>Set up a business login</h2>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Business
    <select value={businessSlug} onChange={e=>setBusinessSlug(e.target.value)} style={field}>
     <option value="creation">You &amp; I Creation</option><option value="management">You &amp; I Management</option><option value="sweep-feet">Sweep Feet Cleaning Services</option><option value="autos">You &amp; I Autos</option><option value="structural">Structural</option>
    </select>
   </label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Account holder / business login name<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} style={field} placeholder="Business name or authorised login name"/></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Dedicated login email<input required type="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} style={field} placeholder="business@example.com"/></label>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Initial password (new accounts only)<input type="password" minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} style={field} placeholder="At least 12 characters"/></label>
   <button disabled={saving} style={{background:"#171717",color:"#fff",border:0,borderRadius:8,padding:13,fontWeight:700,fontSize:14}}>{saving?"Setting up login…":"Create / assign business login"}</button>
  </form>
  <section style={{marginTop:26}}>
   <h2 style={{fontSize:19}}>Current business login assignments</h2>
   {loading?<p>Loading assignments…</p>:<div style={{display:"grid",gap:9}}>
    {rows.map((row,i)=><article key={row.businessId||row.slug||i} style={{border:"1px solid #e5e5df",borderRadius:10,padding:14,background:"#fff"}}>
     <strong>{row.name}</strong>
     <p style={{margin:"6px 0 0",fontSize:13,color:row.email?"#333":"#9b5b13"}}>{row.email||"Login not set up yet"}</p>
     {row.email&&<span style={{fontSize:11,color:"#777"}}>{row.role||"Assigned"}</span>}
    </article>)}
   </div>}
  </section>
 </main>;
}
