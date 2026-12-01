"use client";
import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [sent,setSent]=useState(false);
  async function submit(e:FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const result=await authClient.requestPasswordReset({
        email:email.trim(),
        redirectTo: `${window.location.origin}/auth/reset-password`
      });
      if(result.error) throw new Error(result.error.message || "Unable to request a password reset.");
      setSent(true);
    } catch(err) { setError(err instanceof Error?err.message:"Unable to request a password reset."); }
    finally { setBusy(false); }
  }
  const field={width:"100%",boxSizing:"border-box" as const,padding:13,border:"1px solid #ddd",borderRadius:8,fontSize:15};
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:22}}><section style={{width:"100%",maxWidth:420,background:"#fff",padding:30,borderRadius:16,boxShadow:"0 12px 40px rgba(0,0,0,.06)"}}>
    <p style={{fontSize:11,letterSpacing:2,color:"#b91c1c",fontWeight:800}}>PRIVATE ADMINISTRATION</p>
    <h1 style={{fontSize:26,margin:"8px 0"}}>Reset your password</h1>
    {!sent ? <><p style={{color:"#666",lineHeight:1.5,fontSize:14}}>Enter your administrator email. If the account can receive password recovery, we'll send a secure reset link.</p>
      <form onSubmit={submit} style={{display:"grid",gap:14,marginTop:22}}>
        <label style={{display:"grid",gap:7,fontSize:13,fontWeight:700}}>Administrator email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} style={field}/></label>
        {error&&<p role="alert" style={{color:"#a32121",fontSize:13}}>{error}</p>}
        <button disabled={busy} style={{padding:14,border:0,borderRadius:8,background:"#b91c1c",color:"#fff",fontWeight:800}}>{busy?"Sending…":"Send reset link"}</button>
      </form></> : <p role="status" style={{color:"#18794e",lineHeight:1.6}}>If a reset request was accepted, check your email for the secure password reset link.</p>}
    <p style={{textAlign:"center",marginTop:20,fontSize:13}}><a href="/auth/sign-in" style={{color:"#b91c1c",fontWeight:700}}>Back to sign in</a></p>
  </section></main>;
}
