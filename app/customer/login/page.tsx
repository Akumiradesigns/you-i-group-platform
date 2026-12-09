"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response=await fetch("/api/customer/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const data=await response.json(); if(!response.ok) throw new Error(data.error||"Sign-in failed.");
      router.replace("/customer/account");
    } catch(e) { setError(e instanceof Error?e.message:"Sign-in failed."); } finally {setBusy(false);}
  }
  const field={width:"100%",padding:"14px 15px",border:"1px solid #d8d0c4",background:"#fff",color:"#25231f",boxSizing:"border-box" as const};
  return <main style={{minHeight:"100svh",background:"#f7f4ee",color:"#25231f",padding:"28px 20px"}}>
    <header style={{maxWidth:1080,margin:"0 auto"}}><Link href="/" style={{color:"inherit",textDecoration:"none",letterSpacing:".1em",fontWeight:700}}>YOU &amp; I GROUP</Link></header>
    <section style={{maxWidth:480,margin:"9vh auto",background:"#fffdf9",border:"1px solid #e6dfd4",padding:"clamp(24px,6vw,42px)"}}>
      <p style={{color:"#9a7845",letterSpacing:".16em",fontSize:11,fontWeight:700}}>WELCOME BACK</p><h1 style={{font:"400 clamp(36px,6vw,48px)/1.1 Georgia,serif",margin:"12px 0"}}>Sign in</h1>
      <p style={{color:"#68635b",lineHeight:1.65}}>Access your account and activity across YOU &amp; I Group.</p>
      <form onSubmit={submit} style={{display:"grid",gap:16,marginTop:26}}>
        <label style={{display:"grid",gap:7,fontSize:13}}>Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} style={field}/></label>
        <label style={{display:"grid",gap:7,fontSize:13}}>Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} style={field}/></label>
        {error&&<p role="alert" style={{color:"#a33b2d",margin:0}}>{error}</p>}
        <button disabled={busy} style={{padding:16,border:0,background:"#292720",color:"#fff"}}>{busy?"Signing in…":"Sign in"}</button>
      </form>
      <p style={{marginTop:22,color:"#68635b",fontSize:14}}>New to YOU &amp; I Group? <Link href="/customer/register" style={{color:"#8a6938"}}>Create an account</Link></p>
    </section>
  </main>;
}
