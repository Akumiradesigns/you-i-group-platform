"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

const field: React.CSSProperties = { width:"100%", boxSizing:"border-box", padding:13, border:"1px solid #d5d5d5", borderRadius:8, fontSize:16, background:"#fff" };
const button: React.CSSProperties = { padding:14, border:0, borderRadius:8, background:"#171717", color:"#fff", fontWeight:700, cursor:"pointer" };

export default function SignInPage() {
  const router = useRouter();
  const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [resetMode,setResetMode] = useState(false); const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState(""); const [error,setError] = useState("");
  async function signIn(e:FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); setError(""); setMessage(""); try { const result=await authClient.signIn.email({email:email.trim(),password}); if(result.error) throw new Error("Sign-in failed. Check your details or contact the portal administrator."); router.replace("/dashboard"); router.refresh(); } catch(err) { setError(err instanceof Error ? err.message : "Unable to sign in."); } finally { setBusy(false); } }
  async function reset(e:FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); setError(""); setMessage(""); try { const result=await authClient.requestPasswordReset({email:email.trim(),redirectTo:`${window.location.origin}/auth/reset-password`}); if(result.error) throw new Error(result.error.message || "Unable to request password reset."); setMessage("If this account is eligible, a secure password-reset email has been sent."); } catch(err) { setError(err instanceof Error ? err.message : "Unable to send reset email."); } finally { setBusy(false); } }
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:22}}><section style={{width:"100%",maxWidth:430,background:"#fff",padding:30,borderRadius:16,boxShadow:"0 12px 40px rgba(0,0,0,.06)"}}>
    <p style={{fontSize:12,letterSpacing:2,color:"#777",fontWeight:700}}>PRIVATE ADMINISTRATION</p><h1 style={{fontSize:27,marginBottom:8}}>YOU &amp; I GROUP</h1><p style={{color:"#666",lineHeight:1.5}}>Authorised business administrators and staff only. Access is restricted to the business assigned to this portal.</p>
    <form onSubmit={resetMode?reset:signIn} style={{display:"grid",gap:14,marginTop:24}}>
      <label style={{display:"grid",gap:7,fontSize:14,fontWeight:600}}>Administrator email<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} style={field}/></label>
      {!resetMode && <label style={{display:"grid",gap:7,fontSize:14,fontWeight:600}}>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} style={field}/></label>}
      {message && <p role="status" style={{color:"#18794e",fontSize:14}}>{message}</p>}{error && <p role="alert" style={{color:"#b42318",fontSize:14}}>{error}</p>}
      <button disabled={busy} style={button}>{busy?(resetMode?"Sending…":"Signing in…"):(resetMode?"Send password-reset email":"Sign in securely")}</button>
    </form>
    <button type="button" onClick={()=>{setResetMode(v=>!v);setError("");setMessage("");}} style={{display:"block",margin:"16px auto 0",border:0,background:"transparent",textDecoration:"underline",fontSize:13,color:"#333"}}>{resetMode?"Back to sign in":"Forgot password?"}</button>
    <p style={{color:"#777",fontSize:12,lineHeight:1.5,marginTop:20}}>Public registration is disabled. Only provisioned accounts explicitly authorised for this business can access the portal.</p>
  </section></main>;
}
